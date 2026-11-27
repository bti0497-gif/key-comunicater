import {validateMessage,sha256,type Message,type QueueItem,type ResearchStatus} from './contract';
import {inspectRelations} from './relations';
import {ValidatedReadCache} from './validated-read-cache';

const readValidation=new ValidatedReadCache();

export const STORES=['researchOutbox','researchQuarantine'] as const;
export const idbRequest=<T>(req:IDBRequest<T>):Promise<T>=>new Promise((resolve,reject)=>{req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);});
export const idbDone=(tx:IDBTransaction):Promise<void>=>new Promise((resolve,reject)=>{tx.oncomplete=()=>resolve();tx.onabort=()=>reject(tx.error||new Error('연구 저장 취소'));tx.onerror=()=>reject(tx.error);});
export async function validateMessages(messages:Message[]) {
  const ids=new Map<string,string>();
  for(const m of messages){await validateMessage(m);if(ids.has(m.id)&&ids.get(m.id)!==m.payload)throw new Error('연구 ID 충돌');ids.set(m.id,m.payload);}
}
// Attach to the same transaction as working archive writes. Abort everything on
// a collision, including previously queued work; never overwrite raw messages.
export function enqueue(tx:IDBTransaction,messages:Message[],expected?:Message[]) {
  const store=tx.objectStore('researchOutbox');
  if(expected){const snapshot=(rows:Message[])=>JSON.stringify(rows.map(m=>({id:m.id,hash:m.hash,payload:m.payload})).sort((a,b)=>String(a.id).localeCompare(String(b.id))));const req=store.getAll();req.onsuccess=()=>{if(snapshot(req.result)!==snapshot(expected))tx.abort();};}
  for(const m of new Map(messages.map(m=>[m.id,m])).values()){const req=store.get(m.id);req.onsuccess=()=>{
    const old=req.result as QueueItem|undefined;
    if(old){if(old.hash!==m.hash||old.payload!==m.payload)tx.abort();}
    else store.add({...m,state:'pending',attempts:0,error:null,receipt:null} satisfies QueueItem);
  };}
}
export async function readResearch(db:IDBDatabase):Promise<ResearchStatus> {
  const tx=db.transaction([...STORES],'readonly'),done=idbDone(tx);
  const [rows,quarantine]=await Promise.all([idbRequest(tx.objectStore('researchOutbox').getAll()),idbRequest(tx.objectStore('researchQuarantine').getAll())]);await done;
  const items:QueueItem[]=[]; const bad=[];
  for(const row of rows){try{await readValidation.validate(row);if(!['pending','saved','failed'].includes(row.state))throw new Error('잘못된 전송 상태');items.push(row);}catch(e){const raw=JSON.stringify(row),reason=String(e);bad.push({id:`queue:${row.id}:${await sha256(raw+'\n'+reason)}`,raw,reason});}}
  for(const [id,reason] of inspectRelations(items).issues){const m=items.find(x=>x.id===id)!;const raw=JSON.stringify({id:m.id,hash:m.hash,payload:m.payload});bad.push({id:`relation:${id}:${await sha256(raw+'\n'+reason)}`,raw,reason});}
  const additions=bad.filter(b=>!quarantine.some(q=>q.id===b.id));
  if(additions.length){const write=db.transaction('researchQuarantine','readwrite'),finish=idbDone(write);for(const row of additions)write.objectStore('researchQuarantine').put(row);await finish;}
  return {items,quarantine:[...quarantine,...bad.filter(b=>!quarantine.some(q=>q.id===b.id))]};
}
export async function readQueue(db:IDBDatabase):Promise<QueueItem[]> {const tx=db.transaction('researchOutbox','readonly'),done=idbDone(tx),rows=await idbRequest(tx.objectStore('researchOutbox').getAll());await done;return rows;}
export async function updateQueue(db:IDBDatabase,id:string,change:Partial<Pick<QueueItem,'state'|'attempts'|'error'|'receipt'>>) {
  const tx=db.transaction('researchOutbox','readwrite'),done=idbDone(tx),store=tx.objectStore('researchOutbox');
  const req=store.get(id);req.onsuccess=()=>{if(req.result)store.put({...req.result,...change});};await done;
}
