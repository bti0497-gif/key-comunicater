import type {Repository} from '../experiment/repository';
import {validateMessage,type QueueItem} from './contract';
import type {Run} from '../experiment/storage';
import {inspectRelations,displayMessage,type Relations} from './relations';

export interface Connection {url:string;token:string;}
export interface ConnectionStatus {connected:boolean;databaseId:string|null;location:string|null;error:string|null;}
export function validateConnection(config:Connection) {
  const u=new URL(config.url);
  if(u.protocol!=='http:'||!['127.0.0.1','localhost','[::1]'].includes(u.hostname)||u.username||u.password||u.search||u.hash||u.pathname!=='/')throw new Error('연구 API는 loopback HTTP 주소만 사용할 수 있습니다.');
  if(!config.token.trim())throw new Error('로컬 API 연결 키가 필요합니다.');
  return u.origin;
}
export async function apiRequest(config:Connection,path:string,body?:unknown,fetcher:typeof fetch=fetch) {
  const url=validateConnection(config);
  const response=await fetcher(url+path,{method:body===undefined?'GET':'POST',headers:{Authorization:`Bearer ${config.token}`,...(body===undefined?{}:{'Content-Type':'application/json'})},body:body===undefined?undefined:JSON.stringify(body),signal:AbortSignal.timeout(8000),credentials:'omit',cache:'no-store'});
  const data=await response.json();if(!response.ok)throw new Error(`${response.status}: ${data.error||response.statusText}`);return data;
}
export async function syncResearch(repo:Repository,config:Connection,fetcher:typeof fetch=fetch):Promise<ConnectionStatus> {
  let health;
  try{health=await apiRequest(config,'/v1/health',undefined,fetcher);}catch(e){return {connected:false,databaseId:null,location:null,error:String(e)};}
  // A receipt from a different restored/new DB is not proof of storage here.
  const {items}=await repo.research();
  let error:string|null=null;
  const graph=inspectRelations(items),failed=new Set<string>();
  for(const [id,reason] of graph.issues){await repo.acknowledge(id,{state:'failed',error:`참조 차단: ${reason}`});failed.add(id);}
  if(graph.issues.size)error=`${graph.issues.size}건 참조 차단. 대상과 원인은 저장 상태에서 확인하고 선행 기록을 가져온 뒤 재시도하세요.`;
  for(const message of graph.ordered) {
    const item=items.find(m=>m.id===message.id)!;
    const entry=graph.nodes.get(item.id)!.entry;
    if(entry.kind==='annotation'&&(failed.has(entry.baseId)||(entry.previousId!==null&&failed.has(entry.previousId)))){failed.add(item.id);await repo.acknowledge(item.id,{state:'failed',error:`종속 전송 대기: ${entry.baseId} / ${entry.previousId??'선행 없음'}`});continue;}
    if(item.state==='saved'&&item.receipt?.hash===item.hash&&item.receipt?.databaseId===health.databaseId)continue;
    try {
      await validateMessage(item);
      const receipt=await apiRequest(config,'/v1/entries',{id:item.id,hash:item.hash,payload:item.payload},fetcher);
      if(receipt.id!==item.id||receipt.hash!==item.hash||receipt.databaseId!==health.databaseId||!Number.isFinite(Date.parse(receipt.committedAt)))throw new Error('DB 저장 영수증 불일치');
      await repo.acknowledge(item.id,{state:'saved',attempts:item.attempts+1,error:null,receipt:{databaseId:receipt.databaseId,hash:receipt.hash,committedAt:receipt.committedAt}});
    } catch(e) {
      failed.add(item.id);error=String(e);await repo.acknowledge(item.id,{state:'failed',attempts:item.attempts+1,error,receipt:null});
    }
  }
  return {connected:true,databaseId:health.databaseId,location:health.location,error};
}
function labelWithRelations(items:QueueItem[],run:Run,connection:ConnectionStatus,relations:Relations) {
  const m=displayMessage(run,items) as QueueItem|undefined;
  if(!m)return items.some(m=>{const e=JSON.parse(m.payload);return e.kind==='run'&&e.runId===run.id;})?'연구 DB 내용 불일치 · 표시본 미연결':'연구 DB 전송 대기 (아직 대기열에 없음)';
  if(relations.issues.has(m.id))return '연구 DB 기록 내용 오류 · 전송 차단';
  if(m.state==='failed')return '전송 실패 / 재시도 필요';
  if(m.state==='saved'&&m.receipt?.hash===m.hash&&Number.isFinite(Date.parse(m.receipt.committedAt))&&m.receipt.databaseId===(connection.databaseId??m.receipt.databaseId))return connection.connected?'연구 DB 저장 완료 (표시본)':'연구 DB 저장 완료 (표시본의 이전 연결 영수증)';
  return '연구 DB 전송 대기';
}
export function queueLabel(items:QueueItem[],run:Run,connection:ConnectionStatus) {return labelWithRelations(items,run,connection,inspectRelations(items));}
// One graph per immutable queue revision, rather than one per rendered row.
export function queueLabels(items:QueueItem[],runs:Run[],connection:ConnectionStatus) {
  const relations=inspectRelations(items);
  return new Map(runs.map(run=>[run.id,labelWithRelations(items,run,connection,relations)]));
}
