// Interactive Dual-Phone Lab for Chinese (Cheonjiin + T1 Tone vs 9-Key T9 Pinyin)
// and Mongolian (Cheonjiin Vowel-Harmony 12-Key vs 35-Key Mobile Cyrillic).

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { PhoneSimulator } from './PhoneSimulator';
import { Chinese9KeyKeyboard } from './Chinese9KeyKeyboard';
import { MongolianCyrillicKeyboard } from './MongolianCyrillicKeyboard';
import { MULTILINGUAL_CORPUS } from '../multilingual/corpus';
import {
  chineseCandidates,
  createInitialChineseState,
  getChineseComposingDisplay,
  planChinese,
  stepChinese,
  t9SyllableRail,
  type ChineseKeyboard,
  type ChineseState,
} from '../multilingual/chineseEngine';
import {
  createInitialMongolianState,
  getMongolianDisplayText,
  mongolianCandidates,
  planMongolian,
  stepMongolian,
  type MongolianKeyboard,
  type MongolianState,
} from '../multilingual/mongolianEngine';
import {
  computeErgonomicMetrics,
  type ErgonomicActionEvent,
  type ErgonomicSummary,
  type PhysicalLayoutId,
} from '../ergonomics/layoutMetrics';
import type {
  ExperimentConditionMode,
  MultilingualAction,
  MultilingualCorpusScript,
  TonePolicy,
  ViewMode,
} from '../multilingual/types';
import { createInitialMetrics } from '../utils/metricsEngine';
import * as C from '../utils/hangulCheonjiin';
import {
  mergeInteractiveCandidates,
  recordInteractiveSelection,
} from '../multilingual/personalIntelligence';
import { getTelemetryStatus, submitTelemetrySession } from '../research/telemetryClient';

interface MultilingualLabProps {
  language: 'chinese' | 'mongolian';
}

interface LabTrack {
  side: 'cheonjiin' | 'native';
  layoutId: PhysicalLayoutId;
  zhState: ChineseState;
  mnState: MongolianState;
  plan: MultilingualAction[];
  failure: string | null;
  cursor: number;
  events: ErgonomicActionEvent[];
  completed: boolean;
  elapsedModelMs: number;
}

const ZH_SYMBOLS = ['，', '。', '！', '？', '、', ',', '.', '!', '?'];
const MN_SYMBOLS = [',', '.', '!', '?', '-', ':'];

function toErgonomicEvent(
  a: MultilingualAction,
  candidatesList: string[],
  shiftActive: boolean
): ErgonomicActionEvent {
  return {
    kind: a.kind,
    key: a.key,
    rank: a.kind === 'candidate' ? Math.max(0, candidatesList.indexOf(a.key)) : null,
    shift: a.kind === 'char' ? shiftActive : false,
  };
}

function makeInitialTrack(
  language: 'chinese' | 'mongolian',
  side: 'cheonjiin' | 'native',
  targetText: string,
  tonePolicy: TonePolicy,
  mode: ExperimentConditionMode
): LabTrack {
  const layoutId: PhysicalLayoutId =
    side === 'cheonjiin'
      ? 'cheonjiin'
      : language === 'chinese'
      ? 'chinese_9key'
      : 'mongolian_cyrillic';

  if (language === 'chinese') {
    const kb: ChineseKeyboard = side === 'cheonjiin' ? 'cheonjiin' : 'chinese_9key';
    const planned = planChinese(targetText, kb, tonePolicy, mode);
    return {
      side,
      layoutId,
      zhState: createInitialChineseState(tonePolicy),
      mnState: createInitialMongolianState(),
      plan: planned.actions,
      failure: planned.failure,
      cursor: 0,
      events: [],
      completed: false,
      elapsedModelMs: 0,
    };
  }

  const kb: MongolianKeyboard = side === 'cheonjiin' ? 'cheonjiin' : 'mongolian_cyrillic';
  const planned = planMongolian(targetText, kb, mode);
  return {
    side,
    layoutId,
    zhState: createInitialChineseState(tonePolicy),
    mnState: createInitialMongolianState(),
    plan: planned.actions,
    failure: planned.failure,
    cursor: 0,
    events: [],
    completed: false,
    elapsedModelMs: 0,
  };
}

