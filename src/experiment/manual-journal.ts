export interface JournalEvent { id:string; runId:string; pageSessionId:string; sequence:number; at:string; monotonicMs:number; kind:string; actor:'human_manual'|'test_driver'|'automated'; keyboard?:string; action?:unknown; outcome?:'accepted'|'rejected'|'ignored'; error?:string; details?:unknown }
export interface JournalDraft { id:string; run:unknown; actor:JournalEvent['actor']; updatedAt:string; lastEventId:string; lastSequence:number; state:'active'|'closed'; closedReason?:string }
type Pack={format:'key-communicator-manual-journal-1';drafts:JournalDraft[];events:JournalEvent[]};
type Item={work:()=>Promise<void>;resolve:()=>void;reject:(e:unknown)=>void;pending?:{event:JournalEvent;draft:JournalDraft}};
const DB='key-communicator-manual-journal-v1', EVENTS='events', DRAFTS='drafts', FORMAT='key-communicator-manual-journal-1' as const;
const MAX_TEXT=16384, MAX_JSON=16*1024*1024;
const fail=(s:string)=>new Error(`ManualJournal: ${s}`);
const clone=<T>(v:T):T=>{try{return structuredClone(v)}catch{throw fail('value is not cloneable')}};
const plain=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v)&&(Object.getPrototypeOf(v)===Object.prototype||Object.getPrototypeOf(v)===null);
function json(v:unknown,d=0):boolean { if(d>40)return false; if(v===null||typeof v==='boolean')return true; if(typeof v==='string')return v.length<=MAX_TEXT; if(typeof v==='number')return Number.isFinite(v); if(Array.isArray(v))return v.length<=10000&&v.every(x=>json(x,d+1)); return plain(v)&&Object.keys(v).length<=1000&&Object.keys(v).every(k=>k.length<=MAX_TEXT&&json(v[k],d+1)); }
const text=(v:unknown):v is string=>typeof v==='string'&&v.length>0&&v.length<=MAX_TEXT;
const optText=(v:unknown)=>v===undefined||(typeof v==='string'&&v.length<=MAX_TEXT);
const seq=(v:unknown):v is number=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=0;
const actor=(v:unknown):v is JournalEvent['actor']=>v==='human_manual'||v==='test_driver'||v==='automated';
const keys=(v:Record<string,unknown>,a:string[])=>Object.keys(v).every(k=>a.includes(k));
const size=(v:unknown)=>{try{return JSON.stringify(v).length<=MAX_JSON}catch{return false}};
function event(v:unknown):asserts v is JournalEvent { if(!plain(v)||!keys(v,['id','runId','pageSessionId','sequence','at','monotonicMs','kind','actor','keyboard','action','outcome','error','details'])||!text(v.id)||!text(v.runId)||!text(v.pageSessionId)||!seq(v.sequence)||!text(v.at)||typeof v.monotonicMs!=='number'||!Number.isFinite(v.monotonicMs)||!text(v.kind)||!actor(v.actor)||!optText(v.keyboard)||!optText(v.error)||(v.outcome!==undefined&&v.outcome!=='accepted'&&v.outcome!=='rejected'&&v.outcome!=='ignored')||(v.action!==undefined&&!json(v.action))||(v.details!==undefined&&!json(v.details))||!size(v))throw fail('invalid event'); }
function draft(v:unknown):asserts v is JournalDraft { if(!plain(v)||!keys(v,['id','run','actor','updatedAt','lastEventId','lastSequence','state','closedReason'])||!text(v.id)||!json(v.run)||!actor(v.actor)||!text(v.updatedAt)||!text(v.lastEventId)||!seq(v.lastSequence)||(v.state!=='active'&&v.state!=='closed')||!optText(v.closedReason)||!size(v)||(v.state==='active'&&v.closedReason!==undefined))throw fail('invalid draft'); }
function canon(v:unknown):string { if(v===null||typeof v!=='object')return JSON.stringify(v); if(Array.isArray(v))return`[${v.map(canon).join(',')}]`; const o=v as Record<string,unknown>;return`{${Object.keys(o).sort().map(k=>`${JSON.stringify(k)}:${canon(o[k])}`).join(',')}}`; }
const same=(a:unknown,b:unknown)=>canon(a)===canon(b);
const req=<T>(r:IDBRequest<T>)=>new Promise<T>((ok,no)=>{r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error??fail('request failed'))});
const complete=(t:IDBTransaction)=>new Promise<void>((ok,no)=>{t.oncomplete=()=>ok();t.onabort=t.onerror=()=>no(t.error??fail('transaction failed'))});

