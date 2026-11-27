import * as S from './storage';
import {CONTRACT,runMessage,type Message,type ResearchStatus,type QueueItem,type ResearchPack} from '../research/contract';
import {STORES,enqueue,readResearch,readQueue,updateQueue,idbDone} from '../research/browser-store';
import {assertDisplayBindings,validateIncoming,validatePack} from '../research/relations';

export const LEGACY_KEY = 'key-communicator-archive-v1';
export interface RecoveryItem { id: string; title: string; reason: string; raw: string; source: string; }
export interface LoadedArchive { archive: S.Archive; recovery: RecoveryItem[]; backups: { id: string; raw: string; source: string }[]; }
export interface Repository { load(): Promise<LoadedArchive>; save(data: S.Archive,messages?:Message[],unlinkedRunIds?:string[]): Promise<void>; importRaw(raw:string,current?:S.Archive):Promise<S.Archive>; research():Promise<ResearchStatus>; queue(messages:Message[]):Promise<void>; preserve(raw:string,reason:string):Promise<void>; acknowledge(id:string,change:Partial<Pick<QueueItem,'state'|'attempts'|'error'|'receipt'>>):Promise<void>; }
export interface RepositoryOptions { indexedDB: IDBFactory; legacy: Pick<Storage, 'getItem'>; name?: string; research?:boolean; }
const empty = (): S.Archive => ({ schema: 1, scripts: [], runs: [] });
const request = <T>(req: IDBRequest<T>): Promise<T> => new Promise((resolve, reject) => { req.onsuccess = () => resolve(req.result); req.onerror = () => reject(req.error); });
const completed = (tx: IDBTransaction): Promise<void> => new Promise((resolve, reject) => { tx.oncomplete = () => resolve(); tx.onabort = () => reject(tx.error || new Error('저장 트랜잭션이 취소됐습니다.')); tx.onerror = () => reject(tx.error); });
export function createRepository(options: RepositoryOptions): Repository {
  let connection: Promise<IDBDatabase> | null = null;
  let loaded = false;
  let loading: Promise<LoadedArchive> | null = null;
  let blockedReason = '';
  const protectedIds = new Set<string>();
  const open = () => connection ||= new Promise<IDBDatabase>((resolve, reject) => {
    const req = options.indexedDB.open(options.name || 'key-communicator-records-v2', 2);
    req.onupgradeneeded = () => { for (const name of ['scripts','runs','backups','meta',...STORES]) if (!req.result.objectStoreNames.contains(name)) req.result.createObjectStore(name, { keyPath: 'id' }); };
    req.onsuccess = () => { const db = req.result; db.onversionchange = () => { db.close(); connection = null; }; resolve(db); };
    req.onerror = () => { connection = null; reject(req.error); };
    req.onblocked = () => { connection = null; reject(new Error('다른 탭이 저장소 업그레이드를 막고 있습니다.')); };
  });
  const readRows = async (db: IDBDatabase) => {
    const tx = db.transaction(['scripts','runs','backups'], 'readonly');
    const finish = completed(tx);
    const rows = await Promise.all(['scripts','runs','backups'].map(async name => {
      const store = tx.objectStore(name);
      const [values,keys] = await Promise.all([request(store.getAll()),request(store.getAllKeys())]);
      return name === 'backups' ? values : values.map((row,index) => ({id:keys[index],value:row?.value,row}));
    }));
    await finish;
    return rows;
  };
  const implementation: Repository = {
    async preserve(raw,reason){const db=await open(),tx=db.transaction('researchQuarantine','readwrite'),done=idbDone(tx);tx.objectStore('researchQuarantine').add({id:crypto.randomUUID(),raw,reason});await done;},
    async research(){return readResearch(await open());},
    async queue(messages){
      const db=await open(),existing=await readQueue(db),graph=await validateIncoming(messages,existing);
      const [,rows]=await readRows(db),touched=new Set(messages.map(m=>JSON.parse(m.payload).runId));
      const runs:S.Run[]=[];for(const row of rows){try{const r=S.decodeRun(row.value);if(touched.has(r.id))runs.push(r);}catch{/* protected unsupported working records are not overwritten */}}
      assertDisplayBindings({schema:1,scripts:[],runs},[...graph.nodes.values()].map(n=>n.message));
      const tx=db.transaction('researchOutbox','readwrite'),done=idbDone(tx);enqueue(tx,messages,existing);await done;
    },
    async importRaw(raw,current){
      try {
        const value=JSON.parse(raw),pack=value?.format===CONTRACT?value as ResearchPack:null;
        const db=await open();
        const incoming=pack?(await validatePack(pack,await readQueue(db))).archive:S.decodeArchive(value);
        const loadedArchive=(await implementation.load()).archive;
        const previous=current?S.mergeArchive(loadedArchive,current):loadedArchive;
        const merged=S.mergeArchive(previous,incoming);
        // schema 2 is browser-only until explicitly queued; no historic metadata
        // or original research message is invented during a legacy import.
        const unlinked=pack?.unlinkedRunIds??(pack?[]:incoming.runs.map(r=>r.id));
        await implementation.save(merged,pack?.messages??[],unlinked);
        return merged;
      }catch(e){await implementation.preserve(raw,String(e));throw e;}
    },
    async acknowledge(id,change){return updateQueue(await open(),id,change);},
    async load() {
      loaded = false; blockedReason = ''; protectedIds.clear();
      const db = await open();
      const [scriptRows, runRows, backups] = await readRows(db);
      const newBackups: typeof backups = [];
      // Read and back up the exact legacy bytes before attempting any migration.
      const legacyRaw = options.legacy.getItem(LEGACY_KEY);
      if (legacyRaw !== null) {
        if (!backups.some(b => b.source === LEGACY_KEY && b.raw === legacyRaw)) {
          newBackups.push({id:`legacy-${crypto.randomUUID()}`,raw:legacyRaw,source:LEGACY_KEY,timestamp:new Date().toISOString()});
        }
      }
      backups.push(...newBackups);
      const archive = empty(); const recovery: RecoveryItem[] = [];
      const isolate = (value: unknown, source: string, kind: 'script' | 'run', schema: number, row?: {id: IDBValidKey; row: unknown}) => {
        const obj = value as { id?: string; title?: string; script?: { title?: string } };
        try {
          if (row && (typeof row.id !== 'string' || row.id !== obj?.id)) throw new Error(`저장 키 ${String(row.id)}와 내부 ID ${obj?.id}가 다릅니다.`);
          if (!row && obj?.id && protectedIds.has(obj.id)) {
            if (kind === 'script') S.validateScript(value);
            else if (schema === 2) S.decodeRun(value as S.StoredRun);
            else S.validateArchive({schema:1,scripts:[],runs:[value]});
            throw new Error('정상 백업을 찾았으나 보호된 실제 저장 키와 충돌합니다. 원본 선택 전까지 백업은 읽기 전용입니다.');
          }
          if (kind === 'script') {
            const script = S.validateScript(value);
            if (!archive.scripts.some(s => s.id === script.id)) archive.scripts.push(script);
          } else {
            const run = schema === 2 ? S.decodeRun(value as S.StoredRun) : S.validateArchive({schema:1,scripts:[],runs:[value]}).runs[0];
            const existing = archive.runs.find(r => r.id === run.id);
            if (existing && JSON.stringify(S.encodeRun(existing)) !== JSON.stringify(S.encodeRun(run))) throw new Error('기존 기록과 같은 ID에 서로 다른 내용이 있습니다.');
            if (!existing) archive.runs.push(run);
          }
        } catch (error) {
          const id = obj?.id || `${source}-${kind}-${recovery.length}`;
          if (row) {
            protectedIds.add(String(row.id));
            const raw = JSON.stringify({key:row.id,row:row.row});
            if (!backups.some(b => b.source === source && b.raw === raw)) newBackups.push({id:`row-${crypto.randomUUID()}`,raw,source,timestamp:new Date().toISOString(),kind:'row'});
          } else if (obj?.id) protectedIds.add(obj.id);
          recovery.push({ id: `${source}:${row ? String(row.id) : id}`, title: obj?.script?.title || obj?.title || id, reason: String(error), raw: row ? JSON.stringify({key:row.id,row:row.row}) : JSON.stringify(value), source });
        }
      };
      scriptRows.forEach(row => isolate(row.value, `IndexedDB 대본 ${row.id}`, 'script', 2, row));
      runRows.forEach(row => isolate(row.value, `IndexedDB 실행 ${row.id}`, 'run', 2, row));
      for (const backup of backups) {
        if (backup.kind === 'row') continue;
        try {
          const parsed = JSON.parse(backup.raw);
          if (!parsed || ![1,2].includes(parsed.schema) || !Array.isArray(parsed.scripts) || !Array.isArray(parsed.runs)) throw new Error('지원하지 않는 원본 아카이브 형식입니다.');
          S.uniqueIds(parsed.scripts,'백업 대본'); S.uniqueIds(parsed.runs,'백업 실행');
          parsed.scripts.forEach(s => { if (!archive.scripts.some(item => item.id === s?.id)) isolate(s, backup.id, 'script', parsed.schema); });
          parsed.runs.forEach(r => { if (!archive.runs.some(item => item.id === r?.id)) isolate(r, backup.id, 'run', parsed.schema); });
        } catch (error) {
          recovery.push({ id: backup.id, title: '읽을 수 없는 원본 아카이브', reason: String(error), raw: backup.raw, source: backup.source });
          blockedReason = '원본 아카이브를 읽을 수 없어 복구 모드에서 영구 저장을 차단했습니다.';
        }
      }
      // Migrate only records that independently pass replay validation. Originals stay in backups and localStorage.
      const scripts = archive.scripts.filter(s => !scriptRows.some(row => row.id === s.id));
      const runs = archive.runs.filter(r => !runRows.some(row => row.id === r.id));
      if (newBackups.length || scripts.length || runs.length) {
        const tx = db.transaction(['scripts','runs','meta','backups'],'readwrite'); const finish = completed(tx);
        newBackups.forEach(b => tx.objectStore('backups').add(b));
        scripts.forEach(s => tx.objectStore('scripts').add({id:s.id,value:s}));
        runs.forEach(r => tx.objectStore('runs').add({id:r.id,value:S.encodeRun(r)}));
        if (scripts.length || runs.length) tx.objectStore('meta').add({ id:`migration-${crypto.randomUUID()}`, timestamp:new Date().toISOString(), source:LEGACY_KEY, migrationVersion:2, sourceHashes:backups.filter(b => b.kind !== 'row').map(b => S.contentVersion(b.raw)), backupIds:backups.filter(b => b.kind !== 'row').map(b => b.id), migratedRunIds:runs.map(r => r.id),migratedScriptIds:scripts.map(s => s.id) });
        await finish;
      }
      newBackups.filter(b => !backups.includes(b)).forEach(b => backups.push(b));
      loaded = true;
      archive.runs.sort((a,b) => b.timestamp.localeCompare(a.timestamp));
      return { archive, recovery, backups };
    },
    async save(data,extraMessages,unlinkedRunIds=[]) {
      if (!loaded) throw new Error('저장소 읽기가 완료되지 않았거나 실패했습니다. 원본 보호를 위해 저장을 차단했습니다.');
      if (blockedReason) throw new Error(blockedReason);
      if ([...data.runs,...data.scripts].some(r => protectedIds.has(r.id))) throw new Error('읽기 전용 원본과 ID가 충돌하여 저장을 차단했습니다.');
      S.validateArchive(data);
      // The whole transaction is committed before the caller can display "saved".
      const scripts = structuredClone(data.scripts);
      const runs = structuredClone(data.runs.map(S.encodeRun));
      const messages=extraMessages ?? (options.research ? await Promise.all(data.runs.map(r=>runMessage(r,r.status==='interrupted'?'snapshot':'final'))) : []);
      const db = await open();
      const existing=await readQueue(db),graph=await validateIncoming(messages,existing);
      if(options.research||extraMessages!==undefined){
        const [,previous]=await readRows(db),untouched:string[]=[];
        for(const row of previous){try{const before=S.decodeRun(row.value),after=data.runs.find(r=>r.id===before.id);if(after&&JSON.stringify(S.encodeRun(before))===JSON.stringify(S.encodeRun(after)))untouched.push(before.id);}catch{/* original unsupported rows remain protected */}}
        assertDisplayBindings(data,[...graph.nodes.values()].map(n=>n.message),[...new Set([...unlinkedRunIds,...untouched])].filter(id=>data.runs.some(r=>r.id===id)));
      }
      const tx = db.transaction(['scripts','runs','researchOutbox'],'readwrite'); const finish = completed(tx);
      enqueue(tx,messages,existing);
      scripts.forEach(s => tx.objectStore('scripts').put({id:s.id,value:s}));
      runs.forEach(r => tx.objectStore('runs').put({id:r.id,value:r}));
      await finish;
    },
  };
  return { ...implementation, load() { return loading ||= implementation.load().finally(() => {loading=null;}); } };
}
let browserRepository: Repository | null = null;
export const repository: Repository = {
  load() { browserRepository ||= createRepository({ indexedDB, legacy:localStorage,research:true }); return browserRepository.load(); },
  save(data,messages,unlinked) { if (!browserRepository) return Promise.reject(new Error('저장소가 초기화되지 않았습니다.')); return browserRepository.save(data,messages,unlinked); },
  importRaw(raw,current){if(!browserRepository)return Promise.reject(new Error('저장소 초기화 필요'));return browserRepository.importRaw(raw,current);},
  research(){if(!browserRepository)return Promise.reject(new Error('저장소 초기화 필요'));return browserRepository.research();},
  queue(messages){if(!browserRepository)return Promise.reject(new Error('저장소 초기화 필요'));return browserRepository.queue(messages);},
  preserve(raw,reason){if(!browserRepository)return Promise.reject(new Error('저장소 초기화 필요'));return browserRepository.preserve(raw,reason);},
  acknowledge(id,change){if(!browserRepository)return Promise.reject(new Error('저장소 초기화 필요'));return browserRepository.acknowledge(id,change);},
};
