// PC Korean 2-Set (두벌식) Multilingual Input Lab & Native PC Comparison (Stage 3 / M4)

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  DUBEOLSIK_KEY_MAP,
  benchmarkPcScript,
  createInitial2SetState,
  dubeolsikChineseCandidates,
  dubeolsikJapaneseCandidates,
  dubeolsikJapaneseReading,
  get2SetFullText,
  handle2SetBackspace,
  handle2SetJamo,
  hangul2SetToMongolian,
  type Hangul2SetState,
} from '../multilingual/dubeolsikEngine';
import { JA_EXTENDED_DICT } from '../multilingual/japaneseExtendedDict';
import {
  mergeInteractiveCandidates,
  recordInteractiveSelection,
} from '../multilingual/personalIntelligence';
import { MULTILINGUAL_CORPUS } from '../multilingual/corpus';
import type { MultilingualLanguage, TonePolicy, ToneValue, ViewMode } from '../multilingual/types';
import { getTelemetryStatus, sanitizeScriptId, submitTelemetrySession } from '../research/telemetryClient';

const CODE_TO_KEY: Record<string, string> = {
  KeyQ: 'q', KeyW: 'w', KeyE: 'e', KeyR: 'r', KeyT: 't', KeyY: 'y', KeyU: 'u', KeyI: 'i', KeyO: 'o', KeyP: 'p',
  KeyA: 'a', KeyS: 's', KeyD: 'd', KeyF: 'f', KeyG: 'g', KeyH: 'h', KeyJ: 'j', KeyK: 'k', KeyL: 'l',
  KeyZ: 'z', KeyX: 'x', KeyC: 'c', KeyV: 'v', KeyB: 'b', KeyN: 'n', KeyM: 'm',
  Backquote: '`',
};

const KEYBOARD_ROWS = [
  ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'],
  ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l'],
  ['z', 'x', 'c', 'v', 'b', 'n', 'm'],
];

const MN_2SET_HINT: Record<string, string> = {
  q: 'б', w: 'ж', e: 'д', r: 'г', t: 'с', y: 'ё', u: 'е', i: 'я', o: 'й', p: 'ь',
  a: 'м', s: 'н', d: 'в', f: 'л', g: 'х', h: 'о', j: 'э', k: 'а', l: 'и',
  z: 'к', x: 'т', c: 'ч', v: 'п', b: 'ю', n: 'у', m: 'ы',
};

