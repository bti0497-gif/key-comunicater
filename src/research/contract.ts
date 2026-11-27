import * as S from '../experiment/storage';
import * as E from '../experiment/engine';
import {KANA_KANJI_DICT} from '../utils/japaneseFlick';
import build from './build-identity.json';
import legacyReplay from './replay-adapter-legacy.json';
import pilot3Replay from './replay-adapter-pilot-3.json';

export const CONTRACT = 'key-communicator-research-1';
export const sha256 = async (text:string) => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text)))).map(x=>x.toString(16).padStart(2,'0')).join('');
export interface Capture {
  build:typeof build;
  environment:{userAgent:string; platform:string; viewport:{width:number;height:number}; inputObservation:'app-physical-actions'; hardware:null; deviceId:null};
}
// Upload adapter identity is separate from the original run's nullable capture.
const replayPaths=['src/experiment/engine.ts','src/utils/japaneseFlick.ts','src/utils/hangulCheonjiin.ts','src/utils/hangulToKana.ts','src/language-rules/japanese.ts','src/language-rules/japanese-pilot-3.json','src/language-rules/japanese-coda.ts','src/language-rules/japanese-pilot-4.json','src/language-rules/japanese-orthography.ts','src/experiment/orthography-state.ts'];
const replaySources=Object.fromEntries(replayPaths.map(p=>[p,build.sources[p]]));
export const replayBundle = (run?:S.Run) => !run||run.versions.engine==='1.0.3'?structuredClone(legacyReplay):run.versions.engine==='1.1.0'?structuredClone(pilot3Replay):({schema:1,versions:E.PHONETIC_VERSIONS,dictionary:KANA_KANJI_DICT,sourceReference:replaySources,
  policy:'built-in dictionary order; engine candidates/plan/cost implementation identified by source hashes; no learning',
  scope:'upload replay adapter; original capture is separately nullable'});
