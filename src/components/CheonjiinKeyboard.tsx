import { replayKey, type Action } from '../experiment/engine';
import React, { useState } from 'react';
import { Delete, CornerDownLeft, ChevronDown, ChevronUp, Sparkles, Smile, ArrowRightLeft, Check } from 'lucide-react';
import { soundManager } from '../utils/audio';
import { CandidateOption } from '../types';
import type { ToneValue } from '../multilingual/types';

interface CheonjiinKeyboardProps {
  replayAction?: Action | { kind: string; key: string };
  languageMode?: 'japanese' | 'chinese' | 'mongolian';
  activeTone?: ToneValue;
  onToneCycle?: () => void;
  onToneNeutral?: () => void;
  onToneClear?: () => void;
  shiftActive?: boolean;
  onShiftToggle?: () => void;
  subLabels?: Record<string, string>;
  onConsonantPress: (groupKey: string, coords?: { x: number; y: number }) => void;
  onVowelPress: (vowel: 'ㅣ' | 'ㆍ' | 'ㅡ', coords?: { x: number; y: number }) => void;
  onBackspace: (coords?: { x: number; y: number }) => void;
  onSpace: (coords?: { x: number; y: number }) => void;
  onEnter: (coords?: { x: number; y: number }) => void;
  onCommit?: () => void;
  onSymbolPress?: (sym: string) => void;
  candidates?: (string | CandidateOption)[];
  onSelectCandidate?: (candidate: string) => void;
}

function resolveActiveKey(replayAction?: Action | { kind: string; key: string }): string | null {
  if (!replayAction) return null;
  if ('physical' in replayAction || ['consonant', 'vowel', 'flick', 'modifier', 'next', 'space', 'symbol', 'candidate', 'backspace', 'commit', 'lineEnd'].includes(replayAction.kind)) {
    try {
      return replayKey(replayAction as Action);
    } catch {
      // fall through for multilingual actions
    }
  }
  return replayAction.key || replayAction.kind;
}