function executeAction(
  track: LabTrack,
  language: 'chinese' | 'mongolian',
  action: MultilingualAction,
  mode: ExperimentConditionMode,
  targetChars: number
): LabTrack {
  if (language === 'chinese') {
    const kb: ChineseKeyboard = track.side === 'cheonjiin' ? 'cheonjiin' : 'chinese_9key';
    const cands = chineseCandidates(track.zhState, kb, mode);
    const ev = toErgonomicEvent(action, cands, false);
    const nextZh = stepChinese(track.zhState, kb, action, mode);
    const nextEvents = [...track.events, ev];
    const ergo = computeErgonomicMetrics(nextEvents, track.layoutId, targetChars);
    return {
      ...track,
      zhState: nextZh,
      events: nextEvents,
      elapsedModelMs: ergo.fittsTimeMs,
    };
  }
  const kb: MongolianKeyboard = track.side === 'cheonjiin' ? 'cheonjiin' : 'mongolian_cyrillic';
  const cands = mongolianCandidates(track.mnState, mode);
  const ev = toErgonomicEvent(action, cands, track.mnState.shift);
  const nextMn = stepMongolian(track.mnState, kb, action, mode);
  const nextEvents = [...track.events, ev];
  const ergo = computeErgonomicMetrics(nextEvents, track.layoutId, targetChars);
  return {
    ...track,
    mnState: nextMn,
    events: nextEvents,
    elapsedModelMs: ergo.fittsTimeMs,
  };
}

