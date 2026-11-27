import React, { useEffect, useRef, useState } from 'react';
import { PhoneSimulator } from './components/PhoneSimulator';
import { BENCHMARK_PRESETS } from './data/benchmarks';
import { createInitialMetrics } from './utils/metricsEngine';
import { getComposingChar } from './utils/hangulCheonjiin';
import * as E from './experiment/engine';
import * as S from './experiment/storage';
import { repository, RecoveryItem } from './experiment/repository';
import { TrialRecorder, initialRecordingState } from './experiment/trial-recorder';
import type { JournalDraft } from './experiment/manual-journal';
import {explorationScripts,studyContext} from './experiment/exploration';
import {m22Scripts} from './experiment/m22';
import {codaScripts,codaRegressionScripts} from './experiment/coda';
import {phoneticScripts} from './experiment/phonetic';
import {conditionSnapshot} from './experiment/condition-candidate';
import * as R from './research/contract';
import {syncResearch,queueLabels,type Connection,type ConnectionStatus} from './research/client';
import {inspectRelations,makePack,validatePack} from './research/relations';
import {getTelemetryStatus,sanitizeScriptId,submitTelemetrySession} from './research/telemetryClient';
import { computeJapaneseTrackErgonomics } from './ergonomics/layoutMetrics';

const presets: S.Script[] = BENCHMARK_PRESETS.map(b => ({ id: b.id, title: b.title, language: 'japanese', genre: b.category === 'tech' ? 'academic' : b.category === 'business' ? 'business' : 'daily', source: '기존 내장 대본 (출처 미기록)', original: b.japaneseText, text: b.japaneseText, reading: b.hiraganaText, role: 'evaluation', version: S.contentVersion(b.japaneseText) }));
const modeNames = { basic: '기본 입력', prediction: '일반 추천', abbreviation: '추천 + 천지인 초성' };
presets.unshift(...codaScripts);
presets.unshift(...phoneticScripts);
presets.push(...explorationScripts,...m22Scripts,...codaRegressionScripts);
const stateNames = { idle: '대기', running: '실행 중', paused: '일시정지', done: '종료' };
const genres = { daily: '일상회화', chat: '온라인 채팅', prose: '산문', business: '뉴스·업무', academic: '전문·학술' };
const field = 'bg-slate-800 rounded p-2 text-sm min-w-0 max-w-full';
const button = 'border border-slate-600 rounded px-3 py-2 text-sm disabled:opacity-40';
export default function ExperimentApp({ embedded = false }: { embedded?: boolean } = {}) {
  const [jaViewMode, setJaViewMode] = useState<'chat' | 'document'>('chat');
  const [archive, setArchive] = useState<S.Archive>({ schema: 1, scripts: [], runs: [] });
  const [storageReady, setStorageReady] = useState(false);
  const [recording,setRecording]=useState(initialRecordingState);
  const [manualActor,setManualActor]=useState<'human_manual'|'test_driver'>('human_manual');
  const [transitioning,setTransitioning]=useState(false);
  const transitionRef=useRef(false);
  const recorderRef=useRef<TrialRecorder|null>(null);
  const persistRunRef=useRef<(run:S.Run)=>Promise<boolean>>(async()=>false);
  const [storageError,setStorageError]=useState<string|null>(null);
  const [saving, setSaving] = useState(false);
  const [recovery, setRecovery] = useState<RecoveryItem[]>([]);
  const [backups, setBackups] = useState<{ id: string; raw: string; source: string }[]>([]);
  const [unsaved, setUnsaved] = useState<string[]>([]);
  const [recordSearch,setRecordSearch] = useState('');
  const [recordPage,setRecordPage] = useState(0);
  const [recordMode,setRecordMode] = useState('all');
  const [recordGenre,setRecordGenre] = useState('all');
  const [recordDate,setRecordDate] = useState('');
  const archiveRef = useRef(archive);
  const persistenceQueue = useRef(Promise.resolve());
  const persistedObjects = useRef(new Map<string, unknown>());
  const [notice, setNotice] = useState('');
  const [restoreText,setRestoreText]=useState('');
  const [research,setResearch]=useState<R.ResearchStatus>({items:[],quarantine:[]});
  const relations=React.useMemo(()=>inspectRelations(research.items),[research.items]);
  const trustedItems=research.items.filter(m=>!relations.issues.has(m.id));
  const latestNotes=React.useMemo(()=>R.latestAnnotations(research.items.filter(m=>!relations.issues.has(m.id))),[research.items,relations]);
  const [connection,setConnection]=useState<Connection>(()=>{try{return JSON.parse(localStorage.getItem('key-communicator-research-connection-v1')||'null')||{url:'http://127.0.0.1:4317',token:''};}catch{return {url:'http://127.0.0.1:4317',token:''};}});
  const connectionRef=useRef(connection);connectionRef.current=connection;
  const [connectionStatus,setConnectionStatus]=useState<ConnectionStatus>({connected:false,databaseId:null,location:null,error:null});
  const savedLabels=React.useMemo(()=>queueLabels(research.items,archive.runs,connectionStatus),[research.items,archive.runs,connectionStatus]);
  const syncInFlight=useRef(false);
  const [syncing,setSyncing]=useState(false);
  const [excluded,setExcluded]=useState(false),[exclusionReason,setExclusionReason]=useState('');
  const capture=useRef<R.Capture|null>(null);
  const refreshResearch=async()=>{const next=await repository.research();setResearch(previous=>R.sameResearch(previous,next)?previous:next);};
  const sync=async()=>{
    if(syncInFlight.current)return;
    syncInFlight.current=true;setSyncing(true);
    try{const config=connectionRef.current;localStorage.setItem('key-communicator-research-connection-v1',JSON.stringify(config));const next=await syncResearch(repository,config);setConnectionStatus(previous=>previous.connected===next.connected&&previous.databaseId===next.databaseId&&previous.location===next.location&&previous.error===next.error?previous:next);await refreshResearch();}
    catch(e){setConnectionStatus({connected:false,databaseId:null,location:null,error:String(e)});}
    finally{syncInFlight.current=false;setSyncing(false);}
  };
  const [script, setScript] = useState(presets[0]);
  const [mode, setMode] = useState<E.Mode>('basic');
  const [model, setModel] = useState<E.Model>({ ...E.DEFAULT_MODEL });
  const [playbackRate, setPlaybackRate] = useState(1);
  const [status, setStatus] = useState<keyof typeof stateNames>('idle');
  const [tracks, setTracks] = useState<E.Track[]>(() => [E.createTrack(presets[0].text, 'cheonjiin', 'basic',presets[0].ruleSetId,presets[0].reading), E.createTrack(presets[0].text, 'japanese', 'basic',presets[0].ruleSetId,presets[0].reading)]);
  const tracksRef = useRef(tracks);
  const clock = useRef({ start: 0, accumulated: 0, paused: 0, pausedAt: 0 });
  const [wallMs, setWallMs] = useState(0);
  const runMeta = useRef({ id: crypto.randomUUID(), timestamp: new Date().toISOString() });
  const executionKind=useRef<S.StudyContext['executionKind']>('human_manual');
  const humanTypingTimingRef = useRef<{
    cheonjiin: { lastAt: number; activeMs: number; taps: number };
    japanese: { lastAt: number; activeMs: number; taps: number };
  }>({
    cheonjiin: { lastAt: 0, activeMs: 0, taps: 0 },
    japanese: { lastAt: 0, activeMs: 0, taps: 0 },
  });
  const submittedTelemetryKeysRef = useRef(new Set<string>());
  const [loadedRun, setLoadedRun] = useState<S.Run | null>(null);
  const [draft, setDraft] = useState('');
  const [phoneticReading,setPhoneticReading]=useState('');
  const [title, setTitle] = useState('');
  const [source, setSource] = useState('직접 작성');
  const [genre, setGenre] = useState('daily');
  const [role, setRole] = useState<S.Script['role']>('evaluation');
  const [genreFilter, setGenreFilter] = useState('all');
  const [evaluation, setEvaluation] = useState({ evaluator: '', criteria: '', timestamp: null as string | null, note: '' });
  const autoSaved = useRef('');
  const persist = (data: S.Archive,messages?:R.Message[]): Promise<boolean> => {
    archiveRef.current = data; setArchive(data); setSaving(true);
    const objects = [...data.runs, ...data.scripts];
    const pendingIds = objects.filter(item => persistedObjects.current.get(item.id) !== item).map(item => item.id);
    setUnsaved(ids => [...new Set([...ids, ...pendingIds])]);
    const task = persistenceQueue.current.then(async () => {
      try {
        await repository.save(data,messages);
        await refreshResearch();
        if(connectionRef.current.token)void sync();
        objects.forEach(item => persistedObjects.current.set(item.id, item));
        const latest = archiveRef.current;
        setUnsaved([...latest.runs,...latest.scripts].filter(item => persistedObjects.current.get(item.id) !== item).map(item => item.id));
        return true;
      } catch (error) {
        setNotice(`저장 실패: ${String(error)}. 미저장 기록은 메모리에만 있습니다. JSON으로 복구할 수 있습니다.`);
        return false;
      }
    });
    persistenceQueue.current = task.then(() => undefined);
    task.finally(() => { if (persistenceQueue.current === tail) setSaving(false); });
    const tail = persistenceQueue.current;
    return task;
  };
  persistRunRef.current=run=>persist({...archiveRef.current,runs:[run,...archiveRef.current.runs.filter(r=>r.id!==run.id)]});
  if(!recorderRef.current)recorderRef.current=new TrialRecorder({save:run=>persistRunRef.current(run),change:setRecording});
  const recorder=recorderRef.current;
  useEffect(()=>{void recorder.start().catch(error=>setNotice(String(error)));},[]);
  useEffect(()=>{
    const visibility=()=>{if(recorder.hasCurrent&&!transitionRef.current){recorder.boundary('visibility',{state:document.visibilityState});if(document.hidden)void recorder.checkpoint();}};
    document.addEventListener('visibilitychange',visibility);
    return()=>document.removeEventListener('visibilitychange',visibility);
  },[]);
  useEffect(() => {
    let cancelled = false;
    repository.load().then(loaded => {
      if (cancelled) return;
      archiveRef.current = loaded.archive; setArchive(loaded.archive); setRecovery(loaded.recovery); setBackups(loaded.backups); setStorageReady(true);
      [...loaded.archive.runs, ...loaded.archive.scripts].forEach(item => persistedObjects.current.set(item.id, item));
      void refreshResearch();
      if (loaded.recovery.length) setNotice('구버전·손상 기록을 읽기 전용으로 격리했습니다. 원본은 변경하지 않았으며 다운로드할 수 있습니다.');
    }).catch(error => { if (!cancelled) { setStorageReady(true);setStorageError(String(error)); setNotice(`저장소 읽기 실패: ${String(error)}. 원본 보호를 위해 영구 저장을 차단합니다.`); } });
    return () => { cancelled = true; };
  }, []);
  useEffect(()=>{
    if(!storageReady)return;
    const retry=()=>{if(connectionRef.current.token)void sync();};retry();
    const timer=window.setInterval(retry,5000);window.addEventListener('online',retry);
    return()=>{clearInterval(timer);window.removeEventListener('online',retry);};
  },[storageReady]);
  useEffect(() => {
    if (!unsaved.length && !saving && !recorder.dirty) return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ''; };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [unsaved.length, saving,recording]);
  const updateTracks = (next: E.Track[]) => { tracksRef.current = next; setTracks(next); };
  const preserveBeforeTransition=async(reason:string)=>{
    if(transitionRef.current)return false;
    transitionRef.current=true;setTransitioning(true);
    try {const ok=await recorder.finish(reason);if(!ok)setNotice('저장 확인 실패로 화면 전환을 중단했습니다. 자동 저장 재시도 또는 입력 일지 복구 JSON을 이용하세요.');return ok;}
    finally{transitionRef.current=false;setTransitioning(false);}
  };
  const reset = async (nextScript = script, nextMode = mode) => {
    if(!await preserveBeforeTransition(nextScript.id===script.id?'reset':'script-change'))return false;
    capture.current=R.browserCapture();setExcluded(false);setExclusionReason('');
    setStatus('idle'); setLoadedRun(null); setWallMs(0); setEvaluation({ evaluator: '', criteria: '', timestamp: null, note: '' });
    clock.current = { start: 0, accumulated: 0, paused: 0, pausedAt: 0 };
    humanTypingTimingRef.current = {
      cheonjiin: { lastAt: 0, activeMs: 0, taps: 0 },
      japanese: { lastAt: 0, activeMs: 0, taps: 0 },
    };
    runMeta.current = { id: crypto.randomUUID(), timestamp: new Date().toISOString() };
    executionKind.current=manualActor;
    updateTracks([E.createTrack(nextScript.text, 'cheonjiin', nextMode,nextScript.ruleSetId,nextScript.ruleSetId ? nextScript.reading : undefined), E.createTrack(nextScript.text, 'japanese', nextMode,nextScript.ruleSetId,nextScript.ruleSetId ? nextScript.reading : undefined)]);
    return true;
  };
  const selectScript = async(s: S.Script) => { const nextMode=s.conditionCandidateId||s.ruleSetId==='ja-min-pilot-4'?'basic':mode;if(!await reset(s,nextMode))return;setMode(nextMode);if(s.conditionCandidateId)setModel({...E.DEFAULT_MODEL});setScript(s); };
  const snapshot = (activeMs=wallMs): S.Run => ({ ...runMeta.current, schema: 1, ...(script.ruleSetId ? {studyContext:studyContext(script,executionKind.current,executionKind.current==='automated'?activeMs:null)} : {}), versions: E.versionsForRuleSet(script.ruleSetId), experimentContext:E.experimentContext(script.text), script, mode, model: { ...model }, playbackRate, tracks: tracksRef.current, activeWallMs: activeMs, pausedWallMs: clock.current.paused + (status === 'paused' ? performance.now() - clock.current.pausedAt : 0), status: tracksRef.current.every(t => t.completed) ? 'complete' : tracksRef.current.some(t => t.failure) ? 'failed' : 'interrupted', results: tracksRef.current.map(t => E.summarize(t, script.text)), evaluation: { ...evaluation, timestamp: evaluation.note ? new Date().toISOString() : null } });
  const saveRun = async () => {
    if(recorder.hasCurrent&&!await recorder.checkpoint())return;
    const savedCurrent=archiveRef.current.runs.find(r=>r.id===runMeta.current.id);
    const existing=loadedRun || (savedCurrent&&JSON.stringify(savedCurrent.tracks)===JSON.stringify(tracksRef.current)?savedCurrent:undefined);
    if(existing) {
      try {
        const base=await R.runMessage(existing,existing.status==='interrupted'?'snapshot':'final');
        const previous=R.latestAnnotation(trustedItems,existing.id);
        const annotation=await R.message({schema:1,kind:'annotation',id:`annotation/${crypto.randomUUID()}`,runId:existing.id,baseId:base.id,baseHash:base.hash,previousId:previous?.id??null,timestamp:new Date().toISOString(),evaluator:evaluation.evaluator,criteria:evaluation.criteria,note:evaluation.note,excluded,exclusionReason});
        await repository.queue([base,annotation]);await refreshResearch();if(connectionRef.current.token)void sync();
        setNotice('평가 메모·제외 이력을 브라우저에 추가했습니다. 원시 실행은 보존됩니다.');
      }catch(e){setNotice(`메모 저장 실패: ${e}`);}return;
    }
    const record = {...snapshot(),researchCapture:capture.current??R.browserCapture()};
    const current = archiveRef.current;
    if (await persist({ ...current, runs: [record, ...current.runs.filter(r => r.id !== record.id)] })) {
      if (executionKind.current === 'human_manual' && getTelemetryStatus().optIn) {
        void submitJapaneseTelemetry();
      }
      setNotice('브라우저 저장 완료 · 연구 DB 상태는 연결/전송 표시를 확인하세요.');
    }
  };
  const submitJapaneseTelemetry = async () => {
    if (!getTelemetryStatus().optIn || executionKind.current !== 'human_manual') {
      return { submitted: 0, sent: 0 };
    }
    let submitted = 0;
    let sent = 0;
    for (const t of tracksRef.current) {
      const kt = humanTypingTimingRef.current[t.keyboard];
      const humanMs = Math.round(kt.activeMs);
      if (kt.taps < 2 || humanMs < 1) continue;
      const summary = E.summarize(t, script.text);
      if (summary.actions < 2 || summary.chars < 1) continue;
      const sig = `${runMeta.current.id}:${t.keyboard}:${summary.actions}:${summary.chars}`;
      if (submittedTelemetryKeysRef.current.has(sig)) continue;
      submittedTelemetryKeysRef.current.add(sig);
      const ergo = computeJapaneseTrackErgonomics(t, summary.chars);
      const backspaces = t.logs.filter((l) => l.action.kind === 'backspace').length;
      const cands = t.logs.filter((l) => l.action.kind === 'candidate').length;
      const r = await submitTelemetrySession({
        language: 'ja',
        scriptId: sanitizeScriptId(script.id),
        inputMethod: t.keyboard === 'cheonjiin' ? 'cheonjiin' : 'flick_12key',
        conditionMode: mode,
        keystrokes: summary.actions,
        outputChars: summary.chars,
        activeDurationMs: humanMs,
        backspaceCount: backspaces,
        candidateSelectCount: cands,
        toneCycleCount: 0,
        distanceMmTenths: Math.round(ergo.totalDistanceMm * 10),
        exactMatch: summary.exactMatch,
      });
      if (r.queued) {
        submitted += 1;
        if (r.sent) sent += 1;
      } else {
        submittedTelemetryKeysRef.current.delete(sig);
      }
    }
    return { submitted, sent };
  };
  useEffect(() => {
    if (status === 'done' && !loadedRun && autoSaved.current !== runMeta.current.id) { autoSaved.current = runMeta.current.id; void recorder.finish('automatic-finish'); }
  }, [status]);
  useEffect(() => {
    if (status !== 'running') return;
    const timer = window.setInterval(() => {
      if(transitionRef.current||recorder.state.error)return;
      const previous=tracksRef.current;
      const elapsed = clock.current.accumulated + performance.now() - clock.current.start;
      const next = tracksRef.current.map(t => E.advance(t, elapsed * playbackRate, elapsed, mode, model));
      updateTracks(next); setWallMs(elapsed);
      if(next.some((t,i)=>t.logs.length!==previous[i].logs.length||t.completed!==previous[i].completed||JSON.stringify(t.failure)!==JSON.stringify(previous[i].failure)))recorder.record({...snapshot(elapsed),researchCapture:capture.current??R.browserCapture()},'automated',{kind:'automated-progress'});
      if (next.every(t => t.completed || t.failure)) { clock.current.accumulated = elapsed; setStatus('done'); }
    }, 40);
    return () => window.clearInterval(timer);
  }, [status, mode, model, playbackRate]);
  const toggle = async () => {
    if (status === 'running') {
      const now = performance.now(); clock.current.accumulated += now - clock.current.start; clock.current.pausedAt = now;
      const elapsed = clock.current.accumulated;
      updateTracks(tracksRef.current.map(t => E.advance(t, elapsed * playbackRate, elapsed, mode, model)));
      setWallMs(elapsed);recorder.record({...snapshot(elapsed),researchCapture:capture.current??R.browserCapture()},'automated',{kind:'pause'});void recorder.checkpoint(); setStatus('paused'); return;
    }
    if (status === 'paused') {clock.current.paused += performance.now() - clock.current.pausedAt;recorder.boundary('playback-resume');}
    else { if(!await reset())return; executionKind.current='automated'; runMeta.current.timestamp = new Date().toISOString();recorder.record({...snapshot(0),researchCapture:capture.current??R.browserCapture()},'automated',{kind:'automated-start'}); }
    clock.current.start = performance.now(); setStatus('running');
  };
  const manual = (keyboard: E.Keyboard, action: E.Action) => {
    if(status!=='idle'||loadedRun||!storageReady||storageError||!recorder.state.ready||recorder.state.error||transitionRef.current)return;
    const nowPerf = performance.now();
    const kt = humanTypingTimingRef.current[keyboard];
    if (kt.lastAt > 0) {
      const gap = nowPerf - kt.lastAt;
      if (gap > 0 && gap <= 5000) kt.activeMs += gap;
    }
    kt.lastAt = nowPerf;
    kt.taps += 1;
    executionKind.current=manualActor;capture.current??=R.browserCapture();
    const previous=tracksRef.current.find(t=>t.keyboard===keyboard)!;
    let outcome:'accepted'|'rejected'|'ignored'='ignored',error:string|undefined;
    try {const next=tracksRef.current.map(t=>t.keyboard===keyboard?E.executePhysical(t,E.physicalFromAction(action),mode,model):t);updateTracks(next);outcome=next.find(t=>t.keyboard===keyboard)!.logs.length>previous.logs.length?'accepted':'ignored';}
    catch(caught){outcome='rejected';error=String(caught);setNotice(error);}
    recorder.record({...snapshot(),researchCapture:capture.current},manualActor,{kind:'input',keyboard,action,outcome,...(error?{error}:{})});
  };
  const registerScript = async () => {
    if (!draft || !title.trim()) { setNotice('대본 제목과 원문을 입력해 주세요.'); return; }
    const next:S.Script = {...S.makeScript(title.trim(), draft, genre, source, role),...(phoneticReading.trim()?{reading:phoneticReading.replace(/\r\n?/g,'\n')}:{}) ,ruleSetId:'ja-min-pilot-4',studyPhase:'development',usageRights:'unknown',developmentCorpus:{id:'phonetic-user-development',version:'1'}};
    const current = archiveRef.current;
    const saved = await persist({ ...current, scripts: [...current.scripts, next] });
    selectScript(next); setDraft(''); setTitle('');setPhoneticReading('');
    if (saved) {
      const issues = (['cheonjiin','japanese'] as const).map(k => ({k,failure:E.planText(next.text,k,mode,next.ruleSetId,next.reading).failure})).filter(item => item.failure);
      setNotice(issues.length ? `대본 등록 완료 · 사전 지원 점검: ${issues.map(({k,failure}) => `${k} ${failure!.line+1}줄 ${failure!.text}: ${failure!.reason}`).join(' / ')}` : '대본 등록 완료. 양쪽 입력 경로 지원 확인. 평가 대본은 추천 사전에 자동 등록되지 않습니다.');
    }
  };
  const loadRun = async(r: S.Run) => {
    if(!await preserveBeforeTransition('open-record'))return;
    setStatus('idle'); setLoadedRun(r); setScript(r.script); setMode(r.mode); setModel(r.model); setPlaybackRate(r.playbackRate); setWallMs(r.activeWallMs); setEvaluation(r.evaluation); updateTracks(r.tracks);
    setNotice('저장 기록을 열었습니다. 새 실험은 초기화 후 시작하세요.');
    const annotation=R.latestAnnotation(trustedItems,r.id);
    if(annotation){setEvaluation({evaluator:annotation.evaluator,criteria:annotation.criteria,note:annotation.note,timestamp:annotation.timestamp});setExcluded(annotation.excluded);setExclusionReason(annotation.exclusionReason);}
    else {setExcluded(false);setExclusionReason('');}
  };
  const resumeDraft=async(draft:JournalDraft)=>{
    if(!await preserveBeforeTransition('resume-other-run'))return;
    try {
      const r=recorder.resume(draft);runMeta.current={id:r.id,timestamp:r.timestamp};capture.current=r.researchCapture??R.browserCapture();executionKind.current=draft.actor;
      setLoadedRun(null);setScript(r.script);setMode(r.mode);setModel(r.model);setPlaybackRate(r.playbackRate);setEvaluation(r.evaluation);setExcluded(false);setExclusionReason('');updateTracks(r.tracks);setWallMs(r.activeWallMs);
      clock.current={start:0,accumulated:r.activeWallMs,paused:r.pausedWallMs,pausedAt:performance.now()};
      setStatus(draft.actor==='automated'?'paused':'idle');if(draft.actor!=='automated')setManualActor(draft.actor);
      setNotice('마지막 조합과 입력 일지를 복구했습니다. 재시작 전후 시각은 서로 다른 세션으로 기록합니다.');
    }catch(error){setNotice('복구 실패: '+String(error));}
  };
  const exportJournal=async(recovery=false)=>{
    try{const pack=recovery?await recorder.exportRecoveryPack():await recorder.exportPack();S.downloadRaw(JSON.stringify(pack),`key-communicator-input-journal-${recovery?'recovery-':''}${new Date().toISOString().replace(/[:.]/g,'-')}.json`);}
    catch(error){setNotice('입력 일지 내보내기 실패: '+String(error));}
  };
  const importJournal=async(input:HTMLInputElement)=>{
    const file=input.files?.[0];input.value='';if(!file)return;
    try{const pack=JSON.parse(await file.text());if(!await reset())return;transitionRef.current=true;setTransitioning(true);await recorder.importPack(pack);setNotice('입력 일지를 가져왔습니다. 중단 기록에서 복구할 수 있습니다.');}
    catch(error){setNotice('입력 일지 가져오기 거부: '+String(error));}
    finally{transitionRef.current=false;setTransitioning(false);}
  };
  const inputDisabled=status!=='idle'||!!loadedRun||!storageReady||!!storageError||!recording.ready||!!recording.error||transitioning;
  const busy = status === 'running' || status === 'paused' || saving || !storageReady || !recording.ready || transitioning;
  const locked = busy || !!loadedRun || recorder.hasCurrent || tracks.some(t => t.logs.length > 0);
  const lines = script.text.split('\n');
  const visibleTracks = loadedRun?.tracks || tracks;
  const filteredRuns = archive.runs.filter(r => {const note=latestNotes.get(r.id)??r.evaluation;return `${r.script.title} ${note.note} ${note.evaluator}`.includes(recordSearch) && (recordMode === 'all' || r.mode === recordMode) && (recordGenre === 'all' || r.script.genre === recordGenre) && (!recordDate || new Date(r.timestamp).toLocaleDateString('sv-SE',{timeZone:'Asia/Seoul'}) === recordDate);});
  const lastPage = Math.max(0,Math.ceil(filteredRuns.length/20)-1);
  const shownPage = Math.min(recordPage,lastPage);
  const exportResearch=async()=>{
    if(!await recorder.checkpoint())return;
    try{const state=await repository.research(),pack=makePack(archiveRef.current,state.items.map(({id,hash,payload})=>({id,hash,payload})));await validatePack(pack);S.downloadRaw(JSON.stringify(pack),`key-communicator-research-${new Date().toISOString().slice(0,10)}.json`);}
    catch(e){setNotice(`연구 JSON 내보내기 실패: ${e}`);}
  };
  const importRaw=async(raw:string)=>{
    if(transitionRef.current)return;transitionRef.current=true;setTransitioning(true);
    if(!await recorder.checkpoint()){transitionRef.current=false;setTransitioning(false);return;}
    setSaving(true);
    try{
      const data=await repository.importRaw(raw,archiveRef.current);
      archiveRef.current=data;setArchive(data);
      [...data.runs,...data.scripts].forEach(item=>persistedObjects.current.set(item.id,item));setUnsaved([]);
      await refreshResearch();if(connectionRef.current.token)void sync();
      setNotice('묶음 내용·참조·원시 로그 검증 후 기록을 가져왔습니다. 연구 DB는 표시본 영수증을 확인한 뒤 완료됩니다.');setRestoreText('');
    }catch(e){
      setNotice(`가져오기 거부: ${e}. 기존 기록·대기열은 유지했습니다. 원본 보호에서 거부 원문과 사유를 확인하세요.`);await refreshResearch();
    }finally{setSaving(false);transitionRef.current=false;setTransitioning(false);}
  };
  const importFile=async(input:HTMLInputElement)=>{
    try{const file=input.files?.[0];if(file)await importRaw(await file.text());}finally{input.value='';}
  };
  const content = <>
    {notice && <div role="status" className="max-w-7xl mx-auto mb-4 p-3 bg-slate-800 rounded-lg text-sm flex justify-between gap-2"><span>{notice}</span><button onClick={() => setNotice('')} aria-label="알림 닫기">×</button></div>}
    <div className="max-w-7xl mx-auto grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_310px] gap-5">
      <main className="min-w-0">
        <div className="grid md:grid-cols-2 gap-5">
          {visibleTracks.map(t => {
            const keyboard = t.keyboard, summary = E.summarize(t, script.text), last = t.logs.at(-1)?.action;
            const current = t.state.output + (keyboard === 'cheonjiin' ? E.hangulPreview(t.state,t.state.c.committedText) : t.state.j.committedText);
            const composing = keyboard === 'cheonjiin' ? E.hangulPreview(t.state,getComposingChar(t.state.c)) : t.state.j.composingText;
            const metrics = { ...createInitialMetrics(Array.from(script.text).length), charCount: summary.chars, totalKeystrokes: summary.actions, elapsedSeconds: summary.modelMs / 1000, cpm: summary.cpm ?? 0, kspc: summary.kspc ?? 0, isCompleted: t.completed };
            return <section key={keyboard} className="min-w-0">
              <h2 className="text-center font-semibold mb-2">{keyboard === 'cheonjiin' ? '천지인 · 일본어 발음 입력' : '일본어 · 12키 플릭'}</h2>
              <div className={inputDisabled ? 'pointer-events-none' : ''} inert={inputDisabled}>
                <PhoneSimulator type={keyboard} viewMode={jaViewMode} title="" subtitle="" flag="" targetText={script.text} currentText={current} composingText={composing} metrics={metrics} onReset={() => reset()}
                  onCommit={() => manual(keyboard,{kind:'commit',key:'commit'})} onFinish={() => manual(keyboard,{kind:'lineEnd',key:''})}
                  replayAction={status !== 'idle' ? last : undefined} candidates={status === 'running' && t.logs.at(-1)?.action.kind === 'candidate' ? t.logs.at(-1)!.candidates : E.candidates(t.state, keyboard, mode)} onSelectCandidate={key => manual(keyboard, { kind: 'candidate', key })}
                  onCheonjiinConsonant={key => manual(keyboard, { kind: 'consonant', key })} onCheonjiinVowel={key => manual(keyboard, { kind: 'vowel', key })} onCheonjiinBackspace={() => manual(keyboard, { kind: 'backspace', key: 'backspace' })} onCheonjiinSpace={() => manual(keyboard, { kind: 'space', key: 'space' })} onCheonjiinEnter={() => manual(keyboard, { kind: 'lineEnd', key: '\n' })}
                  onJapaneseFlick={(key, direction) => manual(keyboard, { kind: 'flick', key, direction })} onJapaneseModifier={() => manual(keyboard, { kind: 'modifier', key: 'modifier' })} onJapaneseBackspace={() => manual(keyboard, { kind: 'backspace', key: 'backspace' })} onJapaneseSpace={() => manual(keyboard, { kind: 'space', key: 'space' })} onJapaneseEnter={() => manual(keyboard, { kind: 'lineEnd', key: '\n' })} onSymbolPress={key => manual(keyboard, { kind: 'symbol', key })}/>
              </div>
              <div className="mt-2 text-center text-xs text-slate-400 min-h-4">{last ? `${last.kind} · ${last.kind === 'commit' ? '같은 줄 확정' : last.kind === 'lineEnd' ? last.key === '\n' ? '줄바꿈 (LF)' : '입력 완료 (LF 없음)' : last.key} ${last.direction || ''}` : '직접 자판을 눌러 입력할 수 있습니다.'}</div>
              <div aria-label={`${keyboard} 기호 자판`} className="flex flex-wrap justify-center gap-1 mt-2">{E.SYMBOLS.map(key => <button disabled={inputDisabled} key={key} onClick={() => manual(keyboard, { kind: 'symbol', key })} className={`border rounded px-2 py-1 text-xs ${busy && last?.kind === 'symbol' && last.key === key ? 'bg-emerald-600' : 'border-slate-700 bg-slate-900'}`}>{key}</button>)}</div>
            </section>;
          })}
        </div>
        <section className="mt-5 bg-slate-900 border border-slate-800 rounded-xl p-4">
          <div className="flex flex-wrap gap-3 items-center">
            <label className="text-sm">장르 <select aria-label="장르 선택" disabled={busy} value={genreFilter} onChange={e => setGenreFilter(e.target.value)} className={field}><option value="all">전체</option>{Object.entries(genres).map(([key, name]) => <option key={key} value={key}>{name}</option>)}</select></label>
            <select aria-label="대본 선택" className={`${field} max-w-full`} disabled={busy} value={script.id} onChange={e => { const selected = [...presets, ...archive.scripts].find(s => s.id === e.target.value); if (selected) selectScript(selected); }}>
              {![...presets, ...archive.scripts].some(s => s.id === script.id) && <option value={script.id}>{script.title}</option>}
              {[...presets, ...archive.scripts].filter(s => genreFilter === 'all' || s.genre === genreFilter || s.id === script.id).map(s => <option key={s.id} value={s.id}>{s.title}</option>)}
            </select>
            <button disabled={!!loadedRun || !storageReady || !recording.ready || !!recording.error || !!storageError || saving || transitioning} onClick={toggle} className="bg-emerald-700 rounded px-4 py-2 disabled:opacity-40">{status === 'running' ? '일시정지' : status === 'paused' ? '재개' : '자동입력 시작'}</button>
            <button disabled={transitioning||!recording.ready} onClick={() => reset()} className={button}>초기화</button>
            <div className="flex gap-1 ml-auto text-xs"><button type="button" onClick={() => setJaViewMode('chat')} className={`px-2 py-1 rounded border ${jaViewMode === 'chat' ? 'bg-emerald-700 border-emerald-500' : 'border-slate-700 bg-slate-800'}`}>채팅</button><button type="button" onClick={() => setJaViewMode('document')} className={`px-2 py-1 rounded border ${jaViewMode === 'document' ? 'bg-amber-700 border-amber-500' : 'border-slate-700 bg-slate-800'}`}>문서</button></div>
          </div>
          <div className="mt-3 space-y-2 text-sm">{visibleTracks.map(t => <div key={t.keyboard} className="flex gap-3"><span className="shrink-0 text-slate-400">{t.keyboard === 'cheonjiin' ? '천지인' : '일본어'} {Math.min(t.state.line + 1, lines.length)} / {lines.length}줄</span><span className="break-all">{t.completed ? '전체 입력 완료' : lines[Math.min(t.state.line, lines.length - 1)] || '(빈 줄)'}</span></div>)}</div>
        </section>
        <details className="mt-4 bg-slate-900 border border-slate-800 rounded-xl p-4"><summary className="cursor-pointer">대본 등록 · 붙여넣기 / UTF-8 파일</summary>
          <div className="mt-3 grid gap-3"><input aria-label="대본 제목" placeholder="대본 제목" value={title} onChange={e => setTitle(e.target.value)} className={field}/><input aria-label="출처" placeholder="출처 또는 직접 작성 여부" value={source} onChange={e => setSource(e.target.value)} className={field}/>
            <div className="flex flex-wrap gap-3"><select aria-label="등록 대본 장르" className={field} value={genre} onChange={e => setGenre(e.target.value)}>{Object.entries(genres).map(([key, name]) => <option key={key} value={key}>{name}</option>)}</select><select aria-label="자료 용도" className={field} value={role} onChange={e => setRole(e.target.value as S.Script['role'])}><option value="evaluation">평가용</option><option value="dictionary">사전 구축용 (태그만 저장)</option></select></div>
            <input aria-label="UTF-8 대본 파일" type="file" accept=".txt,text/plain" onChange={async e => { const input = e.currentTarget; try { const file = input.files?.[0]; if (file) { setDraft(new TextDecoder('utf-8', { fatal: true }).decode(await file.arrayBuffer())); setTitle(file.name.replace(/\.txt$/i,'')); setSource(`사용자 파일: ${file.name}`); } } catch (error) { setNotice(`UTF-8 파일 읽기 실패: ${error}`); } input.value = ''; }}/>
            <textarea aria-label="일본어 대본 원문" placeholder="일본어 원문을 줄 단위로 입력하세요." value={draft} onChange={e => setDraft(e.target.value)} className={`${field} min-h-32`}/><textarea aria-label="발음 가나 읽기" placeholder="자동 계획용 발음 가나 읽기 (선택). 조사 /wa/는 わ로 입력. 직접 입력에는 필요 없음." value={phoneticReading} onChange={e=>setPhoneticReading(e.target.value)} className={field}/><button disabled={busy} onClick={registerScript} className="bg-emerald-700 rounded p-2">등록</button>
          </div>
        </details>
      </main>
      <aside className="min-w-0 break-words bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-4 self-start" aria-label="실험 대시보드">
        <h2 className="font-bold">실험 대시보드</h2>
        <section aria-label="입력 자동 저장" className="border border-slate-700 rounded p-3 text-xs space-y-2">
          <p role="status">{!recording.ready?'저장소 준비 중':recording.error?'자동 저장 실패':recording.pending?'입력 일지 저장 중…':recording.lastSavedAt?'입력 일지 자동 보존 완료':'자동 저장 준비됨'} · 브라우저 전용</p>
          {recording.checkpointPending&&<p>실행 기록 반영 중…</p>}
          {(recording.error||recording.checkpointError)&&<div role="alert" className="text-amber-300"><p>{recording.error||recording.checkpointError}</p><button className={button} onClick={async()=>{if(await recorder.retry())setNotice('자동 저장 재시도 완료. 보류된 입력도 보존했습니다.');}}>자동 저장 재시도</button><button className={button} onClick={()=>void exportJournal(true)}>입력 일지 복구 JSON</button></div>}
          <label className="block">입력 구분<select aria-label="직접 입력 구분" disabled={locked} className={`${field} w-full mt-1`} value={manualActor} onChange={e=>setManualActor(e.target.value as 'human_manual'|'test_driver')}><option value="human_manual">사람 직접 입력</option><option value="test_driver">에이전트 검증</option></select></label>
          <div className="flex flex-wrap gap-1"><button className={button} onClick={()=>void exportJournal()}>입력 일지 JSON</button><label className={button}>일지 가져오기<input aria-label="입력 일지 가져오기" type="file" accept=".json,application/json" className="hidden" disabled={busy} onChange={e=>void importJournal(e.currentTarget)}/></label></div>
          {recording.drafts.some(d=>d.state==='active'&&d.id!==runMeta.current.id)&&<details open><summary>중단된 입력 복구</summary>{recording.drafts.filter(d=>d.state==='active'&&d.id!==runMeta.current.id).sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt)).map(d=><button key={d.id} disabled={busy} className={`${button} block w-full text-left mt-1`} onClick={()=>void resumeDraft(d)}>{(d.run as S.StoredRun).script.title} · {d.actor==='human_manual'?'직접 입력':d.actor==='test_driver'?'에이전트 검증':'자동 실행'} · {new Date(d.updatedAt).toLocaleString('ko-KR')}</button>)}</details>}
        </section><div className="text-sm"><p>{script.title}</p><p className="text-slate-400">{loadedRun ? `저장 기록 · ${loadedRun.status}` : stateNames[status]} · {modeNames[mode]}</p></div>
        {script.ruleSetId && <p className="text-xs text-amber-300">{script.ruleSetId==='ja-min-pilot-4'?'발음·조사 표기 탐색 · B0 exact_text':script.ruleSetId==='ja-min-pilot-3'?'받침 표기 탐색':script.conditionCandidateId ? 'M2-2 탐색' : 'M1 탐색'} · {script.ruleSetId} · pilot<br/>development / validation · {loadedRun?.studyContext?.executionKind ?? executionKind.current}<br/>개발 시험 · 모델 시간과 일지 시각은 별도</p>}
        {script.conditionCandidateId && <p aria-label="동결 검토 후보" className="text-xs text-amber-300 break-all">동결 검토 후보 · {script.conditionCandidateId}<br/>B0 / exact_text · pilot · 동결 미승인<br/>SHA-256 {(loadedRun?.studyContext?.conditionCandidate??conditionSnapshot(script.conditionCandidateId)).sha256}</p>}
        <details className="text-xs"><summary>입력 계획·비교 조건</summary>{Object.entries(E.experimentContext(script.text)).filter(([key]) => key !== 'dictionaryMatches').map(([key,value]) => <p key={key} className="mt-2">{String(value)}</p>)}<p className="mt-2">내장 사전과 겹치는 표현: {E.experimentContext(script.text).dictionaryMatches.join('、') || '없음'} · 일반화 성능 검증 아님</p></details>
        <label className="block text-sm">실험 모드<select aria-label="실험 모드" disabled={locked || !!script.conditionCandidateId||script.ruleSetId==='ja-min-pilot-4'} className={`${field} block w-full mt-1`} value={mode} onChange={async e => { const value = e.target.value as E.Mode; if(await reset(script,value))setMode(value); }}>{Object.entries(modeNames).map(([value, name]) => <option key={value} value={value}>{name}</option>)}</select></label>
        <details><summary className="text-sm cursor-pointer">시간 모델 · 가정값 조정</summary><p className="text-xs text-amber-300 mt-2">{model.assumption}</p>{(['tapMs','flickExtraMs','candidateSearchMs','candidateRankMs','commitMs'] as const).map(key => <label key={key} className="flex justify-between items-center text-xs mt-2">{({ tapMs: '탭', flickExtraMs: '플릭 추가', candidateSearchMs: '후보 탐색', candidateRankMs: '후보 순위당', commitMs: '확정·줄바꿈' })[key]} (ms)<input aria-label={key} disabled={locked || !!script.conditionCandidateId} type="number" min={key === 'tapMs' ? 1 : 0} value={model[key]} onChange={e => { const value = Number(e.target.value); if (Number.isFinite(value) && value >= (key === 'tapMs' ? 1 : 0)) setModel({ ...model, [key]: value }); }} className="w-20 bg-slate-800 p-1 rounded"/></label>)}</details>
        <label className="block text-sm">화면 재생 배속<select aria-label="화면 재생 배속" disabled={locked} className="ml-2 bg-slate-800 rounded p-1" value={playbackRate} onChange={e => setPlaybackRate(Number(e.target.value))}>{[0.5,1,2,5,10].map(n => <option key={n} value={n}>{n}×</option>)}</select></label>
        <p className="text-xs text-slate-400">모델 시간은 배속·일시정지와 무관합니다. 실제 재생 활성 시간 {(wallMs / 1000).toFixed(2)}초</p>
        {visibleTracks.map(t => { const result = E.summarize(t, script.text); const ergo = computeJapaneseTrackErgonomics(t, result.chars); return <section key={t.keyboard} className="border-t border-slate-700 pt-3 text-sm"><h3 className="font-semibold">{t.keyboard === 'cheonjiin' ? '천지인' : '일본어'} · {t.failure ? '미지원 / 실패' : t.completed ? '완료' : '진행 중'}</h3><dl className="grid grid-cols-2 gap-1 mt-2 text-xs"><dt>키 조작</dt><dd>{result.actions}</dd><dt>후보 선택 / 수정</dt><dd>{result.counts.candidate || 0} / {result.counts.backspace || 0}</dd><dt>모델 입력 시간</dt><dd>{(result.modelMs / 1000).toFixed(2)}초</dd><dt>{t.failure ? '실패까지 경과 시간' : '실제 완주 시간'}</dt><dd>{t.actualCompletionMs === null ? '미산출' : `${(t.actualCompletionMs / 1000).toFixed(2)}초`}</dd><dt>KSPC / 모델 CPM</dt><dd>{result.kspc?.toFixed(2) ?? '미산출'} / {result.cpm?.toFixed(1) ?? '미산출'}</dd><dt>물리 이동거리 / Fitts</dt><dd>{t.logs.length ? `${ergo.totalDistanceMm.toFixed(1)}mm / ${(ergo.fittsTimeMs / 1000).toFixed(2)}s` : '0.0mm'}</dd><dt>원문 일치</dt><dd>{t.completed || t.failure || loadedRun ? result.exactMatch ? '일치' : '불일치' : '완료 후 판정'}</dd></dl>
          {(t.failure || t.plan.failure) && <p className="mt-2 text-xs text-amber-300">{(t.failure || t.plan.failure)!.line + 1}줄 · {(t.failure || t.plan.failure)!.text}: {(t.failure || t.plan.failure)!.reason}</p>}
          <details className="mt-2 text-xs"><summary>생성 결과 · {result.chars} 코드 포인트</summary><pre className="whitespace-pre-wrap break-all max-h-36 overflow-auto mt-2">{result.generated || '(입력 없음)'}</pre></details>
        </section>; })}
        <details><summary className="text-sm cursor-pointer">평가 메모</summary><div className="grid gap-2 mt-2"><input aria-label="평가자" placeholder="평가자" className={field} value={evaluation.evaluator} onChange={e => setEvaluation({ ...evaluation, evaluator: e.target.value })}/><input aria-label="평가 기준" placeholder="평가 기준" className={field} value={evaluation.criteria} onChange={e => setEvaluation({ ...evaluation, criteria: e.target.value })}/><textarea aria-label="평가 메모" placeholder="직접 평가한 내용" className={field} value={evaluation.note} onChange={e => setEvaluation({ ...evaluation, note: e.target.value })}/><label className="text-xs"><input type="checkbox" checked={excluded} onChange={e=>setExcluded(e.target.checked)}/> 분석 제외 (이력으로 보존)</label><input aria-label="제외 사유" placeholder="제외 사유" className={field} value={exclusionReason} onChange={e=>setExclusionReason(e.target.value)}/><p className="text-xs text-slate-400">저장된 실행의 수정은 별도 이력입니다. 연구 JSON에 과거 이력을 포함합니다.</p></div></details>
        <button onClick={saveRun} disabled={status === 'running' || saving || !storageReady} className={`${button} w-full bg-slate-700`}>{saving ? '영구 저장 중…' : loadedRun ? '평가 메모 저장' : '현재 기록 저장'}</button>
        <button type="button" onClick={async()=>{if(!getTelemetryStatus().optIn){setNotice('먼저 상단 [📊 연구통계 OFF → ON] 버튼을 눌러 통계 전송에 동의해 주세요.');return;}const r=await submitJapaneseTelemetry();setNotice(r.sent>0?`논문 연구용 순수 숫자 통계 ${r.sent}건을 전송 완료했습니다 (대화 내용 0%).`:r.submitted>0?`오프라인 큐에 통계 ${r.submitted}건을 대기 저장했습니다 (대화 내용 0%).`:'먼저 직접 자판으로 2타 이상(1글자 이상) 입력한 뒤 전송해 주세요(자동 재생 제외).');}} disabled={status === 'running'} className={`${button} w-full bg-emerald-800 border-emerald-600`}>📊 논문 통계 제출 (대화 0%)</button>
        <div className="flex flex-wrap gap-2 text-xs"><button onClick={async() => { if(await recorder.checkpoint())S.downloadArchive(archiveRef.current); }} className={button}>JSON 내보내기</button><button className={button} onClick={exportResearch}>연구 JSON · 이력 포함</button><label className={`${button} cursor-pointer`}>가져오기<input aria-label="JSON 기록 가져오기" type="file" accept=".json,application/json" className="hidden" disabled={busy} onChange={e=>void importFile(e.currentTarget)}/></label></div>
        <details><summary className="text-xs cursor-pointer">JSON 텍스트로 복원</summary><p className="text-xs text-slate-400 mt-2">파일을 선택할 수 없는 환경에서는 JSON 내용을 붙여넣으세요. 같은 재생 검증을 적용합니다.</p><textarea aria-label="복원할 JSON 텍스트" className={`${field} w-full mt-2`} rows={3} value={restoreText} onChange={e=>setRestoreText(e.target.value)}/><button className={button} disabled={busy||!restoreText.trim()} onClick={()=>void importRaw(restoreText)}>JSON 텍스트 가져오기</button></details>
        <section aria-label="연구 DB 저장 상태" className="border border-slate-700 rounded p-3 text-xs space-y-2">
          <p>브라우저: {storageError?'읽기 실패 · 저장 차단':saving?'저장 중':unsaved.length?'미저장 있음':storageReady?'브라우저 저장 완료':'읽는 중'} · IndexedDB / {typeof location==='undefined'?'unknown':location.origin}</p>
          <p>연구 DB: {connectionStatus.connected?'연결됨':'미연결'} · 대기 {research.items.filter(m=>m.state!=='saved'||(connectionStatus.databaseId&&m.receipt?.databaseId!==connectionStatus.databaseId)).length}건</p>
          <p className="break-all">저장 위치: {connectionStatus.location||'연결 후 확인'}</p>
          {[...relations.issues].map(([id,reason])=><div key={id} role="alert" className="text-amber-300 break-all"><p>전송 차단 · {reason}</p><p>누락이면 정확한 선행 원본을 가져온 뒤 재시도하세요. 해시·다른 실행·순환 오류는 원본을 보관하고 새 ID의 올바른 메모 이력으로 별도 기록하세요. 해당 메시지와 종속 이력만 차단하며 독립 실행은 계속 전송합니다.</p></div>)}
          {connectionStatus.error&&<p role="alert" className="text-amber-300 break-all">최근 오류: {connectionStatus.error}</p>}
          <details><summary>로컬 API 연결 설정</summary><label className="block mt-2">API 주소<input aria-label="연구 API 주소" className={`${field} w-full`} value={connection.url} onChange={e=>setConnection({...connection,url:e.target.value})}/></label><label className="block mt-2">연결 키<input aria-label="연구 API 연결 키" type="password" autoComplete="off" className={`${field} w-full`} value={connection.token} onChange={e=>setConnection({...connection,token:e.target.value})}/></label><p className="mt-2">로컬 서버가 만든 connection.key 내용을 입력하세요. 이 origin의 브라우저에만 연결 설정을 보관합니다.</p></details>
          <button disabled={!storageReady||syncing} className={button} onClick={()=>void sync()}>{syncing?'전송 중…':'연결 / 전송 재시도'}</button>
          <button disabled={!storageReady||saving} className={`${button} ml-1`} onClick={()=>void persist(archiveRef.current)}>기존 기록 대기열에 추가</button>
          {research.quarantine.map(q=><div key={q.id} className="text-amber-300">원본 보호: {q.reason}<button className={button} onClick={()=>S.downloadRaw(q.raw,`research-preserved-${q.id}.json`)}>원본 다운로드</button></div>)}
        </section>
        <section className="border-t border-slate-700 pt-3"><h3 className="text-sm font-semibold">영구 저장 기록 · {archive.runs.filter(r => !unsaved.includes(r.id)).length}회</h3>
          <input aria-label="기록 검색" placeholder="제목·평가 메모 검색" className={`${field} w-full mt-2`} value={recordSearch} onChange={e => {setRecordSearch(e.target.value);setRecordPage(0);}}/>
          <div className="flex flex-wrap gap-2 mt-2"><select aria-label="기록 모드 필터" className={field} value={recordMode} onChange={e => {setRecordMode(e.target.value);setRecordPage(0);}}><option value="all">모든 모드</option>{Object.entries(modeNames).map(([v,n]) => <option key={v} value={v}>{n}</option>)}</select><select aria-label="기록 장르 필터" className={field} value={recordGenre} onChange={e => {setRecordGenre(e.target.value);setRecordPage(0);}}><option value="all">모든 장르</option>{Object.entries(genres).map(([v,n]) => <option key={v} value={v}>{n}</option>)}</select><input aria-label="기록 날짜 필터" type="date" className={field} value={recordDate} onChange={e => {setRecordDate(e.target.value);setRecordPage(0);}}/></div>
          <div className="space-y-2 mt-2 max-h-56 overflow-auto">{filteredRuns.slice(shownPage*20,(shownPage+1)*20).map(r => <button disabled={busy} key={r.id} onClick={() => loadRun(r)} className="w-full text-left bg-slate-800 rounded p-2 text-xs"><span className="block">{r.script.title} · {r.status}{unsaved.includes(r.id) ? ' · 미저장 (메모리)' : ' · 브라우저 저장 완료'}</span><span className="block text-slate-400">{savedLabels.get(r.id)}</span><span className="text-slate-400">{new Date(r.timestamp).toLocaleString('ko-KR', { timeZone: 'Asia/Seoul' })} · {modeNames[r.mode]}</span>{r.evaluation.note && <span className="block truncate">{r.evaluation.note}</span>}</button>)}{!filteredRuns.length && <p className="text-xs text-slate-500">표시할 실행이 없습니다.</p>}</div>
          <div className="flex gap-2 items-center text-xs mt-2"><button className={button} disabled={shownPage === 0} onClick={() => setRecordPage(shownPage-1)}>이전 기록</button><span>{filteredRuns.length}개 · {shownPage+1}/{lastPage+1}쪽</span><button className={button} disabled={shownPage === lastPage} onClick={() => setRecordPage(shownPage+1)}>다음 기록</button></div>
        </section>
        {unsaved.length > 0 && <div role="alert" className="text-xs text-amber-300">미저장 자료 {unsaved.length}개 · 새로고침하면 사라질 수 있습니다.<button className={`${button} block mt-2`} onClick={() => S.downloadArchive(archiveRef.current)}>미저장 기록 JSON 복구</button><button disabled={saving} className={`${button} block mt-2`} onClick={() => persist(archiveRef.current)}>영구 저장 재시도</button></div>}
        {(recovery.length > 0 || backups.length > 0) && <details><summary className="text-sm cursor-pointer">원본 보호 · 읽기 전용 {recovery.length}개</summary><p className="text-xs text-slate-400 mt-2">현재 엔진으로 검증하지 못한 기록입니다. 원본은 수정하지 않고 보존합니다.</p>{recovery.map((item,index) => <div key={`${item.id}-${index}`} className="mt-2 text-xs border-t border-slate-700 pt-2"><p className="break-all">{item.source}</p><p>{item.title} · 읽기 전용</p><p className="text-amber-300 break-all">{item.reason}</p><button className={button} onClick={() => S.downloadRaw(item.raw, `preserved-record-${index}.json`)}>보존 기록 원본 다운로드</button></div>)}{backups.map((backup,index) => <button key={backup.id} className={`${button} mt-2 block`} onClick={() => S.downloadRaw(backup.raw, `original-archive-${index}.json`)}>이전 저장소 원본 다운로드 {index+1}</button>)}</details>}
        <p className="text-xs text-slate-500">문자 수: Unicode 코드 포인트, 공백·기호·줄바꿈 포함. 내장 소형 사전 사용.</p>
      </aside>
    </div>
  </>;
  if (embedded) return content;
  return <div className="min-h-screen bg-slate-950 text-slate-100 p-4 md:p-6">
    <header className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4 mb-5">
      <div><h1 className="text-xl font-bold">Key Comunicater</h1><p className="text-sm text-slate-400">같은 일본어 원문, 두 가지 입력 경로</p></div>
      <nav aria-label="실험 언어" className="flex flex-wrap gap-2"><button className="bg-emerald-700 rounded-lg px-4 py-2" aria-current="page">일본어</button><button disabled className={`${button} opacity-40`}>중국어 · 준비 중</button><button disabled className={`${button} opacity-40`}>몽골어 · 준비 중</button></nav>
    </header>
    {content}
  </div>;
}