export type RunEntry = {schema:1;kind:'run';id:string;runId:string;stage:'snapshot'|'final';runJson:string;replay:ReturnType<typeof replayBundle>};
export type AnnotationEntry = {schema:1;kind:'annotation';id:string;runId:string;baseId:string;baseHash:string;previousId:string|null;timestamp:string;evaluator:string;criteria:string;note:string;excluded:boolean;exclusionReason:string};
export type Entry = RunEntry | AnnotationEntry;
export interface Message {id:string;hash:string;payload:string;}
export interface QueueItem extends Message {state:'pending'|'saved'|'failed';attempts:number;error:string|null;receipt:{databaseId:string;hash:string;committedAt:string}|null;}
export interface ResearchStatus {items:QueueItem[];quarantine:{id:string;raw:string;reason:string}[];}
export interface ResearchPack {format:typeof CONTRACT;archive:S.StoredArchive;messages:Message[];unlinkedRunIds?:string[];}
export async function message(entry:Entry):Promise<Message> {const payload=JSON.stringify(entry);return {id:entry.id,hash:await sha256(payload),payload};}
export async function runMessage(run:S.Run,stage:RunEntry['stage']):Promise<Message> {
  S.validateArchive({schema:1,scripts:[],runs:[run]});
  const runJson=JSON.stringify(S.encodeRun(run));
  const id=stage==='final'?`${run.id}/final`:`${run.id}/snapshot/${await sha256(runJson)}`;
  return message({schema:1,kind:'run',id,runId:run.id,stage,runJson,replay:replayBundle(run)});
}
const nonempty=(x:unknown):x is string=>typeof x==='string'&&x.length>0;
export async function validateMessage(raw:unknown):Promise<Entry> {
  const m=raw as Message;
  if(!m||!nonempty(m.id)||m.id.length>512||typeof m.payload!=='string'||!/^[a-f0-9]{64}$/.test(m.hash)||await sha256(m.payload)!==m.hash)throw new Error('연구 payload SHA-256 또는 ID가 올바르지 않습니다.');
  const e=JSON.parse(m.payload) as Entry;
  if(e?.schema!==1||e.id!==m.id||!nonempty(e.runId))throw new Error('지원하지 않는 연구 기록 계약입니다.');
  if(e.kind==='run') {
    if(!['snapshot','final'].includes(e.stage)||typeof e.runJson!=='string')throw new Error('스냅샷/최종 기록 형식 오류');
    const run=S.decodeRun(JSON.parse(e.runJson));
    const expected=e.stage==='final'?`${run.id}/final`:`${run.id}/snapshot/${await sha256(e.runJson)}`;
    if(run.id!==e.runId||expected!==e.id)throw new Error('실행과 스냅샷 ID가 다릅니다.');
    if(JSON.stringify(e.replay)!==JSON.stringify(replayBundle(run)))throw new Error('지원하지 않는 재생 어댑터/사전입니다. 원본을 보존하세요.');
    if(run.researchCapture) {
      const b=run.researchCapture.build;
      if(b?.schema!==1||typeof b.head!=='string'||!b.sources||!/^m2-1-[a-f0-9]{64}$/.test(b.id)||b.id!==`m2-1-${await sha256(JSON.stringify({schema:b.schema,head:b.head,sources:b.sources}))}`||run.researchCapture.environment?.inputObservation!=='app-physical-actions')throw new Error('원본 빌드/관측 환경 형식 오류');
    }
  } else if(e.kind==='annotation') {
    if(!nonempty(e.baseId)||!/^[a-f0-9]{64}$/.test(e.baseHash)||!Number.isFinite(Date.parse(e.timestamp))||![e.evaluator,e.criteria,e.note,e.exclusionReason].every(x=>typeof x==='string')||typeof e.excluded!=='boolean'||(e.excluded&&!e.exclusionReason.trim())||(e.previousId!==null&&!nonempty(e.previousId)))throw new Error('메모/제외 이력 형식 오류');
  } else throw new Error('지원하지 않는 연구 기록 종류입니다.');
  return e;
}
export function browserCapture():Capture {return {build,environment:{userAgent:navigator.userAgent,platform:navigator.platform,viewport:{width:innerWidth,height:innerHeight},inputObservation:'app-physical-actions',hardware:null,deviceId:null}};}
export function latestAnnotation(items:QueueItem[],runId:string):AnnotationEntry|undefined {
  return latestAnnotations(items).get(runId);
}
export function latestAnnotations(items:QueueItem[]):Map<string,AnnotationEntry> {
  const groups=new Map<string,AnnotationEntry[]>(),result=new Map<string,AnnotationEntry>();
  for(const m of items){const e=JSON.parse(m.payload) as Entry;if(e.kind==='annotation'){const group=groups.get(e.runId)??[];group.push(e);groups.set(e.runId,group);}}
  for(const [runId,notes] of groups){const referenced=new Set(notes.map(n=>n.previousId));const last=notes.filter(e=>!referenced.has(e.id)).sort((a,b)=>a.timestamp.localeCompare(b.timestamp)||a.id.localeCompare(b.id)).at(-1);if(last)result.set(runId,last);}
  return result;
}
export function sameResearch(a:ResearchStatus,b:ResearchStatus):boolean {
  return a.items.length===b.items.length&&a.quarantine.length===b.quarantine.length&&a.items.every((x,i)=>{const y=b.items[i];return x.id===y.id&&x.hash===y.hash&&x.payload===y.payload&&x.state===y.state&&x.attempts===y.attempts&&x.error===y.error&&(x.receipt==null?x.receipt===y.receipt:y.receipt!=null&&x.receipt.databaseId===y.receipt.databaseId&&x.receipt.hash===y.receipt.hash&&x.receipt.committedAt===y.receipt.committedAt);})&&a.quarantine.every((x,i)=>{const y=b.quarantine[i];return x.id===y.id&&x.raw===y.raw&&x.reason===y.reason;});
}
