import * as S from '../experiment/storage';
import {CONTRACT,validateMessage,type Entry,type Message,type ResearchPack,type RunEntry} from './contract';

export interface Relations {
  nodes:Map<string,{message:Message;entry:Entry}>;
  issues:Map<string,string>;
  ordered:Message[];
}
// Called on individually verified messages. A broken branch never removes
// independent runs/annotations from the deliverable topological order.
export function inspectRelations(messages:Message[]):Relations {
  const nodes:Relations['nodes']=new Map(),issues=new Map<string,string>();
  for(const m of messages){
    try{const entry=JSON.parse(m.payload) as Entry,old=nodes.get(m.id);
      if(old&&(old.message.hash!==m.hash||old.message.payload!==m.payload))issues.set(m.id,`${m.id}: 같은 메시지 ID의 내용 충돌`);
      else nodes.set(m.id,{message:m,entry});
    }catch{issues.set(m.id,`${m.id}: 메시지 JSON 오류`);}
  }
  const conditions=new Map<string,{value:string;ids:string[]}>();
  const stable=(value:unknown):string=>JSON.stringify(value,(_key,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v);
  for(const [id,{entry:e}] of nodes){
    if(e.kind!=='run')continue;
    const r=JSON.parse(e.runJson) as S.StoredRun;
    const {browserActiveMs:ignored,...study}=r.studyContext??{};
    const value=stable({timestamp:r.timestamp,versions:r.versions,script:r.script,mode:r.mode,model:r.model,playbackRate:r.playbackRate,studyContext:r.studyContext?study:null});
    const group=conditions.get(e.runId);
    if(!group)conditions.set(e.runId,{value,ids:[id]});
    else{group.ids.push(id);if(group.value!==value||group.ids.some(key=>issues.has(key)))for(const key of group.ids)issues.set(key,`${key}: M2R01 같은 runId ${e.runId}의 대본/실행 조건 불일치; 새 조건은 새 실행 ID로 기록하세요.`);}
  }
  for(const [id,{entry:e}] of nodes){
    if(e.kind!=='annotation')continue;
    const base=nodes.get(e.baseId);
    if(!base||base.entry.kind!=='run')issues.set(id,`${id}: 원시 실행 baseId ${e.baseId} 없음`);
    else if(base.entry.runId!==e.runId)issues.set(id,`${id}: baseId ${e.baseId}의 runId 불일치`);
    else if(base.message.hash!==e.baseHash)issues.set(id,`${id}: baseId ${e.baseId}의 baseHash 불일치`);
    else if(issues.has(e.baseId))issues.set(id,`${id}: 원시 실행 ${e.baseId} 차단: ${issues.get(e.baseId)}`);
    if(e.previousId!==null){const prior=nodes.get(e.previousId);
      if(!prior||prior.entry.kind!=='annotation')issues.set(id,`${id}: 선행 메모 ${e.previousId} 없음`);
      else if(prior.entry.runId!==e.runId)issues.set(id,`${id}: 선행 메모 ${e.previousId}의 runId 불일치`);
    }
  }
  const ordered:Message[]=[...nodes.values()].filter(n=>n.entry.kind==='run'&&!issues.has(n.message.id)).map(n=>n.message);
  const done=new Set(ordered.map(m=>m.id));
  for(const [start,{entry}] of nodes){
    if(entry.kind!=='annotation'||done.has(start))continue;
    const path:string[]=[],positions=new Map<string,number>();let id:string|null=start;
    while(id!==null&&!done.has(id)){
      if(positions.has(id)){const cycle=path.slice(positions.get(id));for(const key of cycle)issues.set(key,`${key}: 선행 메모 순환 (${cycle.join(' -> ')})`);break;}
      const node=nodes.get(id);if(!node||node.entry.kind!=='annotation')break;
      positions.set(id,path.length);path.push(id);
      if(issues.has(id))break;id=node.entry.previousId;
    }
    for(const key of path.reverse()){
      const node=nodes.get(key)!;const e=node.entry;
      if(e.kind==='annotation'&&e.previousId!==null&&issues.has(e.previousId)&&!issues.has(key))issues.set(key,`${key}: 선행 메모 ${e.previousId} 차단: ${issues.get(e.previousId)}`);
      if(!issues.has(key))ordered.push(node.message);done.add(key);
    }
  }
  return {nodes,issues,ordered};
}

export async function validateIncoming(messages:Message[],existing:Message[]):Promise<Relations> {
  if(!Array.isArray(messages))throw new Error('연구 메시지 목록 오류');
  const usable:Message[]=[];
  for(const m of existing){try{await validateMessage(m);usable.push(m);}catch{/* original stays protected in IndexedDB; cannot supply a reference */}}
  for(const m of messages){await validateMessage(m);const old=existing.find(x=>x.id===m.id);if(old&&(old.hash!==m.hash||old.payload!==m.payload))throw new Error(`${m.id}: 기존 원시 메시지 ID 충돌`);}
  const graph=inspectRelations([...usable,...messages]);
  for(const m of messages)if(graph.issues.has(m.id))throw new Error(graph.issues.get(m.id));
  return graph;
}

// Only comparison is normalized for JSON whitespace. Original strings and their
// payload hashes are never changed. All run fields, including events, are bound.
export function displayMessage(run:S.Run,messages:Message[]):Message|undefined {
  const encoded=JSON.stringify(S.encodeRun(run));
  return messages.filter(m=>{try{const e=JSON.parse(m.payload) as Entry;return e.kind==='run'&&e.runId===run.id&&JSON.stringify(JSON.parse(e.runJson))===encoded;}catch{return false;}})
    .sort((a,b)=>{const x=JSON.parse(a.payload) as RunEntry,y=JSON.parse(b.payload) as RunEntry;return Number(y.stage==='final')-Number(x.stage==='final')||a.id.localeCompare(b.id);})[0];
}
export function assertDisplayBindings(archive:S.Archive,messages:Message[],unlinkedRunIds:string[]=[]) {
  if(!Array.isArray(unlinkedRunIds)||unlinkedRunIds.some(id=>typeof id!=='string'||!archive.runs.some(r=>r.id===id))||new Set(unlinkedRunIds).size!==unlinkedRunIds.length)throw new Error('미전송 legacy 실행 목록 오류');
  const graph=inspectRelations(messages);
  for(const run of archive.runs){
    const matched=displayMessage(run,messages);
    if(matched){if(graph.issues.has(matched.id))throw new Error(graph.issues.get(matched.id));continue;}
    const peers=messages.filter(m=>{const e=JSON.parse(m.payload) as Entry;return e.kind==='run'&&e.runId===run.id;});
    if(peers.length)throw new Error(`M2R01 ${run.id}: 표시 실행과 snapshot/final 원시 내용이 일치하지 않습니다.`);
    if(!unlinkedRunIds.includes(run.id))throw new Error(`M2R01 ${run.id}: 표시 실행을 연결할 원시 메시지가 없습니다.`);
  }
}
export async function validatePack(pack:ResearchPack,existing:Message[]=[]) {
  if(!pack||pack.format!==CONTRACT)throw new Error('지원하지 않는 연구 묶음');
  const archive=S.decodeArchive(pack.archive),graph=await validateIncoming(pack.messages,existing);
  assertDisplayBindings(archive,[...graph.nodes.values()].map(n=>n.message),pack.unlinkedRunIds??[]);
  return {archive,graph};
}
export function makePack(archive:S.Archive,messages:Message[]):ResearchPack {
  const unlinkedRunIds=archive.runs.filter(r=>!displayMessage(r,messages)&&!messages.some(m=>{const e=JSON.parse(m.payload) as Entry;return e.kind==='run'&&e.runId===r.id;})).map(r=>r.id);
  return {format:CONTRACT,archive:S.encodeArchive(archive),messages,...(unlinkedRunIds.length?{unlinkedRunIds}:{})};
}
