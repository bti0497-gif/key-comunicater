import * as E from './engine';
import * as Legacy from '../legacy/v1/experiment/engine';
import * as Pilot3 from './engine-pilot-3';
import type {Capture} from '../research/contract';
export interface Run { researchCapture?:Capture; }
import {knownRuleSet,ruleSnapshot,validateRuleSnapshot,type RuleSetId} from '../language-rules/japanese';
import {knownCandidate,type CandidateId,conditionSnapshot,validateConditionSnapshot} from './condition-candidate';
export interface Script {developmentCorpus?:{id:string;version:string};conditionCandidateId?:CandidateId;}
export interface StudyContext {conditionCandidate?:ReturnType<typeof conditionSnapshot>;}
export interface Script { ruleSetId?:RuleSetId; studyPhase?:'development'|'practice'|'evaluation';usageRights?:string; id: string; title: string; language: 'japanese'; genre: string; source: string; original: string; text: string; reading?: string; role: 'evaluation' | 'dictionary'; version: string; }
export interface StudyContext { readingPolicy?:'declared-reading-v1'|'phonetic-reading-v1';schema:1;executionKind:'automated'|'human_manual'|'test_driver';studyPhase:'development'|'practice'|'evaluation';recordPurpose:'validation'|'research'|'unknown';ruleSet:ReturnType<typeof ruleSnapshot>; corpusId:string;corpusVersion:string; targetReading:string|null; source:string;usageRights:string; humanTimeMs:null;browserActiveMs?:number|null; }
export const contentVersion = (text: string) => { let hash = 2166136261; for (const ch of text) hash = Math.imul(hash ^ ch.codePointAt(0)!, 16777619); return `fnv1a-codepoint-${(hash >>> 0).toString(16)}`; };
export function makeScript(title: string, original: string, genre = 'daily', source = '직접 작성 / 붙여넣기', role: Script['role'] = 'evaluation'): Script {
  return { id: crypto.randomUUID(), title, language: 'japanese', genre, source, original, text: original.replace(/\r\n?/g, '\n'), role, version: contentVersion(original) };
}
export interface Run { studyContext?:StudyContext; experimentContext?: ReturnType<typeof E.experimentContext>; id: string; timestamp: string; schema: 1; versions: typeof E.VERSIONS; script: Script; mode: E.Mode; model: E.Model; playbackRate: number; tracks: E.Track[]; activeWallMs: number; pausedWallMs: number; status: 'complete' | 'failed' | 'interrupted'; results: ReturnType<typeof E.summarize>[]; evaluation: { evaluator: string; criteria: string; timestamp: string | null; note: string }; }
export interface Archive { schema: 1; scripts: Script[]; runs: Run[]; }
function replayEngine(run:Pick<Run,'versions'|'script'>):Pick<typeof E,'createTrack'|'execute'|'summarize'> {
 const expected=E.versionsForRuleSet(run.script?.ruleSetId);
 if(!run.versions||Object.keys(expected).some(key=>run.versions[key]!==expected[key]))throw new Error('지원하지 않는 엔진/규칙 조합입니다. 원본을 보존하세요.');
 return (expected.engine==='1.0.3'?Legacy:expected.engine==='1.1.0'?Pilot3:E) as unknown as Pick<typeof E,'createTrack'|'execute'|'summarize'>;
}
export function uniqueIds(items: {id:string}[], label: string) {
  const ids = new Set<string>();
  for (const item of items) {
    if (!item || typeof item.id !== 'string' || !item.id.trim()) throw new Error(`${label} ID가 없습니다.`);
    if (ids.has(item.id)) throw new Error(`${label} 중복 ID: ${item.id}`);
    ids.add(item.id);
  }
}
export function mergeArchive(current: Archive, incoming: Archive): Archive {
  validateArchive(current); validateArchive(incoming);
  const merge = <T extends {id:string}>(a:T[],b:T[],label:string) => {
    for (const item of b) {
      const existing = a.find(x => x.id === item.id);
      if (existing && JSON.stringify(existing) !== JSON.stringify(item)) throw new Error(`${label} ID 충돌: ${item.id}. 기존 기록을 유지했습니다.`);
    }
    return [...a,...b.filter(item => !a.some(x => x.id === item.id))];
  };
  return {schema:1,scripts:merge(current.scripts,incoming.scripts,'대본'),runs:merge(current.runs,incoming.runs,'실행')};
}
export function validateScript(value: unknown): Script {
  const s = value as Script;
  if(s?.ruleSetId && !knownRuleSet(s.ruleSetId))throw new Error('지원하지 않는 대본 규칙입니다.');
  if(s?.conditionCandidateId && (!knownCandidate(s.conditionCandidateId)||!s.developmentCorpus||typeof s.developmentCorpus.id!=='string'||typeof s.developmentCorpus.version!=='string'))throw new Error('지원하지 않는 동결 검토 후보/개발 대본 묶음입니다.');
  if (!s || typeof s.id !== 'string' || typeof s.title !== 'string' || s.language !== 'japanese' || typeof s.original !== 'string' || typeof s.text !== 'string' || typeof s.source !== 'string' || typeof s.genre !== 'string' || !['evaluation','dictionary'].includes(s.role) || s.text !== s.original.replace(/\r\n?/g, '\n') || s.version !== contentVersion(s.original)) throw new Error('대본 형식 또는 버전이 맞지 않습니다.');
  return s;
}
export function validateArchive(value: unknown): Archive {
  const data = value as Archive;
  if (!data || data.schema !== 1 || !Array.isArray(data.scripts) || !Array.isArray(data.runs)) throw new Error('지원하지 않는 기록 파일입니다.');
  uniqueIds(data.scripts,'대본'); uniqueIds(data.runs,'실행');
  data.scripts.forEach(validateScript);
  for (const r of data.runs) {
    const replayApi=replayEngine(r);
    validateScript(r.script);
    if(r.script.ruleSetId==='ja-min-pilot-4'&&(r.mode!=='basic'||r.studyContext?.readingPolicy!=='phonetic-reading-v1'||r.studyContext.studyPhase!=='development'||r.studyContext.recordPurpose!=='validation'))throw new Error('pilot-4는 발음 읽기 B0 development/validation 조건만 지원합니다.');
    if(r.script.ruleSetId || r.studyContext) {
      const context=r.studyContext;
      if(!context || context.schema!==1 || !['automated','human_manual','test_driver'].includes(context.executionKind) || !['development','practice','evaluation'].includes(context.studyPhase) || !['validation','research','unknown'].includes(context.recordPurpose) || !context.corpusId || !context.corpusVersion || typeof context.source!=='string' || typeof context.usageRights!=='string' || (context.targetReading!==null && typeof context.targetReading!=='string') || context.humanTimeMs!==null)throw new Error('탐색 실행 조건이 올바르지 않습니다.');
      validateRuleSnapshot(context.ruleSet);
      if(r.script.conditionCandidateId||context.conditionCandidate){
        validateConditionSnapshot(context.conditionCandidate);
        const c=context.conditionCandidate!.content;
        if(r.script.conditionCandidateId!==c.id||r.mode!==c.mode||JSON.stringify(r.model)!==JSON.stringify(c.model)||context.ruleSet.sha256!==c.rule.sha256||context.recordPurpose!=='validation'||context.studyPhase!=='development'||context.corpusId!==r.script.developmentCorpus?.id||context.corpusVersion!==r.script.developmentCorpus?.version)throw new Error('동결 검토 후보의 B0/개발/규칙/모델 조건이 실제 실행과 다릅니다.');
      }
      if(context.studyPhase==='evaluation' && context.ruleSet.lifecycle!=='frozen')throw new Error('동결 전 규칙으로 본 평가 기록을 만들 수 없습니다.');
      if(context.targetReading!==(r.script.reading ?? null) || context.source!==r.script.source || context.usageRights!==(r.script.usageRights ?? 'unknown'))throw new Error('탐색 대본의 읽기/출처/사용 권리와 실행 조건이 다릅니다.');
      if(context.browserActiveMs!==undefined && context.browserActiveMs!==null && (!Number.isFinite(context.browserActiveMs) || context.browserActiveMs<0))throw new Error('잘못된 브라우저 측정 시간입니다.');
      if(r.script.ruleSetId!==context.ruleSet.version || (r.script.studyPhase && r.script.studyPhase!==context.studyPhase))throw new Error('대본과 실행의 규칙/용도 조건이 다릅니다.');
    }
    if (r.experimentContext && JSON.stringify(r.experimentContext) !== JSON.stringify(E.experimentContext(r.script.text))) throw new Error('실험 정책 메타데이터가 현재 규칙과 다릅니다.');
    if (r.schema !== 1 || !['basic','prediction','abbreviation'].includes(r.mode) || !r.model || r.model.version !== E.DEFAULT_MODEL.version || !Array.isArray(r.tracks) || r.tracks.length !== 2 || typeof r.id !== 'string' || !['complete','failed','interrupted'].includes(r.status)) throw new Error('기록 엔진 버전 또는 실행 형식이 맞지 않습니다.');
    for (const key of ['tapMs','flickExtraMs','candidateSearchMs','candidateRankMs','commitMs'] as const) if (!Number.isFinite(r.model[key]) || r.model[key] < 0 || (key === 'tapMs' && r.model[key] === 0)) throw new Error('잘못된 시간 계수입니다.');
    if (new Set(r.tracks.map(t => t.keyboard)).size !== 2) throw new Error('양쪽 자판 기록이 필요합니다.');
    for (const t of r.tracks) {
      if (!['cheonjiin','japanese'].includes(t.keyboard) || !Array.isArray(t.logs) || !Number.isInteger(t.cursor) || t.cursor < 0 || typeof t.completed !== 'boolean' || (t.actualCompletionMs !== null && (!Number.isFinite(t.actualCompletionMs) || t.actualCompletionMs < 0))) throw new Error('동작 로그 형식이 맞지 않습니다.');
      if(t.ruleSetId!==r.script.ruleSetId)throw new Error('트랙의 입력 규칙이 대본과 다릅니다.');
      if((t.readingHint!==undefined || r.studyContext?.readingPolicy==='declared-reading-v1'||r.studyContext?.readingPolicy==='phonetic-reading-v1') && t.readingHint!==r.script.reading)throw new Error('트랙의 읽기 조건이 대본과 다릅니다.');
      let replay = replayApi.createTrack(r.script.text, t.keyboard, r.mode,t.ruleSetId,t.readingHint);
      for (const log of t.logs) {
        if (log.line !== log.action.line) throw new Error('동작과 로그의 줄 번호가 다릅니다.');
        replay = replayApi.execute(replay, log.action, r.mode, r.model);
        if (JSON.stringify(replay.logs.at(-1)) !== JSON.stringify(log)) throw new Error('동작 로그 재생 검증에 실패했습니다.');
      }
      if (JSON.stringify(replay.state) !== JSON.stringify(t.state) || replay.modelMs !== t.modelMs || JSON.stringify(replay.plan) !== JSON.stringify(t.plan)) throw new Error('입력 상태가 로그와 일치하지 않습니다.');
      if (t.cursor > t.plan.actions.length || (t.cursor > 0 && (t.cursor !== t.logs.length || JSON.stringify(t.logs.map(l => l.action)) !== JSON.stringify(t.plan.actions.slice(0,t.cursor))))) throw new Error('자동 재생 위치가 로그와 일치하지 않습니다.');
      if (t.failure && (JSON.stringify(t.failure) !== JSON.stringify(t.plan.failure) || t.cursor !== t.plan.actions.length)) throw new Error('실패 상태가 계획과 일치하지 않습니다.');
      if (t.completed && (t.plan.failure || t.cursor !== t.plan.actions.length)) throw new Error('완료 상태가 계획과 일치하지 않습니다.');
    }
    if (JSON.stringify(r.results) !== JSON.stringify(r.tracks.map(t => replayApi.summarize(t, r.script.text)))) throw new Error('결과가 원시 로그와 일치하지 않습니다.');
    for (const key of ['assumption','distancePolicy','characterPolicy'] as const) if (typeof r.model[key] !== 'string' || !r.model[key]) throw new Error('시간 모델 메타데이터가 없습니다.');
    if (r.model.seed !== null && !Number.isFinite(r.model.seed)) throw new Error('잘못된 시드입니다.');
    if (!r.evaluation || ['evaluator','criteria','note'].some(key => typeof r.evaluation[key] !== 'string') || (r.evaluation.timestamp !== null && !Number.isFinite(Date.parse(r.evaluation.timestamp)))) throw new Error('평가 메모 형식이 맞지 않습니다.');
    const status = r.tracks.every(t => t.completed) ? 'complete' : r.tracks.some(t => t.failure) ? 'failed' : 'interrupted';
    if (status !== r.status || !Number.isFinite(r.activeWallMs) || r.activeWallMs < 0 || !Number.isFinite(r.pausedWallMs) || r.pausedWallMs < 0 || !Number.isFinite(r.playbackRate) || r.playbackRate <= 0 || !Number.isFinite(Date.parse(r.timestamp))) throw new Error('실행 상태 또는 시간 정보가 맞지 않습니다.');
  }
  return data;
}
export function downloadArchive(data: Archive) {
  downloadRaw(JSON.stringify(encodeArchive(data)), `key-communicator-${new Date().toISOString().slice(0,10)}.json`);
}