export const MultilingualLab: React.FC<MultilingualLabProps> = ({ language }) => {
  const presets = useMemo(
    () => MULTILINGUAL_CORPUS.filter((c) => c.language === language),
    [language]
  );

  const [genreFilter, setGenreFilter] = useState<'all' | 'daily' | 'prose' | 'academic'>('all');
  const [selectedScript, setSelectedScript] = useState<MultilingualCorpusScript>(presets[0]);
  const [viewMode, setViewMode] = useState<ViewMode>(presets[0].viewMode);
  const [tonePolicy, setTonePolicy] = useState<TonePolicy>(language === 'chinese' ? 't1_cycle' : 'omit');
  const [mode, setMode] = useState<ExperimentConditionMode>('basic');
  const [customTitle, setCustomTitle] = useState('');
  const [customText, setCustomText] = useState('');
  const [playbackRate, setPlaybackRate] = useState<number>(2);
  const [status, setStatus] = useState<'idle' | 'running' | 'paused' | 'done'>('idle');
  const [notice, setNotice] = useState<string>('');
  const [replayLast, setReplayLast] = useState<{ cheonjiin?: MultilingualAction; native?: MultilingualAction }>({});

  const [tracks, setTracks] = useState<[LabTrack, LabTrack]>(() => [
    makeInitialTrack(language, 'cheonjiin', presets[0].text, language === 'chinese' ? 't1_cycle' : 'omit', 'basic'),
    makeInitialTrack(language, 'native', presets[0].text, language === 'chinese' ? 't1_cycle' : 'omit', 'basic'),
  ]);

  const tracksRef = useRef(tracks);
  tracksRef.current = tracks;
  const clockRef = useRef({ start: 0, acc: 0 });
  const humanTimingRef = useRef<{
    cheonjiin: { lastAt: number; activeMs: number; manualActions: number };
    native: { lastAt: number; activeMs: number; manualActions: number };
  }>({
    cheonjiin: { lastAt: 0, activeMs: 0, manualActions: 0 },
    native: { lastAt: 0, activeMs: 0, manualActions: 0 },
  });
  const submittedSigRef = useRef(new Set<string>());
  const mnShadowHangulRef = useRef<C.CheonjiinState>(C.createInitialCheonjiinState());
  const [mnShadowKey, setMnShadowKey] = useState('');
  const targetChars = useMemo(() => Array.from(selectedScript.text).length, [selectedScript.text]);

  const resetAll = (
    nextScript = selectedScript,
    nextTone = tonePolicy,
    nextMode = mode
  ) => {
    setStatus('idle');
    setNotice('');
    setReplayLast({});
    mnShadowHangulRef.current = C.createInitialCheonjiinState();
    setMnShadowKey('');
    clockRef.current = { start: 0, acc: 0 };
    humanTimingRef.current = {
      cheonjiin: { lastAt: 0, activeMs: 0, manualActions: 0 },
      native: { lastAt: 0, activeMs: 0, manualActions: 0 },
    };
    submittedSigRef.current.clear();
    const nextTracks: [LabTrack, LabTrack] = [
      makeInitialTrack(language, 'cheonjiin', nextScript.text, nextTone, nextMode),
      makeInitialTrack(language, 'native', nextScript.text, nextTone, nextMode),
    ];
    setTracks(nextTracks);
  };

  // Re-initialize when language prop changes
  useEffect(() => {
    const first = presets[0];
    setSelectedScript(first);
    setViewMode(first.viewMode);
    const defaultTone: TonePolicy = language === 'chinese' ? 't1_cycle' : 'omit';
    setTonePolicy(defaultTone);
    resetAll(first, defaultTone, mode);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [language]);

  // Auto playback loop using independent Fitts' Law clocks
  useEffect(() => {
    if (status !== 'running') return;
    const timer = window.setInterval(() => {
      const elapsed = clockRef.current.acc + (performance.now() - clockRef.current.start) * playbackRate;
      let changed = false;
      const nextReplay = { ...replayLast };

      const next = tracksRef.current.map((track) => {
        if (track.completed || track.failure) return track;
        let t = track;
        while (t.cursor < t.plan.length) {
          const act = t.plan[t.cursor];
          const trial = executeAction(t, language, act, mode, targetChars);
          if (trial.elapsedModelMs > elapsed) break;
          t = { ...trial, cursor: t.cursor + 1 };
          changed = true;
          nextReplay[t.side] = act;
        }
        if (t.cursor >= t.plan.length && !t.completed) {
          t = { ...t, completed: true };
          changed = true;
        }
        return t;
      }) as [LabTrack, LabTrack];

      if (changed) {
        setTracks(next);
        setReplayLast(nextReplay);
      }
      if (next.every((t) => t.completed || t.failure)) {
        clockRef.current.acc = elapsed;
        setStatus('done');
      }
    }, 35);
    return () => window.clearInterval(timer);
  }, [status, playbackRate, language, mode, targetChars, replayLast]);

  const togglePlayback = () => {
    if (status === 'running') {
      clockRef.current.acc += (performance.now() - clockRef.current.start) * playbackRate;
      setStatus('paused');
      return;
    }
    if (status === 'idle' || status === 'done') {
      resetAll();
      clockRef.current = { start: performance.now(), acc: 0 };
      setStatus('running');
      return;
    }
    clockRef.current.start = performance.now();
    setStatus('running');
  };

  const sendTelemetryForTrack = async (track: LabTrack) => {
    if (!getTelemetryStatus().optIn || status === 'running') return null;
    const sideTiming = humanTimingRef.current[track.side];
    const durationMs = Math.round(sideTiming.activeMs);
    if (sideTiming.manualActions < 2 || durationMs < 1) return null;
    const out = language === 'chinese' ? track.zhState.output : track.mnState.output;
    const outChars = Array.from(out).length;
    if (!track.events.length || outChars < 1) return null;
    const summary = computeErgonomicMetrics(track.events, track.layoutId, outChars);
    const sig = `${selectedScript.id}:${track.side}:${summary.totalActions}:${outChars}`;
    if (submittedSigRef.current.has(sig)) return null;
    submittedSigRef.current.add(sig);
    const backspaceCount = track.events.filter((e) => e.kind === 'backspace').length;
    const candidateSelectCount = track.events.filter((e) => e.kind === 'candidate').length;
    const toneCycleCount = track.events.filter((e) => e.kind === 'toneCycle').length;
    const res = await submitTelemetrySession({
      language: language === 'chinese' ? 'zh' : 'mn',
      scriptId: selectedScript.id,
      inputMethod:
        track.layoutId === 'cheonjiin'
          ? 'cheonjiin'
          : track.layoutId === 'chinese_9key'
          ? 't9_pinyin'
          : 'cyrillic_35key',
      conditionMode:
        language === 'chinese' && tonePolicy === 't1_cycle' && mode === 'basic'
          ? 't1_cycle'
          : mode,
      keystrokes: summary.totalActions,
      outputChars: outChars,
      activeDurationMs: durationMs,
      backspaceCount,
      candidateSelectCount,
      toneCycleCount,
      distanceMmTenths: Math.round(summary.totalDistanceMm * 10),
      exactMatch: out === selectedScript.text,
    });
    if (!res.queued) {
      submittedSigRef.current.delete(sig);
    }
    return res;
  };

  const labContextKey = viewMode === 'chat' ? 'mobile_chat' : 'mobile_doc';

  const manualAction = (side: 'cheonjiin' | 'native', action: MultilingualAction) => {
    if (status === 'running') return;
    const now = performance.now();
    const timing = humanTimingRef.current[side];
    if (timing.lastAt > 0) {
      const delta = now - timing.lastAt;
      if (delta > 0 && delta <= 5000) timing.activeMs += delta;
    }
    timing.lastAt = now;
    timing.manualActions += 1;
    try {
      const targetTrack = tracksRef.current.find((t) => t.side === side);
      if (language === 'mongolian' && side === 'cheonjiin') {
        if (action.kind === 'consonant') {
          mnShadowHangulRef.current = C.handleConsonant(mnShadowHangulRef.current, action.key);
        } else if (action.kind === 'vowel') {
          mnShadowHangulRef.current = C.handleVowel(mnShadowHangulRef.current, action.key as 'ㅣ' | 'ㆍ' | 'ㅡ');
        } else if (action.kind === 'next') {
          if (mnShadowHangulRef.current.currentCho || mnShadowHangulRef.current.currentJung) {
            mnShadowHangulRef.current = C.handleSpace(mnShadowHangulRef.current);
          }
        } else if (action.kind === 'backspace') {
          mnShadowHangulRef.current = C.handleBackspace(mnShadowHangulRef.current);
        } else if (action.kind === 'space' || action.kind === 'lineEnd' || action.kind === 'symbol' || action.kind === 'commit' || action.kind === 'candidate') {
          if (action.kind !== 'candidate') {
            mnShadowHangulRef.current = C.createInitialCheonjiinState();
          }
        }
      }

      let recordedKey = '';
      if (action.kind === 'candidate' && targetTrack) {
        if (language === 'chinese') {
          const composing = C.getFullText(targetTrack.zhState.c);
          recordedKey = targetTrack.zhState.lockedSegments.map((s) => s.hangul).join('') + composing;
        } else if (language === 'mongolian') {
          recordedKey = side === 'cheonjiin' ? C.getFullText(mnShadowHangulRef.current) : '';
        }
        recordInteractiveSelection({
          lang: language === 'chinese' ? 'zh' : 'mn',
          hangulKey: recordedKey,
          selected: action.key,
          contextKey: labContextKey,
        });
      }

      let autoMatchedTrack: LabTrack | null = null;
      const nextTracks = tracksRef.current.map((t) => {
        if (t.side !== side) return t;
        let updated: LabTrack;
        if (action.kind === 'candidate') {
          const rawCands =
            language === 'chinese'
              ? chineseCandidates(t.zhState, t.side === 'cheonjiin' ? 'cheonjiin' : 'chinese_9key', mode)
              : mongolianCandidates(t.mnState, mode);
          if (!rawCands.includes(action.key)) {
            if (language === 'chinese') {
              const nextZh: ChineseState = {
                ...t.zhState,
                output: t.zhState.output + action.key,
                c: C.createInitialCheonjiinState(),
                lockedSegments: [],
                activeTone: 0,
                digits: '',
                locked9KeySyllables: [],
                active9KeyTone: 0,
              };
              const nextEvents = [...t.events, { kind: 'candidate' as const, key: action.key, rank: 0 }];
              const ergo = computeErgonomicMetrics(nextEvents, t.layoutId, targetChars);
              updated = { ...t, zhState: nextZh, events: nextEvents, elapsedModelMs: ergo.fittsTimeMs };
            } else {
              const baseOut = (t.mnState.output + (t.mnState.composingKind !== 'none' ? '' : '')).replace(/([А-ЯЁӨҮа-яёөү]+)$/, '');
              const nextMn: MongolianState = {
                ...t.mnState,
                output: baseOut + action.key,
                composingKind: 'none',
                composingChar: '',
                composingUpper: false,
                lastGroup: null,
                cycleIndex: 0,
              };
              const nextEvents = [...t.events, { kind: 'candidate' as const, key: action.key, rank: 0 }];
              const ergo = computeErgonomicMetrics(nextEvents, t.layoutId, targetChars);
              updated = { ...t, mnState: nextMn, events: nextEvents, elapsedModelMs: ergo.fittsTimeMs };
            }
          } else {
            updated = executeAction(t, language, action, mode, targetChars);
          }
        } else {
          updated = executeAction(t, language, action, mode, targetChars);
        }
        const outputNow =
          language === 'chinese' ? updated.zhState.output : updated.mnState.output;
        const done =
          action.kind === 'lineEnd' && action.key === '' ? outputNow === selectedScript.text : updated.completed;
        const res = { ...updated, completed: done };
        if (done && outputNow === selectedScript.text) {
          autoMatchedTrack = res;
        }
        return res;
      }) as [LabTrack, LabTrack];
      if (action.kind === 'candidate' && language === 'mongolian' && side === 'cheonjiin') {
        mnShadowHangulRef.current = C.createInitialCheonjiinState();
      }
      if (language === 'mongolian' && side === 'cheonjiin') {
        setMnShadowKey(C.getFullText(mnShadowHangulRef.current));
      }
      tracksRef.current = nextTracks;
      setTracks(nextTracks);
      setReplayLast((prev) => ({ ...prev, [side]: action }));
      if (autoMatchedTrack && getTelemetryStatus().optIn) {
        void sendTelemetryForTrack(autoMatchedTrack);
      }
    } catch (err) {
      setNotice(String(err));
    }
  };

  const applyCustomScript = () => {
    if (!customText.trim()) return;
    const item: MultilingualCorpusScript = {
      id: `custom-${language}-${Date.now()}`,
      language,
      genre: viewMode === 'chat' ? 'daily' : 'prose',
      viewMode,
      title: customTitle.trim() || '사용자 커스텀 대본',
      text: customText.trim().replace(/\r\n?/g, '\n'),
      description: '사용자 직접 입력 대본',
    };
    setSelectedScript(item);
    resetAll(item, tonePolicy, mode);
  };

  const summaries: [ErgonomicSummary, ErgonomicSummary] = useMemo(() => {
    return [
      computeErgonomicMetrics(
        tracks[0].events,
        tracks[0].layoutId,
        Array.from(language === 'chinese' ? tracks[0].zhState.output : tracks[0].mnState.output).length
      ),
      computeErgonomicMetrics(
        tracks[1].events,
        tracks[1].layoutId,
        Array.from(language === 'chinese' ? tracks[1].zhState.output : tracks[1].mnState.output).length
      ),
    ];
  }, [tracks, language]);

  const exportCsv = () => {
    const header =
      'language,script_id,genre,view_mode,tone_policy,mode,keyboard,actions,chars,kspc,distance_mm,fitts_ms,cpm,candidates,candidate_ratio,exact_match\n';
    const rows = tracks.map((t, idx) => {
      const s = summaries[idx];
      const out = language === 'chinese' ? t.zhState.output : t.mnState.output;
      const cpm = s.fittsTimeMs > 0 ? ((s.outputChars * 60000) / s.fittsTimeMs).toFixed(1) : '0';
      return [
        language,
        selectedScript.id,
        selectedScript.genre,
        viewMode,
        tonePolicy,
        mode,
        t.layoutId,
        s.totalActions,
        s.outputChars,
        s.kspc.toFixed(3),
        s.totalDistanceMm.toFixed(2),
        s.fittsTimeMs,
        cpm,
        s.candidateSelections,
        (s.candidateOverheadRatio * 100).toFixed(2),
        out === selectedScript.text,
      ].join(',');
    });
    const blob = new Blob([header + rows.join('\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `key-communicator-${language}-${selectedScript.id}.csv`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const filteredScripts = presets.filter((s) => genreFilter === 'all' || s.genre === genreFilter);
  const symbolPalette = language === 'chinese' ? ZH_SYMBOLS : MN_SYMBOLS;
  const nativeLabel = language === 'chinese' ? '중국 표준 9키 병음 (T9)' : '몽골 표준 35키 키릴 자판';
  const cheonjiinLabel =
    language === 'chinese'
      ? `천지인 · 중국어 병음 (${tonePolicy === 't1_cycle' ? 'T1 성조 순환' : '성조 생략'})`
      : '천지인 · 몽골어 모음조화 (12키)';

  return (
    <div className="max-w-7xl mx-auto grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_320px] gap-5">
      <main className="min-w-0 space-y-4">
        {notice && (
          <div role="status" className="p-3 bg-amber-950/70 border border-amber-700 text-amber-200 rounded-lg text-sm flex justify-between">
            <span>{notice}</span>
            <button type="button" onClick={() => setNotice('')}>×</button>
          </div>
        )}

        {/* Dual Smartphone View */}
        <div className="grid md:grid-cols-2 gap-5">
          {tracks.map((track, idx) => {
            const summary = summaries[idx];
            const isCheonjiin = track.side === 'cheonjiin';
            const output = language === 'chinese' ? track.zhState.output : track.mnState.output;
            const composing =
              language === 'chinese'
                ? getChineseComposingDisplay(track.zhState, isCheonjiin ? 'cheonjiin' : 'chinese_9key')
                : isCheonjiin
                ? getMongolianDisplayText(track.mnState).composing
                : '';

            const rawCands =
              language === 'chinese'
                ? chineseCandidates(track.zhState, isCheonjiin ? 'cheonjiin' : 'chinese_9key', mode)
                : mongolianCandidates(track.mnState, mode);

            let cands = rawCands;
            if (isCheonjiin && status !== 'running') {
              if (language === 'chinese') {
                const fullZhHangul =
                  track.zhState.lockedSegments.map((s) => s.hangul).join('') +
                  C.getFullText(track.zhState.c);
                const hLen = Array.from(fullZhHangul).length;
                const exactHit = rawCands.some((w) => Array.from(w).length === hLen);
                cands = mergeInteractiveCandidates({
                  lang: 'zh',
                  hangulKey: fullZhHangul,
                  phoneticCandidates: rawCands,
                  hasExactPhoneticHit: exactHit,
                  contextKey: labContextKey,
                  maxResults: 8,
                });
              } else if (language === 'mongolian' && mnShadowKey) {
                cands = mergeInteractiveCandidates({
                  lang: 'mn',
                  hangulKey: mnShadowKey,
                  phoneticCandidates: rawCands,
                  hasExactPhoneticHit: rawCands.length > 0,
                  contextKey: labContextKey,
                  maxResults: 8,
                });
              }
            }

            const cpm = summary.fittsTimeMs > 0 ? (summary.outputChars * 60000) / summary.fittsTimeMs : 0;
            const metrics = {
              ...createInitialMetrics(targetChars),
              charCount: summary.outputChars,
              totalKeystrokes: summary.totalActions,
              elapsedSeconds: summary.fittsTimeMs / 1000,
              cpm,
              kspc: summary.kspc,
              fingerDistanceMm: summary.totalDistanceMm,
              isCompleted: track.completed && output === selectedScript.text,
            };

            const customKb = isCheonjiin ? undefined : language === 'chinese' ? (
              <Chinese9KeyKeyboard
                replayAction={status !== 'idle' ? replayLast.native : undefined}
                syllableRail={t9SyllableRail(track.zhState.digits)}
                candidates={cands}
                activeTone={track.zhState.active9KeyTone}
                onDigitPress={(d) => manualAction('native', { kind: 'digit', key: d })}
                onSelectSyllable={(syl) => manualAction('native', { kind: 'syllable', key: syl })}
                onSelectCandidate={(hz) => manualAction('native', { kind: 'candidate', key: hz })}
                onToneCycle={() => manualAction('native', { kind: 'toneCycle', key: 'toneCycle' })}
                onBackspace={() => manualAction('native', { kind: 'backspace', key: 'backspace' })}
                onSpace={() => manualAction('native', { kind: 'space', key: 'space' })}
                onEnter={() => manualAction('native', { kind: 'lineEnd', key: '\n' })}
                onSymbolPress={(sym) => manualAction('native', { kind: 'symbol', key: sym })}
              />
            ) : (
              <MongolianCyrillicKeyboard
                replayAction={status !== 'idle' ? replayLast.native : undefined}
                shiftActive={track.mnState.shift}
                candidates={cands}
                onCharPress={(ch) => manualAction('native', { kind: 'char', key: ch })}
                onShiftToggle={() => manualAction('native', { kind: 'shift', key: 'shift' })}
                onSelectCandidate={(w) => manualAction('native', { kind: 'candidate', key: w })}
                onBackspace={() => manualAction('native', { kind: 'backspace', key: 'backspace' })}
                onSpace={() => manualAction('native', { kind: 'space', key: 'space' })}
                onEnter={() => manualAction('native', { kind: 'lineEnd', key: '\n' })}
                onSymbolPress={(sym) => manualAction('native', { kind: 'symbol', key: sym })}
              />
            );

            return (
              <section key={track.side} className="min-w-0">
                <h2 className="text-center font-semibold mb-2">
                  {isCheonjiin ? cheonjiinLabel : nativeLabel}
                </h2>
                <PhoneSimulator
                  type={isCheonjiin ? 'cheonjiin' : language === 'chinese' ? 'chinese_9key' : 'mongolian_cyrillic'}
                  viewMode={viewMode}
                  languageMode={language}
                  theme={isCheonjiin ? 'kakao' : language === 'chinese' ? 'wechat' : 'mongolian'}
                  customKeyboard={customKb}
                  activeTone={language === 'chinese' ? track.zhState.activeTone : 0}
                  onToneCycle={() => manualAction('cheonjiin', { kind: 'toneCycle', key: 'toneCycle' })}
                  onToneNeutral={() => manualAction('cheonjiin', { kind: 'toneNeutral', key: 'toneNeutral' })}
                  onToneClear={() => manualAction('cheonjiin', { kind: 'toneClear', key: 'toneClear' })}
                  shiftActive={language === 'mongolian' ? track.mnState.shift : false}
                  onShiftToggle={() => manualAction('cheonjiin', { kind: 'shift', key: 'shift' })}
                  title=""
                  subtitle=""
                  flag=""
                  targetText={selectedScript.text}
                  currentText={output}
                  composingText={composing}
                  metrics={metrics}
                  onReset={() => resetAll()}
                  onCommit={() => manualAction(track.side, { kind: 'commit', key: 'commit' })}
                  onFinish={() => manualAction(track.side, { kind: 'lineEnd', key: '' })}
                  candidates={cands}
                  onSelectCandidate={(c) => manualAction(track.side, { kind: 'candidate', key: c })}
                  onCheonjiinConsonant={(g) => manualAction('cheonjiin', { kind: 'consonant', key: g })}
                  onCheonjiinVowel={(v) => manualAction('cheonjiin', { kind: 'vowel', key: v })}
                  onCheonjiinBackspace={() => manualAction('cheonjiin', { kind: 'backspace', key: 'backspace' })}
                  onCheonjiinSpace={() => manualAction('cheonjiin', { kind: 'space', key: 'space' })}
                  onCheonjiinEnter={() => manualAction('cheonjiin', { kind: 'lineEnd', key: '\n' })}
                  onSymbolPress={(sym) => manualAction(track.side, { kind: 'symbol', key: sym })}
                />
                <div className="flex flex-wrap justify-center gap-1 mt-2">
                  {symbolPalette.map((sym) => (
                    <button
                      key={sym}
                      type="button"
                      disabled={status === 'running'}
                      onClick={() => manualAction(track.side, { kind: 'symbol', key: sym })}
                      className="border border-slate-700 bg-slate-900 hover:bg-slate-800 rounded px-2 py-0.5 text-xs disabled:opacity-40"
                    >
                      {sym}
                    </button>
                  ))}
                </div>
              </section>
            );
          })}
        </div>

        {/* Script Selector & Playback Controls */}
        <section className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3">
          <div className="flex flex-wrap gap-3 items-center">
            <select
              aria-label="대본 장르 필터"
              value={genreFilter}
              disabled={status === 'running'}
              onChange={(e) => setGenreFilter(e.target.value as typeof genreFilter)}
              className="bg-slate-800 rounded p-2 text-sm"
            >
              <option value="all">전체 장르</option>
              <option value="daily">일상 채팅 (Chat)</option>
              <option value="prose">문학·사설 (Document)</option>
              <option value="academic">학술 논문 (Document)</option>
            </select>

            <select
              aria-label="실험 대본 선택"
              value={selectedScript.id}
              disabled={status === 'running'}
              onChange={(e) => {
                const found = presets.find((p) => p.id === e.target.value);
                if (found) {
                  setSelectedScript(found);
                  setViewMode(found.viewMode);
                  resetAll(found, tonePolicy, mode);
                }
              }}
              className="bg-slate-800 rounded p-2 text-sm flex-1 min-w-[200px]"
            >
              {!presets.some((p) => p.id === selectedScript.id) && (
                <option value={selectedScript.id}>{selectedScript.title}</option>
              )}
              {filteredScripts.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.title}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={togglePlayback}
              className="bg-emerald-700 hover:bg-emerald-600 rounded px-4 py-2 text-sm font-semibold"
            >
              {status === 'running' ? '일시정지' : status === 'paused' ? '재개' : '자동입력 시작'}
            </button>
            <button
              type="button"
              onClick={() => resetAll()}
              className="border border-slate-600 rounded px-3 py-2 text-sm"
            >
              초기화
            </button>
          </div>
          <p className="text-xs text-slate-400">
            원문: <span className="text-slate-200">{selectedScript.text}</span>
          </p>
        </section>

        {/* Custom Script Entry */}
        <details className="bg-slate-900 border border-slate-800 rounded-xl p-4">
          <summary className="cursor-pointer text-sm font-medium">자유 문장 / 커스텀 대본 테스트</summary>
          <div className="mt-3 grid gap-2">
            <input
              placeholder="대본 제목"
              value={customTitle}
              onChange={(e) => setCustomTitle(e.target.value)}
              className="bg-slate-800 rounded p-2 text-sm"
            />
            <textarea
              placeholder={
                language === 'chinese'
                  ? '중국어 원문을 입력하세요 (예: 你好，今天天气真好。)'
                  : '몽골어 키릴 원문을 입력하세요 (예: Сайн байна уу?)'
              }
              value={customText}
              onChange={(e) => setCustomText(e.target.value)}
              className="bg-slate-800 rounded p-2 text-sm min-h-20"
            />
            <button
              type="button"
              onClick={applyCustomScript}
              className="bg-emerald-700 hover:bg-emerald-600 rounded p-2 text-sm font-semibold"
            >
              커스텀 대본 적용
            </button>
          </div>
        </details>
      </main>

      {/* Right-hand Ergonomic & Academic Telemetry Dashboard */}
      <aside className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-4 self-start">
        <h2 className="font-bold text-base">
          {language === 'chinese' ? '중국어' : '몽골어'} 실험 대시보드
        </h2>

        <div className="space-y-2 text-sm">
          <label className="block">
            화면 뷰 모드
            <div className="grid grid-cols-2 gap-1.5 mt-1">
              <button
                type="button"
                onClick={() => setViewMode('chat')}
                className={`py-1.5 rounded text-xs font-semibold border ${
                  viewMode === 'chat'
                    ? 'bg-emerald-700 border-emerald-500 text-white'
                    : 'bg-slate-800 border-slate-700 text-slate-300'
                }`}
              >
                💬 채팅 모드
              </button>
              <button
                type="button"
                onClick={() => setViewMode('document')}
                className={`py-1.5 rounded text-xs font-semibold border ${
                  viewMode === 'document'
                    ? 'bg-amber-700 border-amber-500 text-white'
                    : 'bg-slate-800 border-slate-700 text-slate-300'
                }`}
              >
                📝 문서작성 모드
              </button>
            </div>
          </label>

          {language === 'chinese' && (
            <label className="block">
              성조 입력 정책
              <select
                value={tonePolicy}
                disabled={status === 'running'}
                onChange={(e) => {
                  const nextTone = e.target.value as TonePolicy;
                  setTonePolicy(nextTone);
                  resetAll(selectedScript, nextTone, mode);
                }}
                className="w-full bg-slate-800 rounded p-2 text-xs mt-1"
              >
                <option value="t1_cycle">T1 성조 순환키 사용 (1→2→3→4성)</option>
                <option value="omit">성조 생략 (순수 발음 입력)</option>
              </select>
            </label>
          )}

          <label className="block">
            예측/추천 조건
            <select
              value={mode}
              disabled={status === 'running'}
              onChange={(e) => {
                const nextMode = e.target.value as ExperimentConditionMode;
                setMode(nextMode);
                resetAll(selectedScript, tonePolicy, nextMode);
              }}
              className="w-full bg-slate-800 rounded p-2 text-xs mt-1"
            >
              <option value="basic">B0 기본 (순수 조합/변환)</option>
              <option value="prediction">B1 단어 예측·추천 포함</option>
            </select>
          </label>

          <label className="block text-xs">
            자동 재생 배속
            <select
              value={playbackRate}
              onChange={(e) => setPlaybackRate(Number(e.target.value))}
              className="ml-2 bg-slate-800 rounded p-1"
            >
              {[1, 2, 5, 10].map((n) => (
                <option key={n} value={n}>{n}×</option>
              ))}
            </select>
          </label>
        </div>

        {tracks.map((t, idx) => {
          const s = summaries[idx];
          const out = language === 'chinese' ? t.zhState.output : t.mnState.output;
          const exact = out === selectedScript.text;
          return (
            <section key={t.side} className="border-t border-slate-700 pt-3 text-xs space-y-1.5">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-sm">
                  {t.side === 'cheonjiin' ? '천지인' : language === 'chinese' ? '표준 9키 T9' : '표준 35키 키릴'}
                </h3>
                <span className={exact ? 'text-emerald-400 font-bold' : 'text-slate-400'}>
                  {t.failure ? '실패' : exact ? '100% 일치' : t.completed ? '불일치' : '대기/입력중'}
                </span>
              </div>
              {t.failure && <p className="text-amber-300">{t.failure}</p>}
              <dl className="grid grid-cols-2 gap-1">
                <dt className="text-slate-400">총 키 조작</dt>
                <dd className="font-mono">{s.totalActions}타</dd>
                <dt className="text-slate-400">KSPC</dt>
                <dd className="font-mono text-amber-300 font-bold">{s.kspc.toFixed(2)}</dd>
                <dt className="text-slate-400">엄지 이동거리</dt>
                <dd className="font-mono text-sky-300 font-bold">{s.totalDistanceMm.toFixed(1)} mm</dd>
                <dt className="text-slate-400">평균 타겟 폭</dt>
                <dd className="font-mono">{s.averageTargetWidthMm.toFixed(1)} mm</dd>
                <dt className="text-slate-400">Fitts 예측 시간</dt>
                <dd className="font-mono">{(s.fittsTimeMs / 1000).toFixed(2)} 초</dd>
                <dt className="text-slate-400">후보 선택(비율)</dt>
                <dd className="font-mono">
                  {s.candidateSelections}회 ({(s.candidateOverheadRatio * 100).toFixed(1)}%)
                </dd>
              </dl>
            </section>
          );
        })}

        <button
          type="button"
          onClick={exportCsv}
          className="w-full border border-slate-600 hover:bg-slate-800 rounded py-2 text-xs font-semibold"
        >
          📥 현재 실험 결과 CSV 다운로드
        </button>
        <button
          type="button"
          onClick={async () => {
            if (!getTelemetryStatus().optIn) {
              setNotice('먼저 상단 [📊 연구통계 OFF → ON] 버튼을 눌러 통계 전송에 동의해 주세요.');
              return;
            }
            let queued = 0;
            let sent = 0;
            for (const track of tracks) {
              const r = await sendTelemetryForTrack(track);
              if (r?.queued) queued += 1;
              if (r?.sent) sent += 1;
            }
            setNotice(
              sent > 0
                ? `논문 통계 숫자 JSON ${sent}건을 전송 완료했습니다 (대화 내용 0%).`
                : queued > 0
                ? `오프라인 큐에 통계 ${queued}건을 대기 저장했습니다 (대화 내용 0%).`
                : '먼저 직접 자판을 2타 이상(1글자 이상) 완성한 뒤 전송해 주세요(자동 재생 제외).'
            );
          }}
          className="w-full bg-emerald-700 hover:bg-emerald-600 rounded py-2 text-xs font-semibold text-white"
        >
          📊 논문 연구 통계 전송 (대화 0%)
        </button>
      </aside>
    </div>
  );
};