export class ManualJournal {
 private database:IDBDatabase|null=null; private opening:Promise<IDBDatabase>|null=null; private queue:Item[]=[]; private running=false; private failed:{item:Item;error:unknown}|null=null;
 constructor(private readonly name=DB){}
 private async db(){if(this.database)return this.database;if(!this.opening)this.opening=new Promise<IDBDatabase>((ok,no)=>{const r=indexedDB.open(this.name,1);r.onupgradeneeded=()=>{const d=r.result;if(!d.objectStoreNames.contains(EVENTS))d.createObjectStore(EVENTS,{keyPath:'id'});if(!d.objectStoreNames.contains(DRAFTS))d.createObjectStore(DRAFTS,{keyPath:'id'})};r.onsuccess=()=>{this.database=r.result;this.database.onversionchange=()=>{this.database?.close();this.database=null};ok(r.result)};r.onerror=()=>no(r.error??fail('database open failed'));r.onblocked=()=>no(fail('database upgrade blocked'))}).finally(()=>this.opening=null);return this.opening}
 private tx(d:IDBDatabase,n:string[],m:IDBTransactionMode){if(m!=='readwrite')return d.transaction(n,m);try{return d.transaction(n,m,{durability:'strict'} as IDBTransactionOptions)}catch(e){if(e instanceof TypeError)return d.transaction(n,m);throw e}}
 private enqueue(work:()=>Promise<void>,pending?:{event:JournalEvent;draft:JournalDraft}){return new Promise<void>((resolve,reject)=>{this.queue.push({work,resolve,reject,pending});void this.drain()})}
 private async drain(){if(this.running||this.failed)return;this.running=true;try{while(!this.failed&&this.queue.length){const item=this.queue[0];try{await item.work();this.queue.shift();item.resolve()}catch(error){if(item.pending)this.failed={item,error};else this.queue.shift();item.reject(error)}}}finally{this.running=false}}
 async retry(){if(!this.failed){await this.flush();return}const f=this.failed;this.failed=null;try{await f.item.work();if(this.queue[0]===f.item)this.queue.shift();await this.drain()}catch(error){this.failed={item:f.item,error};throw error}}
 append(e:JournalEvent,d:JournalDraft):Promise<void>{const ec=clone(e),dc=clone(d);return this.enqueue(async()=>{event(ec);draft(dc);if(dc.id!==ec.runId||dc.actor!==ec.actor)throw fail('draft must match event run and actor');if(dc.lastEventId!==ec.id||dc.lastSequence!==ec.sequence)throw fail('draft must point to appended event');const database=await this.db(),t=this.tx(database,[EVENTS,DRAFTS],'readwrite'),es=t.objectStore(EVENTS),ds=t.objectStore(DRAFTS),committed=complete(t);try{const oldE=await req(es.get(ec.id)),oldD=await req(ds.get(dc.id));if(oldE!==undefined){if(!same(oldE,ec)||!oldD||(oldD.lastSequence===ec.sequence&&!same(oldD,dc)))throw fail('conflicting existing event or draft')}else{if(oldD!==undefined){draft(oldD);if(oldD.state==='closed')throw fail('cannot append to closed draft');if(oldD.id!==ec.runId||oldD.actor!==ec.actor||ec.sequence!==oldD.lastSequence+1)throw fail('stale or non-contiguous draft sequence');const prior=await req(es.get(oldD.lastEventId));if(prior===undefined)throw fail('existing draft has missing event');event(prior);if(prior.sequence!==oldD.lastSequence||prior.runId!==ec.runId||prior.actor!==ec.actor)throw fail('conflicting draft run history')}else if(ec.sequence!==0)throw fail('non-continuous run sequence');es.add(ec);ds.put(dc)}await committed}catch(x){try{t.abort()}catch{}await committed.catch(()=>{});throw x}},{event:ec,draft:dc})}
 async flush(){if(this.failed)throw this.failed.error;while(this.running)await new Promise<void>(r=>setTimeout(r,0));if(this.failed)throw this.failed.error}
 async listDrafts(){await this.flush();const t=this.tx(await this.db(),[DRAFTS],'readonly'),a=await req(t.objectStore(DRAFTS).getAll());a.forEach(draft);return a.map(clone).sort((x,y)=>x.id.localeCompare(y.id))}
 private relations(events:JournalEvent[],drafts:JournalDraft[]){const ids=new Set<string>(),byRun=new Map<string,JournalEvent[]>(),byDraft=new Map<string,JournalDraft[]>();for(const e of events){event(e);if(ids.has(e.id))throw fail('duplicate event id');ids.add(e.id);const list=byRun.get(e.runId)??[];list.push(e);byRun.set(e.runId,list)}for(const d of drafts){draft(d);const list=byDraft.get(d.id)??[];list.push(d);byDraft.set(d.id,list)}for(const [run,list] of byRun){const ds=byDraft.get(run);if(!ds||ds.length!==1)throw fail('every event run requires exactly one draft');const d=ds[0];if(d.id!==run)throw fail('draft id must equal run id');list.sort((a,b)=>a.sequence-b.sequence);if(list.some((e,index)=>e.sequence!==index))throw fail('non-continuous run sequence');if(list.some(e=>e.actor!==d.actor))throw fail('draft actor mismatch');const latest=list[list.length-1];if(d.lastEventId!==latest.id||d.lastSequence!==latest.sequence)throw fail('draft is not latest event')}for(const d of drafts)if(!byRun.has(d.id))throw fail('draft has no event run')}
 private async readPack():Promise<Pack>{const t=this.tx(await this.db(),[EVENTS,DRAFTS],'readonly'),events=await req(t.objectStore(EVENTS).getAll()),drafts=await req(t.objectStore(DRAFTS).getAll());this.relations(events,drafts);return{format:FORMAT,drafts:drafts.map(clone).sort((a,b)=>a.id.localeCompare(b.id)),events:events.map(clone).sort((a,b)=>a.id.localeCompare(b.id)||a.sequence-b.sequence)}}
 async exportPack():Promise<Pack>{await this.flush();return this.readPack()}
 async exportRecoveryPack():Promise<{format:'key-communicator-manual-journal-recovery-1';persisted:Pack;pending:{event:JournalEvent;draft:JournalDraft}[]}>{const persisted=await this.readPack();return{format:'key-communicator-manual-journal-recovery-1',persisted,pending:this.queue.flatMap(item=>item.pending?[{event:clone(item.pending.event),draft:clone(item.pending.draft)}]:[])}}
 importPack(p:unknown):Promise<void>{const c=clone(p);if(!plain(c)||c.format!==FORMAT||!Array.isArray(c.events)||!Array.isArray(c.drafts)||!keys(c,['format','events','drafts']))return Promise.reject(fail('invalid pack'));const events=c.events as JournalEvent[],drafts=c.drafts as JournalDraft[];try{this.relations(events,drafts)}catch(e){return Promise.reject(e)}return this.enqueue(async()=>{const t=this.tx(await this.db(),[EVENTS,DRAFTS],'readwrite'),es=t.objectStore(EVENTS),ds=t.objectStore(DRAFTS),committed=complete(t);try{for(const e of events){const o=await req(es.get(e.id));if(o!==undefined&&!same(o,e))throw fail('conflicting imported event')}for(const d of drafts){const o=await req(ds.get(d.id));if(o!==undefined&&!same(o,d))throw fail('conflicting imported draft')}const allEvents=await req(es.getAll()),allDrafts=await req(ds.getAll());this.relations([...new Map([...allEvents,...events].map(e=>[e.id,e])).values()],[...new Map([...allDrafts,...drafts].map(d=>[d.id,d])).values()]);for(const e of events)if((await req(es.get(e.id)))===undefined)es.add(e);for(const d of drafts)if((await req(ds.get(d.id)))===undefined)ds.add(d);await committed}catch(e){try{t.abort()}catch{}await committed.catch(()=>{});throw e}})}
 async close(){await this.flush();if(this.database){this.database.close();this.database=null}}
}
export const manualJournal=new ManualJournal();