export function downloadRaw(raw: string, name: string) {
  const url = URL.createObjectURL(new Blob([raw], { type: 'application/json' }));
  const a = document.createElement('a'); a.href = url; a.download = name; a.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export type Event = Omit<E.Log, 'before' | 'after'> & { beforeHash: string; afterHash: string };
export type StoredTrack = Omit<E.Track, 'logs'> & { logs: Event[]; checkpoints: { sequence: number; state: E.InputState }[] };
export type StoredRun = Omit<Run, 'tracks'> & { tracks: StoredTrack[] };
export interface StoredArchive { schema: 2; scripts: Script[]; runs: StoredRun[]; }
const stateHash = (s: E.InputState) => contentVersion(JSON.stringify(s));
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
export function encodeRun(run: Run): StoredRun {
  return { ...run, tracks: run.tracks.map(t => ({ ...t,
    logs: t.logs.map(({ before, after, ...event }) => ({ ...event, beforeHash: stateHash(before), afterHash: stateHash(after) })),
    checkpoints: t.logs.filter(l => (l.sequence + 1) % 128 === 0).map(l => ({ sequence: l.sequence, state: l.after })),
  })) };
}
export const encodeArchive = (archive: Archive): StoredArchive => ({ schema: 2, scripts: archive.scripts, runs: archive.runs.map(encodeRun) });
export function decodeRun(raw: StoredRun): Run {
  if (!raw || !Array.isArray(raw.tracks) || !raw.versions) throw new Error('현재 엔진에서 재생할 수 없는 기록 버전입니다.');
  const replayApi=replayEngine(raw);
  const tracks = raw.tracks.map(t => {
    if (!Array.isArray(t.logs) || !Array.isArray(t.checkpoints)) throw new Error('이벤트/체크포인트 형식이 맞지 않습니다.');
    let replay = replayApi.createTrack(raw.script.text, t.keyboard, raw.mode,t.ruleSetId,t.readingHint);
    const checkpoints: StoredTrack['checkpoints'] = [];
    for (const event of t.logs) {
      replay = replayApi.execute(replay, event.action, raw.mode, raw.model);
      const { before, after, ...expected } = replay.logs.at(-1)!;
      if (!same({ ...expected, beforeHash: stateHash(before), afterHash: stateHash(after) }, event)) throw new Error('원시 이벤트 재생 검증에 실패했습니다.');
      if ((event.sequence + 1) % 128 === 0) checkpoints.push({ sequence: event.sequence, state: after });
    }
    if (!same(checkpoints, t.checkpoints)) throw new Error('체크포인트가 재생 결과와 일치하지 않습니다.');
    const { checkpoints: ignored, ...fields } = t;
    return { ...fields, logs: replay.logs };
  });
  const run: Run = { ...raw, tracks };
  validateArchive({ schema: 1, scripts: [], runs: [run] });
  return run;
}
export function decodeArchive(raw: unknown): Archive {
  if ((raw as Archive)?.schema === 1) return validateArchive(raw);
  const data = raw as StoredArchive;
  if (!data || data.schema !== 2 || !Array.isArray(data.scripts) || !Array.isArray(data.runs)) throw new Error('지원하지 않는 기록 파일입니다.');
  return validateArchive({ schema: 1, scripts: data.scripts, runs: data.runs.map(decodeRun) });
}
