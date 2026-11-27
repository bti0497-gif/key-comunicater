import {DatabaseSync} from 'node:sqlite';
import {readFileSync,existsSync,mkdirSync,renameSync,openSync,fsyncSync,closeSync,writeFileSync} from 'node:fs';
import {dirname,resolve} from 'node:path';
import {createHash,randomUUID} from 'node:crypto';
import {validateMessage,CONTRACT,type Message,type Entry,type ResearchPack} from '../src/research/contract';
import {decodeRun,encodeArchive,type Run} from '../src/experiment/storage';
import {inspectRelations,makePack,validatePack,validateIncoming} from '../src/research/relations';

const hash=(s:string|Buffer)=>createHash('sha256').update(s).digest('hex');
const migration=readFileSync(new URL('./migrations/001.sql',import.meta.url),'utf8');
export class Conflict extends Error {}
export interface Row {id:string;kind:string;run_id:string;stage:string|null;status:string|null;payload_hash:string;payload:string;committed_at:string;}
export class ResearchDatabase {
  db:DatabaseSync;location:string;databaseId:string;
  constructor(path:string,readonly=false) {
    this.location=resolve(path);if(!readonly)mkdirSync(dirname(this.location),{recursive:true});
    this.db=new DatabaseSync(this.location,{readOnly:readonly});
    const version=Number(this.db.prepare('PRAGMA user_version').get()!.user_version);
    if(version===0&&!readonly) {
      if(Number(this.db.prepare("SELECT count(*) AS n FROM sqlite_master WHERE type='table'").get()!.n)!==0)throw new Error('알 수 없는 기존 DB를 보호하기 위해 이관을 중단했습니다.');
      this.db.exec('BEGIN IMMEDIATE');try{this.db.exec(migration);this.db.prepare('INSERT INTO schema_migrations VALUES(1,?,?)').run(new Date().toISOString(),hash(migration));this.db.prepare('INSERT INTO metadata VALUES(?,?)').run('database_id',randomUUID());this.db.exec('COMMIT');}catch(e){this.db.exec('ROLLBACK');throw e;}
    } else if(version!==1) {this.db.close();throw new Error(`지원하지 않는 DB schema ${version}; 원본 보존`);}
    const applied=this.db.prepare('SELECT sql_hash FROM schema_migrations WHERE version=1').get();
    if(applied?.sql_hash!==hash(migration)){this.db.close();throw new Error('DB 이관 해시 불일치');}
    this.databaseId=String(this.db.prepare("SELECT value FROM metadata WHERE key='database_id'").get()!.value);
    this.db.exec('PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000;');
    if(!readonly)this.db.exec('PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL;');
  }
  close(){this.db.close();}
  rows(){return this.db.prepare('SELECT * FROM entries ORDER BY rowid').all() as unknown as Row[];}
  get(id:string){return this.db.prepare('SELECT * FROM entries WHERE id=?').get(id) as unknown as Row|undefined;}
  counts(){return {entries:Number(this.db.prepare('SELECT count(*) AS n FROM entries').get()!.n),runs:Number(this.db.prepare("SELECT count(*) AS n FROM entries WHERE kind='run'").get()!.n),annotations:Number(this.db.prepare("SELECT count(*) AS n FROM entries WHERE kind='annotation'").get()!.n),quarantine:Number(this.db.prepare('SELECT count(*) AS n FROM quarantine').get()!.n)};}
  quarantine(raw:string,reason:string){this.db.prepare('INSERT INTO quarantine VALUES(?,?,?,?,?)').run(randomUUID(),raw,reason,hash(raw),new Date().toISOString());}
  private relation(entry:Entry) {
    if(entry.kind!=='annotation')return;
    const base=this.get(entry.baseId);
    if(!base||base.kind!=='run'||base.run_id!==entry.runId||base.payload_hash!==entry.baseHash)throw new Error('메모의 원시 기록/해시 참조가 없습니다.');
    if(entry.previousId!==null){const previous=this.get(entry.previousId);if(!previous||previous.kind!=='annotation'||previous.run_id!==entry.runId)throw new Error('이전 메모 참조가 없습니다.');}
  }
  async save(m:Message) {
    const entry=await validateMessage(m); // Full replay before opening a write transaction.
    this.relation(entry);
    const prior=this.get(m.id);if(prior&&(prior.payload_hash!==m.hash||prior.payload!==m.payload))throw new Conflict('같은 ID에 다른 내용이 있습니다. 기존 원본 보존.');
    await validateIncoming([m],this.rows().map(r=>({id:r.id,hash:r.payload_hash,payload:r.payload})));
    this.db.exec('BEGIN IMMEDIATE');
    try {
      const old=this.get(m.id);
      if(old){if(old.payload_hash!==m.hash||old.payload!==m.payload)throw new Conflict('같은 ID에 다른 내용이 있습니다. 기존 원본 보존.');this.db.exec('COMMIT');return {id:old.id,hash:old.payload_hash,committedAt:old.committed_at,databaseId:this.databaseId,duplicate:true};}
      this.relation(entry);
      const relations=inspectRelations([...this.rows().map(r=>({id:r.id,hash:r.payload_hash,payload:r.payload})),m]);
      if(relations.issues.has(m.id))throw new Error(relations.issues.get(m.id));
      const committedAt=new Date().toISOString();
      this.db.prepare('INSERT INTO entries VALUES(?,?,?,?,?,?,?,?)').run(m.id,entry.kind,entry.runId,entry.kind==='run'?entry.stage:null,entry.kind==='run'?JSON.parse(entry.runJson).status:null,m.hash,m.payload,committedAt);
      this.db.exec('COMMIT');
      return {id:m.id,hash:m.hash,committedAt,databaseId:this.databaseId,duplicate:false};
    }catch(e){this.db.exec('ROLLBACK');throw e;}
  }
  async verify() {
    if(this.db.prepare('PRAGMA integrity_check').get()!.integrity_check!=='ok')throw new Error('SQLite integrity_check 실패');
    const rows=this.rows();
    const relations=inspectRelations(rows.map(r=>({id:r.id,hash:r.payload_hash,payload:r.payload})));
    if(relations.issues.size)throw new Error([...relations.issues.values()].join('; '));
    for(const row of rows){
      const e=await validateMessage({id:row.id,hash:row.payload_hash,payload:row.payload});this.relation(e);
      if(row.kind!==e.kind||row.run_id!==e.runId||(e.kind==='run'&&(row.stage!==e.stage||row.status!==JSON.parse(e.runJson).status))||!Number.isFinite(Date.parse(row.committed_at)))throw new Error('DB 인덱스/원본 불일치');
      if(e.kind==='run')decodeRun(JSON.parse(e.runJson));
    }
    for(const q of this.db.prepare('SELECT * FROM quarantine').all()){if(hash(String(q.raw))!==q.raw_hash)throw new Error('격리 원본 해시 불일치');}
    return {databaseId:this.databaseId,counts:this.counts(),hashes:rows.map(r=>({id:r.id,hash:r.payload_hash})),replay:'passed'};
  }
  async backup(destination:string) {
    const target=resolve(destination),partial=target+'.partial-'+randomUUID();
    if(existsSync(target))throw new Error('백업 대상이 이미 있습니다. 덮어쓰지 않습니다.');
    mkdirSync(dirname(target),{recursive:true});await this.verify();
    this.db.prepare('VACUUM INTO ?').run(partial);
    const check=new ResearchDatabase(partial,true);let proof;try{proof=await check.verify();}finally{check.close();}
    const fd=openSync(partial,'r+');try{fsyncSync(fd);}finally{closeSync(fd);}
    if(existsSync(target))throw new Error('백업 대상 충돌');renameSync(partial,target);
    const result={...proof,path:target,sha256:hash(readFileSync(target)),method:'SQLite VACUUM INTO; verify; fsync; publish'};
    writeFileSync(target+'.manifest.json',JSON.stringify(result,null,2),{flag:'wx'});return result;
  }
  async exportJson(destination:string) {
    await this.verify();const rows=this.rows(),latest=new Map<string,{run:Run;final:boolean}>();
    for(const row of rows){const e=JSON.parse(row.payload) as Entry;if(e.kind!=='run')continue;const prior=latest.get(e.runId);if(!prior?.final||e.stage==='final')latest.set(e.runId,{run:decodeRun(JSON.parse(e.runJson)),final:e.stage==='final'});}
    const pack=makePack({schema:1,scripts:[],runs:[...latest.values()].map(x=>x.run).sort((a,b)=>b.timestamp.localeCompare(a.timestamp))},rows.map(r=>({id:r.id,hash:r.payload_hash,payload:r.payload})));
    await validatePack(pack);
    const raw=JSON.stringify(pack);writeFileSync(destination,raw,{flag:'wx'});return {path:resolve(destination),sha256:hash(raw),runs:latest.size,messages:rows.length};
  }
}
export async function restoreDatabase(source:string,destination:string) {
  if(!existsSync(source))throw new Error('복원할 백업이 없습니다.');
  if(existsSync(destination))throw new Error('빈 경로에만 복원합니다. 기존 DB를 덮어쓰지 않습니다.');
  const src=new ResearchDatabase(source,true);let result;
  try{result=await src.backup(destination);}finally{src.close();}
  // New DB identity forces clients to prove delivery to this restored location.
  const restored=new ResearchDatabase(destination);let proof;
  try{restored.db.prepare("UPDATE metadata SET value=? WHERE key='database_id'").run(randomUUID());restored.databaseId=String(restored.db.prepare("SELECT value FROM metadata WHERE key='database_id'").get()!.value);proof=await restored.verify();restored.db.exec('PRAGMA wal_checkpoint(TRUNCATE)');}finally{restored.close();}
  const final={...proof,path:resolve(destination),sha256:hash(readFileSync(destination)),method:'verified SQLite snapshot restore; new database identity; checkpoint and close'};
  writeFileSync(destination+'.manifest.json',JSON.stringify(final,null,2));return {sourceBackup:result.databaseId,restored:final};
}