export const PcDubeolsikLab: React.FC = () => {
  const [language, setLanguage] = useState<MultilingualLanguage>('japanese');
  const [viewMode, setViewMode] = useState<ViewMode>('chat');
  const [tonePolicy, setTonePolicy] = useState<TonePolicy>('t1_cycle');

  const scripts = useMemo(() => MULTILINGUAL_CORPUS.filter((c) => c.language === language), [language]);
  const [scriptId, setScriptId] = useState(scripts[0].id);
  const currentScript = scripts.find((s) => s.id === scriptId) || scripts[0];

  const [committedText, setCommittedText] = useState('');
  const [twoSet, setTwoSet] = useState<Hangul2SetState>(createInitial2SetState());
  const [zhTones, setZhTones] = useState<ToneValue[]>([]);
  const [activeTone, setActiveTone] = useState<ToneValue>(0);
  const [mnUpperNext, setMnUpperNext] = useState(false);
  const [mnPendingVowel, setMnPendingVowel] = useState<'ㅗ' | 'ㅜ' | null>(null);
  const [mnShadowTwoSet, setMnShadowTwoSet] = useState<Hangul2SetState>(createInitial2SetState());
  const [mnWordLen, setMnWordLen] = useState(0);
  const [activeKeyVisual, setActiveKeyVisual] = useState<string | null>(null);
  const [manualKeyCount, setManualKeyCount] = useState(0);
  const [pcBackspaceCount, setPcBackspaceCount] = useState(0);
  const [pcCandidateCount, setPcCandidateCount] = useState(0);
  const [pcToneCount, setPcToneCount] = useState(0);
  const [telNotice, setTelNotice] = useState('');
  const pcTimingRef = useRef({ lastAt: 0, activeMs: 0 });
  const submittedPcSigRef = useRef('');
  const padRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setScriptId(scripts[0].id);
    setViewMode(scripts[0].viewMode);
    resetTyping();
  }, [language, scripts]);

  const resetTyping = () => {
    setCommittedText('');
    setTwoSet(createInitial2SetState());
    setZhTones([]);
    setActiveTone(0);
    setMnUpperNext(false);
    setMnPendingVowel(null);
    setMnShadowTwoSet(createInitial2SetState());
    setMnWordLen(0);
    setManualKeyCount(0);
    setPcBackspaceCount(0);
    setPcCandidateCount(0);
    setPcToneCount(0);
    setTelNotice('');
    pcTimingRef.current = { lastAt: 0, activeMs: 0 };
    submittedPcSigRef.current = '';
  };

  const recordPcTiming = () => {
    const now = performance.now();
    if (pcTimingRef.current.lastAt > 0) {
      const delta = now - pcTimingRef.current.lastAt;
      if (delta > 0 && delta <= 5000) pcTimingRef.current.activeMs += delta;
    }
    pcTimingRef.current.lastAt = now;
  };

  const hangulBuffer = get2SetFullText(twoSet);
  const mnShadowHangul = get2SetFullText(mnShadowTwoSet);
  const pcContextKey = viewMode === 'chat' ? 'pc_chat' : 'pc_document';

  const livePreview = useMemo(() => {
    if (language === 'mongolian') {
      if (!mnPendingVowel) return '';
      const conv = hangul2SetToMongolian(mnPendingVowel);
      return mnUpperNext && conv.length > 0 ? conv[0].toUpperCase() + conv.slice(1) : conv;
    }
    if (!hangulBuffer) return '';
    if (language === 'japanese') return dubeolsikJapaneseReading(hangulBuffer);
    return hangulBuffer + (activeTone > 0 ? String(activeTone === 5 ? '·' : activeTone) : '');
  }, [hangulBuffer, language, activeTone, mnUpperNext, mnPendingVowel]);

  const candidates = useMemo(() => {
    if (language === 'mongolian') {
      if (!mnShadowHangul) return [];
      return mergeInteractiveCandidates({
        lang: 'mn',
        hangulKey: mnShadowHangul,
        phoneticCandidates: [],
        hasExactPhoneticHit: false,
        contextKey: pcContextKey,
        maxResults: 9,
      });
    }
    if (!hangulBuffer) return [];
    if (language === 'japanese') {
      const reading = dubeolsikJapaneseReading(hangulBuffer);
      const exactHit = Boolean(reading && JA_EXTENDED_DICT[reading]);
      return mergeInteractiveCandidates({
        lang: 'ja',
        hangulKey: hangulBuffer,
        phoneticCandidates: dubeolsikJapaneseCandidates(hangulBuffer),
        hasExactPhoneticHit: exactHit,
        contextKey: pcContextKey,
        maxResults: 9,
      });
    }
    if (language === 'chinese') {
      const chunks = Array.from(hangulBuffer).map((h, i) => ({
        hangul: h,
        tone: (i === hangulBuffer.length - 1 ? activeTone : zhTones[i] ?? 0) as ToneValue,
      }));
      const base = dubeolsikChineseCandidates(chunks, tonePolicy);
      const hLen = Array.from(hangulBuffer).length;
      const exactHit = base.some((w) => Array.from(w).length === hLen);
      return mergeInteractiveCandidates({
        lang: 'zh',
        hangulKey: hangulBuffer,
        phoneticCandidates: base,
        hasExactPhoneticHit: exactHit,
        contextKey: pcContextKey,
        maxResults: 9,
      });
    }
    return [];
  }, [hangulBuffer, mnShadowHangul, language, activeTone, zhTones, tonePolicy, pcContextKey]);

  const selectCandidate = (cand: string) => {
    recordPcTiming();
    setPcCandidateCount((c) => c + 1);
    const activeKey = language === 'mongolian' ? mnShadowHangul : hangulBuffer;
    const intelLang = language === 'japanese' ? 'ja' : language === 'chinese' ? 'zh' : 'mn';
    recordInteractiveSelection({
      lang: intelLang,
      hangulKey: activeKey,
      selected: cand,
      contextKey: pcContextKey,
    });
    if (language === 'mongolian') {
      setCommittedText((prev) => {
        const arr = Array.from(prev);
        const keep = Math.max(0, arr.length - mnWordLen);
        return arr.slice(0, keep).join('') + cand;
      });
      setMnPendingVowel(null);
      setMnUpperNext(false);
      setMnShadowTwoSet(createInitial2SetState());
      setMnWordLen(0);
      return;
    }
    setCommittedText((prev) => prev + cand);
    setTwoSet(createInitial2SetState());
    setZhTones([]);
    setActiveTone(0);
  };

  const processPhysicalKey = (rawKey: string, shift: boolean) => {
    recordPcTiming();
    setManualKeyCount((c) => c + 1);
    setActiveKeyVisual(rawKey.toLowerCase());
    window.setTimeout(() => setActiveKeyVisual(null), 130);

    if (rawKey === 'Backspace') {
      setPcBackspaceCount((c) => c + 1);
      if (language === 'mongolian') {
        if (mnPendingVowel) {
          setMnPendingVowel(null);
          setMnShadowTwoSet((s) => handle2SetBackspace(s));
          return;
        }
        if (mnWordLen > 0) {
          setMnWordLen((n) => Math.max(0, n - 1));
          setMnShadowTwoSet((s) => handle2SetBackspace(s));
        } else {
          setMnShadowTwoSet(createInitial2SetState());
        }
        setCommittedText((prev) => {
          const arr = Array.from(prev);
          arr.pop();
          return arr.join('');
        });
        return;
      }
      if (hangulBuffer.length > 0) {
        const prevFullLen = hangulBuffer.length;
        const nextS = handle2SetBackspace(twoSet);
        const nextFullLen = get2SetFullText(nextS).length;
        setTwoSet(nextS);
        if (nextFullLen < prevFullLen) {
          setZhTones((prev) => prev.slice(0, Math.max(0, nextFullLen - 1)));
        }
        setActiveTone(0);
      } else {
        setCommittedText((prev) => {
          const arr = Array.from(prev);
          arr.pop();
          return arr.join('');
        });
      }
      return;
    }

    if (rawKey === 'Enter') {
      if (language === 'mongolian') {
        const pendingConv = mnPendingVowel ? hangul2SetToMongolian(mnPendingVowel) : '';
        const out = pendingConv && mnUpperNext ? pendingConv[0].toUpperCase() + pendingConv.slice(1) : pendingConv;
        setCommittedText((prev) => prev + out + '\n');
        setMnPendingVowel(null);
        setMnUpperNext(false);
        setMnShadowTwoSet(createInitial2SetState());
        setMnWordLen(0);
        return;
      }
      if (candidates.length > 0) {
        setCommittedText((prev) => prev + candidates[0] + '\n');
      } else {
        setCommittedText((prev) => prev + livePreview + '\n');
      }
      setTwoSet(createInitial2SetState());
      setZhTones([]);
      setActiveTone(0);
      return;
    }

    if (rawKey === ' ') {
      if (language === 'mongolian') {
        const pendingConv = mnPendingVowel ? hangul2SetToMongolian(mnPendingVowel) : '';
        const out = pendingConv && mnUpperNext ? pendingConv[0].toUpperCase() + pendingConv.slice(1) : pendingConv;
        setCommittedText((prev) => prev + out + ' ');
        setMnPendingVowel(null);
        setMnUpperNext(false);
        setMnShadowTwoSet(createInitial2SetState());
        setMnWordLen(0);
        return;
      }
      if (hangulBuffer.length > 0) {
        if (candidates.length > 0) {
          selectCandidate(candidates[0]);
        } else {
          setCommittedText((prev) => prev + livePreview);
          setTwoSet(createInitial2SetState());
          setZhTones([]);
          setActiveTone(0);
        }
      } else {
        setCommittedText((prev) => prev + ' ');
      }
      return;
    }

    if (rawKey === '`') {
      if (language === 'mongolian') setMnUpperNext((u) => !u);
      return;
    }

    // Chinese tone digits 1..5 or candidate selection 1..9
    if (/^[1-9]$/.test(rawKey)) {
      const n = Number(rawKey);
      if (language === 'chinese' && hangulBuffer && tonePolicy === 't1_cycle' && n <= 5 && shift) {
        setActiveTone(n as ToneValue);
        setPcToneCount((c) => c + 1);
        return;
      }
      if (candidates[n - 1]) {
        selectCandidate(candidates[n - 1]);
        return;
      }
      if (language === 'chinese' && hangulBuffer && tonePolicy === 't1_cycle' && n <= 5) {
        setActiveTone(n as ToneValue);
        setPcToneCount((c) => c + 1);
        return;
      }
      setCommittedText((prev) => prev + rawKey);
      return;
    }

    const mappedKey = shift ? rawKey.toUpperCase() : rawKey.toLowerCase();
    const jamo = DUBEOLSIK_KEY_MAP[mappedKey];
    if (jamo) {
      if (language === 'mongolian') {
        const applyCap = (s: string, cap: boolean) => (cap && s.length > 0 ? s[0].toUpperCase() + s.slice(1) : s);
        let emitOut = '';
        let nextUpper = mnUpperNext;
        let nextPending: 'ㅗ' | 'ㅜ' | null = mnPendingVowel;

        if (nextPending === 'ㅗ' && jamo === 'ㅣ') {
          emitOut += applyCap(hangul2SetToMongolian('ㅚ'), nextUpper);
          nextPending = null;
          nextUpper = false;
        } else if (nextPending === 'ㅜ' && jamo === 'ㅣ') {
          emitOut += applyCap(hangul2SetToMongolian('ㅟ'), nextUpper);
          nextPending = null;
          nextUpper = false;
        } else {
          if (nextPending) {
            emitOut += applyCap(hangul2SetToMongolian(nextPending), nextUpper);
            nextPending = null;
            nextUpper = false;
          }
          if (jamo === 'ㅗ' || jamo === 'ㅜ') {
            nextPending = jamo;
          } else {
            emitOut += applyCap(hangul2SetToMongolian(jamo), nextUpper);
            nextUpper = false;
          }
        }
        if (emitOut) {
          setCommittedText((prev) => prev + emitOut);
          setMnWordLen((n) => n + Array.from(emitOut).length);
        }
        setMnShadowTwoSet((s) => handle2SetJamo(s, jamo));
        setMnPendingVowel(nextPending);
        setMnUpperNext(nextUpper);
        return;
      }

      const prevLen = get2SetFullText(twoSet).length;
      const nextState = handle2SetJamo(twoSet, jamo);
      const nextLen = get2SetFullText(nextState).length;
      if (prevLen > 0 && nextLen > prevLen) {
        setZhTones((prev) => [...prev, activeTone]);
        setActiveTone(0);
      }
      setTwoSet(nextState);
      return;
    }

    // Punctuation pass-through
    if (/^[.,!?;:'"()\-]$/.test(rawKey)) {
      if (language === 'mongolian') {
        const pendingConv = mnPendingVowel ? hangul2SetToMongolian(mnPendingVowel) : '';
        const out = pendingConv && mnUpperNext ? pendingConv[0].toUpperCase() + pendingConv.slice(1) : pendingConv;
        setCommittedText((prev) => prev + out + rawKey);
        setMnPendingVowel(null);
        setMnUpperNext(false);
        setMnShadowTwoSet(createInitial2SetState());
        setMnWordLen(0);
        return;
      }
      if (hangulBuffer) {
        const prefix = candidates[0] || livePreview;
        setCommittedText((prev) => prev + prefix + rawKey);
        setTwoSet(createInitial2SetState());
        setZhTones([]);
        setActiveTone(0);
      } else {
        setCommittedText((prev) => prev + rawKey);
      }
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'Backspace' || e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      processPhysicalKey(e.key, e.shiftKey);
      return;
    }
    const physical = CODE_TO_KEY[e.code];
    if (physical) {
      e.preventDefault();
      processPhysicalKey(physical, e.shiftKey);
      return;
    }
    if (/^[0-9.,!?;:'"()\-]$/.test(e.key)) {
      e.preventDefault();
      processPhysicalKey(e.key, e.shiftKey);
    }
  };

  const pcBenchmark = useMemo(
    () => benchmarkPcScript(currentScript.text, language, tonePolicy),
    [currentScript.text, language, tonePolicy]
  );

  return (
    <div className="max-w-7xl mx-auto grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_340px] gap-5">
      <main className="min-w-0 space-y-4">
        {/* Controls Header */}
        <section className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-wrap items-center gap-3 justify-between">
          <div className="flex flex-wrap gap-2">
            {(['japanese', 'chinese', 'mongolian'] as const).map((lang) => (
              <button
                key={lang}
                type="button"
                onClick={() => setLanguage(lang)}
                className={`px-3 py-1.5 rounded-lg text-sm font-semibold ${
                  language === lang ? 'bg-emerald-700 text-white' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
              >
                {lang === 'japanese' ? '🇯🇵 한→일 2벌식' : lang === 'chinese' ? '🇨🇳 한→중 2벌식' : '🇲🇳 한→몽 2벌식'}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 text-xs">
            <button
              type="button"
              onClick={() => setViewMode('chat')}
              className={`px-2.5 py-1.5 rounded border ${viewMode === 'chat' ? 'bg-sky-700 border-sky-500 text-white' : 'bg-slate-800 border-slate-700'}`}
            >
              💬 채팅 입력
            </button>
            <button
              type="button"
              onClick={() => setViewMode('document')}
              className={`px-2.5 py-1.5 rounded border ${viewMode === 'document' ? 'bg-amber-700 border-amber-500 text-white' : 'bg-slate-800 border-slate-700'}`}
            >
              📝 문서 작성
            </button>
            {language === 'chinese' && (
              <select
                value={tonePolicy}
                onChange={(e) => setTonePolicy(e.target.value as TonePolicy)}
                className="bg-slate-800 rounded px-2 py-1.5"
              >
                <option value="t1_cycle">성조 숫자 (Shift+1~5)</option>
                <option value="omit">성조 생략</option>
              </select>
            )}
          </div>
        </section>

        {/* Interactive PC Hardware Keyboard Capture Pad */}
        <section
          ref={padRef}
          tabIndex={0}
          onKeyDown={handleKeyDown}
          onClick={() => padRef.current?.focus()}
          className={`rounded-xl border-2 border-emerald-700/60 focus:border-emerald-400 focus:outline-none p-4 transition-colors cursor-text ${
            viewMode === 'document' ? 'bg-[#FAF8F2] text-slate-900' : 'bg-slate-900 text-slate-100'
          }`}
        >
          <div className="flex items-center justify-between text-xs mb-2 pb-2 border-b border-slate-700/30">
            <span className="font-semibold">
              여기를 클릭하고 PC 키보드로 바로 두벌식 타이핑하세요 (OS 한/영 IME 자동 우회)
            </span>
            <div className="flex items-center gap-2">
              <span className="font-mono opacity-75">실제 타건: {manualKeyCount}타</span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  resetTyping();
                }}
                className="px-2 py-0.5 rounded bg-slate-700 text-white text-xs"
              >
                초기화
              </button>
            </div>
          </div>

          <div className="text-xs opacity-75 mb-2">
            목표 대본: <strong className="opacity-100">{currentScript.text}</strong>
          </div>

          <div className="min-h-24 p-3 rounded-lg border border-slate-700/30 bg-black/10 whitespace-pre-wrap break-words text-sm leading-relaxed font-sans">
            <span>{committedText}</span>
            {livePreview && (
              <span className="underline decoration-2 decoration-amber-500 bg-amber-400/20 px-1 rounded font-bold">
                {livePreview}
              </span>
            )}
            <span className="inline-block w-1.5 h-4 bg-emerald-400 animate-pulse ml-0.5 align-middle" />
          </div>

          {/* Live Candidate Strip */}
          <div className="mt-3 flex flex-wrap items-center gap-1.5 min-h-8">
            <span className="text-xs opacity-70 mr-1">변환 후보 (숫자 1~9 또는 Space):</span>
            {candidates.map((cand, idx) => (
              <button
                key={`${cand}-${idx}`}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  selectCandidate(cand);
                }}
                className={`px-2.5 py-1 rounded text-xs border ${
                  idx === 0
                    ? 'bg-emerald-600 text-white border-emerald-500 font-bold'
                    : 'bg-slate-800 text-slate-200 border-slate-600 hover:bg-slate-700'
                }`}
              >
                <span className="opacity-70 mr-1">{idx + 1}.</span>
                {cand}
              </button>
            ))}
            {language === 'mongolian' && (
              <span className="text-xs text-sky-400">
                ` 키: 다음 글자 대문자 ({mnUpperNext ? 'ON' : 'OFF'})
              </span>
            )}
          </div>
        </section>

        {/* Visual On-Screen 2-Set Keyboard Map */}
        <section className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-2 select-none">
          <div className="text-xs text-slate-400 flex justify-between">
            <span>한글 2벌식 물리 배열 (클릭 입력도 가능)</span>
            <span>Shift: ㅃㅉㄸㄲㅆㅒㅖ (몽골어: ㅃ=ф, ㅉ=з, ㄸ=ц, ㄲ=р, ㅆ=ш, ㅒ=щ, ㅖ=ъ)</span>
          </div>
          {KEYBOARD_ROWS.map((row, rIdx) => (
            <div key={rIdx} className="flex justify-center gap-1.5" style={{ paddingLeft: rIdx * 16 }}>
              {row.map((k) => {
                const jamo = DUBEOLSIK_KEY_MAP[k];
                const isHit = activeKeyVisual === k;
                return (
                  <button
                    key={k}
                    type="button"
                    onClick={() => processPhysicalKey(k, false)}
                    className={`w-12 h-11 rounded-lg border flex flex-col items-center justify-center text-xs transition-all ${
                      isHit
                        ? 'bg-emerald-500 text-white border-emerald-300 scale-95'
                        : 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-100'
                    }`}
                  >
                    <span className="text-[9px] text-slate-400 uppercase">{k}</span>
                    <span className="font-bold text-sm leading-none">{jamo}</span>
                    {language === 'mongolian' && (
                      <span className="text-[9px] text-sky-400 leading-none">{MN_2SET_HINT[k]}</span>
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </section>
      </main>

      {/* Right Sidebar: PC 2-Set vs Native PC Benchmark Comparison */}
      <aside className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-4 self-start">
        <h2 className="font-bold text-base">PC 2벌식 대 현지 PC 자판 (M4)</h2>

        <label className="block text-xs">
          비교 대본 선택
          <select
            value={scriptId}
            onChange={(e) => {
              const s = scripts.find((x) => x.id === e.target.value);
              if (s) {
                setScriptId(s.id);
                setViewMode(s.viewMode);
                resetTyping();
              }
            }}
            className="w-full bg-slate-800 rounded p-2 text-xs mt-1"
          >
            {scripts.map((s) => (
              <option key={s.id} value={s.id}>{s.title}</option>
            ))}
          </select>
        </label>

        {[
          { title: '한글 2벌식 다국어 변환', res: pcBenchmark.dubeolsik },
          {
            title:
              language === 'japanese'
                ? '일본어 로마자 QWERTY'
                : language === 'chinese'
                ? '중국어 QWERTY 병음'
                : '몽골어 PC 키릴 (MNS 4334)',
            res: pcBenchmark.native,
          },
        ].map(({ title, res }) => (
          <section key={title} className="border-t border-slate-700 pt-3 text-xs space-y-1">
            <div className="flex justify-between items-center">
              <h3 className="font-semibold text-sm">{title}</h3>
              <span className={res.exactMatch ? 'text-emerald-400 font-bold' : 'text-rose-400'}>
                {res.exactMatch ? '100% 일치' : res.failure || '불일치'}
              </span>
            </div>
            <dl className="grid grid-cols-2 gap-1">
              <dt className="text-slate-400">총 키 조작</dt>
              <dd className="font-mono">{res.actions}타</dd>
              <dt className="text-slate-400">KSPC</dt>
              <dd className="font-mono text-amber-300 font-bold">{res.summary.kspc.toFixed(2)}</dd>
              <dt className="text-slate-400">손가락 이동거리</dt>
              <dd className="font-mono text-sky-300 font-bold">{res.summary.totalDistanceMm.toFixed(1)} mm</dd>
              <dt className="text-slate-400">Fitts 예측 시간</dt>
              <dd className="font-mono">{(res.summary.fittsTimeMs / 1000).toFixed(2)} 초</dd>
              <dt className="text-slate-400">후보 선택 횟수</dt>
              <dd className="font-mono">{res.summary.candidateSelections}회</dd>
            </dl>
          </section>
        ))}

        <div className="border-t border-slate-700 pt-3 text-[11px] text-slate-400 space-y-2">
          <button
            type="button"
            onClick={async () => {
              if (!getTelemetryStatus().optIn) {
                setTelNotice('먼저 상단 [📊 연구통계 OFF → ON] 버튼을 눌러 통계 전송에 동의해 주세요.');
                return;
              }
              const outChars = Array.from(committedText).length;
              const durationMs = Math.round(pcTimingRef.current.activeMs);
              if (manualKeyCount < 2 || outChars < 1 || durationMs < 1) {
                setTelNotice('먼저 위 입력창에서 PC 키보드로 2타 이상(1글자 이상) 직접 입력해 주세요.');
                return;
              }
              const sig = `${currentScript.id}:${manualKeyCount}:${outChars}`;
              if (submittedPcSigRef.current === sig) {
                setTelNotice('이미 현재 입력 세션의 통계가 제출되었습니다.');
                return;
              }
              const prevSig = submittedPcSigRef.current;
              submittedPcSigRef.current = sig;
              const r = await submitTelemetrySession({
                language: language === 'japanese' ? 'ja' : language === 'chinese' ? 'zh' : 'mn',
                scriptId: sanitizeScriptId(currentScript.id),
                inputMethod: 'dubeolsik_2set',
                conditionMode: language === 'chinese' ? (tonePolicy === 't1_cycle' ? 't1_cycle' : 'omit') : 'free',
                keystrokes: manualKeyCount,
                outputChars: outChars,
                activeDurationMs: durationMs,
                backspaceCount: pcBackspaceCount,
                candidateSelectCount: pcCandidateCount,
                toneCycleCount: pcToneCount,
                distanceMmTenths: 0,
                exactMatch: committedText === currentScript.text,
              });
              if (!r.queued) {
                submittedPcSigRef.current = prevSig;
              }
              setTelNotice(
                r.sent
                  ? `PC 2벌식 실측 통계 전송 완료 (누적 ${r.status.sentCount}건 · 대화 내용 0%)`
                  : r.status.lastError
                  ? `전송 대기 중(${r.status.pendingCount}건): ${r.status.lastError}`
                  : `오프라인 큐 대기 중(${r.status.pendingCount}건 · 대화 내용 0%)`
              );
            }}
            className="w-full bg-emerald-700 hover:bg-emerald-600 rounded py-2 text-xs font-semibold text-white"
          >
            📊 PC 2벌식 실측 통계 전송 (대화 0%)
          </button>
          {telNotice && <p className="text-emerald-300">{telNotice}</p>}
          <p className="font-semibold text-slate-200">독립 Windows 시스템 IME 배포</p>
          <p>
            메모장·Word·카카오톡·브라우저 등 모든 Windows 앱에서 한글 2벌식으로 일·중·몽을 직접 입력할 수 있는
            독립 설치형 앱(<code className="text-emerald-300">Hangeul2SetIME</code>)과 동일한 규칙·사전을 공유합니다.
          </p>
        </div>
      </aside>
    </div>
  );
};