export const CheonjiinKeyboard: React.FC<CheonjiinKeyboardProps> = ({
  replayAction,
  languageMode = 'japanese',
  activeTone = 0,
  onToneCycle,
  onToneNeutral,
  onToneClear,
  shiftActive = false,
  onShiftToggle,
  subLabels,
  onConsonantPress,
  onVowelPress,
  onBackspace,
  onSpace,
  onEnter,
  onCommit,
  onSymbolPress,
  candidates = [],
  onSelectCandidate,
}) => {
  const [manualActiveKey, setActiveKey] = useState<string | null>(null);
  const activeKey = replayAction ? resolveActiveKey(replayAction) : manualActiveKey;
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  const normalizedCandidates: CandidateOption[] = candidates.map((cand) =>
    typeof cand === 'string' ? { text: cand } : cand
  );

  const getKeyCoords = (e: React.MouseEvent<HTMLButtonElement> | React.TouchEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: Math.round(rect.left + rect.width / 2),
      y: Math.round(rect.top + rect.height / 2),
    };
  };

  const handlePress = (
    keyId: string,
    action: (coords: { x: number; y: number }) => void,
    soundType: 'standard' | 'space' | 'delete' | 'action' = 'standard'
  ) => {
    return (e: React.MouseEvent<HTMLButtonElement>) => {
      e.preventDefault();
      const coords = getKeyCoords(e);
      setActiveKey(keyId);
      soundManager.playKeyClick(soundType);
      action(coords);
      setTimeout(() => setActiveKey(null), 120);
    };
  };

  const mnDefaultSubLabels: Record<string, string> = {
    'ㅣ': 'и й а я',
    'ㆍ': 'э о е ё ө',
    'ㅡ': 'ы у ю ү',
    'ㄱㅋ': 'г х к',
    'ㄴㄹ': 'н л р',
    'ㄷㅌ': 'д т',
    'ㅂㅍ': 'б в п ф',
    'ㅅㅎ': 'с ш щ',
    'ㅈㅊ': 'ж з ц ч',
    'ㅇㅁ': 'м ь ъ',
  };

  const effectiveSubs = languageMode === 'mongolian' ? (subLabels ?? mnDefaultSubLabels) : subLabels;

  const placeholderText =
    languageMode === 'chinese'
      ? '천지인 병음 + 성조(T1) 입력 시 한자 추천'
      : languageMode === 'mongolian'
      ? '천지인 3모음(ㆍㅡㅣ) 모음조화 키릴 조합'
      : '천지인 입력 시 히라가나/한자 변환 후보 자동 추천';

  return (
    <div
      id="cheonjiin-keyboard-root"
      className="w-full bg-[#E5E8EB] p-2 select-none border-t border-slate-300 shadow-sm"
    >
      {/* 1. Quick Toolbar */}
      {onCommit && (
        <button
          id="btn-cheonjiin-commit"
          aria-label="천지인 같은 줄 확정"
          type="button"
          onClick={handlePress('commit', onCommit, 'action')}
          className={`w-full mb-1 rounded text-xs py-1 ${
            activeKey === 'commit' ? 'bg-emerald-500 text-white ring-2 ring-emerald-400' : 'bg-white text-slate-700'
          }`}
        >
          확정 · 같은 줄
        </button>
      )}
      <div className="h-6 mb-1.5 flex items-center justify-between px-2 text-[11px] text-slate-600 font-medium border-b border-slate-300/80 pb-1">
        <div className="flex items-center gap-3">
          {languageMode === 'chinese' ? (
            <>
              <span className="text-[10px] font-bold text-emerald-700">
                성조: {activeTone === 0 ? '미지정' : activeTone === 5 ? '경성(·)' : `${activeTone}성`}
              </span>
              {onToneNeutral && (
                <button
                  type="button"
                  aria-label="경성 지정"
                  onClick={handlePress('toneNeutral', onToneNeutral, 'action')}
                  className={`px-1.5 py-0.5 rounded text-[10px] border ${
                    activeTone === 5 ? 'bg-amber-200 border-amber-400 text-amber-950 font-bold' : 'bg-white border-slate-300 text-slate-700'
                  }`}
                >
                  경성
                </button>
              )}
              {onToneClear && (
                <button
                  type="button"
                  aria-label="성조 해제"
                  onClick={handlePress('toneClear', onToneClear, 'action')}
                  className="px-1.5 py-0.5 rounded text-[10px] bg-white border border-slate-300 text-slate-600 hover:text-slate-900"
                >
                  해제
                </button>
              )}
            </>
          ) : (
            <>
              <button
                type="button"
                className="flex items-center gap-1 hover:text-slate-900 transition-colors"
                onClick={() => soundManager.playKeyClick('action')}
              >
                <Check className="w-3.5 h-3.5 text-slate-500" />
                <span>맞춤법</span>
              </button>
              <button
                type="button"
                className="flex items-center gap-1 hover:text-slate-900 transition-colors"
                onClick={() => soundManager.playKeyClick('action')}
              >
                <ArrowRightLeft className="w-3.5 h-3.5 text-slate-500" />
                <span>번역</span>
              </button>
            </>
          )}
        </div>
        <div className="flex items-center gap-2">
          <span className="text-slate-400 font-extrabold tracking-widest text-xs">···</span>
        </div>
      </div>

      {/* 2. Candidate Bar */}
      <div className="relative h-8 mb-2 flex items-center justify-between gap-1 px-1 bg-[#F4F6F8] rounded-lg border border-slate-300 shadow-inner">
        <button
          type="button"
          onClick={() => soundManager.playKeyClick('standard')}
          className="p-1 rounded text-slate-400 hover:text-slate-700 shrink-0"
        >
          <span className="font-bold text-xs">&lt;</span>
        </button>

        <div className="flex-1 flex items-center gap-1.5 overflow-x-auto scrollbar-none py-0.5">
          {normalizedCandidates.length > 0 ? (
            normalizedCandidates.map((cand, idx) => {
              const isPrimary = cand.isPrimary || (replayAction?.kind === 'candidate' && replayAction.key === cand.text);
              return (
                <button
                  key={`${cand.text}-${idx}`}
                  type="button"
                  onClick={() => {
                    soundManager.playKeyClick('action');
                    if (onSelectCandidate) onSelectCandidate(cand.text);
                  }}
                  className={`px-3 py-1 text-xs rounded-md whitespace-nowrap transition-all flex items-center shrink-0 border shadow-xs ${
                    isPrimary
                      ? 'bg-amber-100 text-amber-950 font-bold border-amber-300 ring-1 ring-amber-400/50'
                      : 'bg-white hover:bg-slate-50 text-slate-800 border-slate-300'
                  }`}
                >
                  <span className="font-medium">{cand.text}</span>
                </button>
              );
            })
          ) : (
            <span className="text-[10px] text-slate-500 italic px-1 flex items-center gap-1 truncate">
              <Sparkles className="w-2.5 h-2.5 text-amber-500 shrink-0" />
              <span className="truncate">{placeholderText}</span>
            </span>
          )}
        </div>

        <div className="flex items-center gap-0.5 shrink-0">
          <button
            type="button"
            className="p-1 text-slate-400 hover:text-slate-700"
            onClick={() => soundManager.playKeyClick('standard')}
          >
            <Smile className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setIsDropdownOpen(!isDropdownOpen)}
            title="변환 후보 더보기"
            className="p-1 text-slate-400 hover:text-slate-700"
          >
            {isDropdownOpen ? (
              <ChevronUp className="w-3.5 h-3.5 text-amber-600" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
          </button>
        </div>

        {isDropdownOpen && normalizedCandidates.length > 0 && (
          <div className="absolute top-9 left-0 right-0 z-50 p-2 bg-white border border-slate-300 rounded-xl shadow-2xl grid grid-cols-2 gap-1.5 max-h-40 overflow-y-auto animate-in fade-in zoom-in-95 duration-100">
            {normalizedCandidates.map((cand, idx) => (
              <button
                key={`dropdown-${cand.text}-${idx}`}
                type="button"
                onClick={() => {
                  soundManager.playKeyClick('action');
                  if (onSelectCandidate) onSelectCandidate(cand.text);
                  setIsDropdownOpen(false);
                }}
                className={`p-1.5 text-xs text-left rounded-lg transition-all border flex items-center justify-between gap-1.5 ${
                  cand.isPrimary
                    ? 'bg-amber-50 border-amber-300 text-amber-900 font-bold'
                    : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-800'
                }`}
              >
                <span className="truncate">{cand.text}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* 3. 4 Columns x 4 Rows Cheonjiin Keyboard Grid */}
      <div className="flex flex-col gap-1.5">
        {/* Row 1: ㅣ (1) | · (2) | ㅡ (3) | ⌫ */}
        <div className="grid grid-cols-4 gap-1.5">
          <button
            id="btn-cheonjiin-vowel-vert"
            type="button"
            onClick={handlePress('ㅣ', (coords) => onVowelPress('ㅣ', coords))}
            className={`h-10 rounded-lg flex flex-col items-center justify-center font-bold relative transition-all active:scale-95 shadow-[0_1px_1px_rgba(0,0,0,0.12)] border border-slate-200/50 ${
              activeKey === 'ㅣ' ? 'bg-amber-100 text-amber-900 ring-2 ring-amber-400' : 'bg-white text-slate-900 hover:bg-slate-50'
            }`}
          >
            <span className="text-xl font-bold leading-none">ㅣ</span>
            {effectiveSubs?.['ㅣ'] && <span className="text-[8px] font-normal text-sky-700 leading-none mt-0.5">{effectiveSubs['ㅣ']}</span>}
            <span className="absolute top-1 right-1.5 text-[9px] text-slate-400 font-mono">1</span>
          </button>

          <button
            id="btn-cheonjiin-vowel-dot"
            type="button"
            onClick={handlePress('ㆍ', (coords) => onVowelPress('ㆍ', coords))}
            className={`h-10 rounded-lg flex flex-col items-center justify-center font-bold relative transition-all active:scale-95 shadow-[0_1px_1px_rgba(0,0,0,0.12)] border border-slate-200/50 ${
              activeKey === 'ㆍ' ? 'bg-amber-100 text-amber-900 ring-2 ring-amber-400' : 'bg-white text-slate-900 hover:bg-slate-50'
            }`}
          >
            <span className="text-2xl font-black leading-none">·</span>
            {effectiveSubs?.['ㆍ'] && <span className="text-[8px] font-normal text-sky-700 leading-none">{effectiveSubs['ㆍ']}</span>}
            <span className="absolute top-1 right-1.5 text-[9px] text-slate-400 font-mono">2</span>
          </button>

          <button
            id="btn-cheonjiin-vowel-horiz"
            type="button"
            onClick={handlePress('ㅡ', (coords) => onVowelPress('ㅡ', coords))}
            className={`h-10 rounded-lg flex flex-col items-center justify-center font-bold relative transition-all active:scale-95 shadow-[0_1px_1px_rgba(0,0,0,0.12)] border border-slate-200/50 ${
              activeKey === 'ㅡ' ? 'bg-amber-100 text-amber-900 ring-2 ring-amber-400' : 'bg-white text-slate-900 hover:bg-slate-50'
            }`}
          >
            <span className="text-xl font-bold leading-none">ㅡ</span>
            {effectiveSubs?.['ㅡ'] && <span className="text-[8px] font-normal text-sky-700 leading-none mt-0.5">{effectiveSubs['ㅡ']}</span>}
            <span className="absolute top-1 right-1.5 text-[9px] text-slate-400 font-mono">3</span>
          </button>

          <button
            id="btn-cheonjiin-backspace"
            type="button"
            onClick={handlePress('backspace', (coords) => onBackspace(coords), 'delete')}
            className={`h-10 rounded-lg flex items-center justify-center transition-all active:scale-95 shadow-[0_1px_1px_rgba(0,0,0,0.1)] ${
              activeKey === 'backspace' ? 'bg-rose-400 text-white' : 'bg-[#CFD5DB] text-slate-700 hover:bg-[#C2C9D0]'
            }`}
          >
            <Delete className="w-5 h-5 text-slate-700" />
          </button>
        </div>

        {/* Row 2: ㄱㅋ (4) | ㄴㄹ (5) | ㄷㅌ (6) | ↵ */}
        <div className="grid grid-cols-4 gap-1.5">
          {[
            { id: 'btn-cheonjiin-consonant-gk', group: 'ㄱㅋ', label: 'ㄱ ㅋ', num: '4' },
            { id: 'btn-cheonjiin-consonant-nl', group: 'ㄴㄹ', label: 'ㄴ ㄹ', num: '5' },
            { id: 'btn-cheonjiin-consonant-dt', group: 'ㄷㅌ', label: 'ㄷ ㅌ', num: '6' },
          ].map((k) => (
            <button
              key={k.id}
              id={k.id}
              type="button"
              onClick={handlePress(k.group, (coords) => onConsonantPress(k.group, coords))}
              className={`h-10 rounded-lg flex flex-col items-center justify-center font-bold relative transition-all active:scale-95 shadow-[0_1px_1px_rgba(0,0,0,0.12)] border border-slate-200/50 ${
                activeKey === k.group ? 'bg-amber-100 text-amber-900 ring-2 ring-amber-400' : 'bg-white text-slate-900 hover:bg-slate-50'
              }`}
            >
              <span className="text-base font-bold tracking-wider leading-tight">{k.label}</span>
              {effectiveSubs?.[k.group] && <span className="text-[8.5px] font-normal text-sky-700 leading-none">{effectiveSubs[k.group]}</span>}
              <span className="absolute top-1 right-1.5 text-[9px] text-slate-400 font-mono">{k.num}</span>
            </button>
          ))}

          <button
            id="btn-cheonjiin-enter"
            aria-label="천지인 줄바꿈"
            title="줄바꿈 (LF)"
            type="button"
            onClick={handlePress('enter', (coords) => onEnter(coords), 'action')}
            className={`h-10 rounded-lg flex items-center justify-center transition-all active:scale-95 shadow-[0_1px_1px_rgba(0,0,0,0.1)] ${
              activeKey === 'enter' || activeKey === '\n' ? 'bg-emerald-500 text-white' : 'bg-[#CFD5DB] text-slate-700 hover:bg-[#C2C9D0]'
            }`}
          >
            <CornerDownLeft className="w-5 h-5 text-slate-700" />
          </button>
        </div>

        {/* Row 3: ㅂㅍ (7) | ㅅㅎ (8) | ㅈㅊ (9) | .,?! */}
        <div className="grid grid-cols-4 gap-1.5">
          {[
            { id: 'btn-cheonjiin-consonant-bp', group: 'ㅂㅍ', label: 'ㅂ ㅍ', num: '7' },
            { id: 'btn-cheonjiin-consonant-sh', group: 'ㅅㅎ', label: 'ㅅ ㅎ', num: '8' },
            { id: 'btn-cheonjiin-consonant-jc', group: 'ㅈㅊ', label: 'ㅈ ㅊ', num: '9' },
          ].map((k) => (
            <button
              key={k.id}
              id={k.id}
              type="button"
              onClick={handlePress(k.group, (coords) => onConsonantPress(k.group, coords))}
              className={`h-10 rounded-lg flex flex-col items-center justify-center font-bold relative transition-all active:scale-95 shadow-[0_1px_1px_rgba(0,0,0,0.12)] border border-slate-200/50 ${
                activeKey === k.group ? 'bg-amber-100 text-amber-900 ring-2 ring-amber-400' : 'bg-white text-slate-900 hover:bg-slate-50'
              }`}
            >
              <span className="text-base font-bold tracking-wider leading-tight">{k.label}</span>
              {effectiveSubs?.[k.group] && <span className="text-[8.5px] font-normal text-sky-700 leading-none">{effectiveSubs[k.group]}</span>}
              <span className="absolute top-1 right-1.5 text-[9px] text-slate-400 font-mono">{k.num}</span>
            </button>
          ))}

          <button
            id="btn-cheonjiin-punct"
            type="button"
            onClick={handlePress('punct', () => onSymbolPress && onSymbolPress('?'), 'space')}
            className={`h-10 rounded-lg flex items-center justify-center font-bold text-sm tracking-tight transition-all active:scale-95 shadow-[0_1px_1px_rgba(0,0,0,0.1)] ${
              activeKey === 'punct' ? 'bg-amber-100 text-amber-900' : 'bg-[#CFD5DB] text-slate-700 hover:bg-[#C2C9D0]'
            }`}
          >
            .,?!
          </button>
        </div>

        {/* Row 4: [!#1 | 한/영] | ㅇㅁ (0) | ␣ (Space) | 한자 / 성조 / Shift */}
        <div className="grid grid-cols-4 gap-1.5">
          <div className="grid grid-cols-2 gap-1">
            <button
              id="btn-cheonjiin-toggle-sym"
              type="button"
              onClick={handlePress('sym', () => onSymbolPress && onSymbolPress('!'), 'standard')}
              className="h-10 rounded-lg bg-[#CFD5DB] hover:bg-[#C2C9D0] text-slate-700 font-semibold text-[11px] flex items-center justify-center active:scale-95 shadow-[0_1px_1px_rgba(0,0,0,0.1)]"
            >
              !#1
            </button>
            <button
              id="btn-cheonjiin-toggle-lang"
              type="button"
              onClick={handlePress('lang', () => soundManager.playKeyClick('action'), 'standard')}
              className="h-10 rounded-lg bg-[#CFD5DB] hover:bg-[#C2C9D0] text-slate-700 font-semibold text-[10px] flex items-center justify-center active:scale-95 shadow-[0_1px_1px_rgba(0,0,0,0.1)]"
            >
              한/영
            </button>
          </div>

          <button
            id="btn-cheonjiin-consonant-om"
            type="button"
            onClick={handlePress('ㅇㅁ', (coords) => onConsonantPress('ㅇㅁ', coords))}
            className={`h-10 rounded-lg flex flex-col items-center justify-center font-bold relative transition-all active:scale-95 shadow-[0_1px_1px_rgba(0,0,0,0.12)] border border-slate-200/50 ${
              activeKey === 'ㅇㅁ' ? 'bg-amber-100 text-amber-900 ring-2 ring-amber-400' : 'bg-white text-slate-900 hover:bg-slate-50'
            }`}
          >
            <span className="text-base font-bold tracking-wider leading-tight">ㅇ ㅁ</span>
            {effectiveSubs?.['ㅇㅁ'] && <span className="text-[8.5px] font-normal text-sky-700 leading-none">{effectiveSubs['ㅇㅁ']}</span>}
            <span className="absolute top-1 right-1.5 text-[9px] text-slate-400 font-mono">0</span>
          </button>

          <button
            id="btn-cheonjiin-space"
            type="button"
            onClick={handlePress('space', (coords) => onSpace(coords), 'space')}
            className={`h-10 rounded-lg flex items-center justify-center transition-all active:scale-95 shadow-[0_1px_1px_rgba(0,0,0,0.1)] ${
              activeKey === 'space' ? 'bg-sky-400 text-white' : 'bg-[#CFD5DB] text-slate-700 hover:bg-[#C2C9D0]'
            }`}
          >
            <span className="inline-block w-6 h-2.5 border-b-2 border-l-2 border-r-2 border-slate-600 rounded-b-xs opacity-75" />
          </button>

          {languageMode === 'chinese' ? (
            <button
              id="btn-cheonjiin-tone"
              aria-label="성조 순환 (1→2→3→4→1)"
              type="button"
              onClick={handlePress('toneCycle', () => onToneCycle?.(), 'action')}
              className={`h-10 rounded-lg font-bold text-xs flex flex-col items-center justify-center transition-all active:scale-95 shadow-[0_1px_1px_rgba(0,0,0,0.12)] border ${
                activeKey === 'toneCycle' || replayAction?.kind === 'toneCycle'
                  ? 'bg-emerald-500 text-white border-emerald-600 ring-2 ring-emerald-400'
                  : activeTone > 0
                  ? 'bg-amber-200 text-amber-950 border-amber-400'
                  : 'bg-[#CFD5DB] hover:bg-[#C2C9D0] text-slate-800 border-slate-300'
              }`}
            >
              <span>성조</span>
              <span className="text-[9px] font-mono leading-none">
                {activeTone === 0 ? '1~4' : activeTone === 5 ? '경성' : `${activeTone}성`}
              </span>
            </button>
          ) : languageMode === 'mongolian' ? (
            <button
              id="btn-cheonjiin-shift"
              aria-label="대문자 Shift"
              type="button"
              onClick={handlePress('shift', () => onShiftToggle?.(), 'action')}
              className={`h-10 rounded-lg font-bold text-xs flex items-center justify-center transition-all active:scale-95 shadow-[0_1px_1px_rgba(0,0,0,0.12)] border ${
                shiftActive || activeKey === 'shift' || replayAction?.kind === 'shift'
                  ? 'bg-sky-500 text-white border-sky-600 ring-2 ring-sky-300'
                  : 'bg-[#CFD5DB] hover:bg-[#C2C9D0] text-slate-800 border-slate-300'
              }`}
            >
              ⇧ Shift
            </button>
          ) : (
            <button
              id="btn-cheonjiin-hanja"
              type="button"
              onClick={handlePress('hanja', () => soundManager.playKeyClick('action'), 'standard')}
              className="h-10 rounded-lg bg-[#CFD5DB] hover:bg-[#C2C9D0] text-slate-700 font-semibold text-xs flex items-center justify-center active:scale-95 shadow-[0_1px_1px_rgba(0,0,0,0.1)]"
            >
              한자
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
