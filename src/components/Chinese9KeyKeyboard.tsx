// Chinese standard 9-Key (T9) Pinyin mobile keyboard with Syllable Rail and Hanzi Candidate Bar

import React, { useState } from 'react';
import { Delete, CornerDownLeft, Sparkles } from 'lucide-react';
import { soundManager } from '../utils/audio';
import type { MultilingualAction, ToneValue } from '../multilingual/types';

interface Chinese9KeyKeyboardProps {
  replayAction?: MultilingualAction;
  syllableRail: string[];
  candidates: string[];
  activeTone?: ToneValue;
  onDigitPress: (digit: string) => void;
  onSelectSyllable: (syllable: string) => void;
  onSelectCandidate: (hanzi: string) => void;
  onToneCycle?: () => void;
  onBackspace: () => void;
  onSpace: () => void;
  onEnter: () => void;
  onSymbolPress: (sym: string) => void;
}

const T9_KEYS: { digit: string; letters: string }[] = [
  { digit: '2', letters: 'ABC' },
  { digit: '3', letters: 'DEF' },
  { digit: '4', letters: 'GHI' },
  { digit: '5', letters: 'JKL' },
  { digit: '6', letters: 'MNO' },
  { digit: '7', letters: 'PQRS' },
  { digit: '8', letters: 'TUV' },
  { digit: '9', letters: 'WXYZ' },
];

export const Chinese9KeyKeyboard: React.FC<Chinese9KeyKeyboardProps> = ({
  replayAction,
  syllableRail,
  candidates,
  activeTone = 0,
  onDigitPress,
  onSelectSyllable,
  onSelectCandidate,
  onToneCycle,
  onBackspace,
  onSpace,
  onEnter,
  onSymbolPress,
}) => {
  const [manualActive, setManualActive] = useState<string | null>(null);
  const active = replayAction ? `${replayAction.kind}:${replayAction.key}` : manualActive;

  const tap = (token: string, fn: () => void, snd: 'standard' | 'space' | 'delete' | 'action' = 'standard') => {
    setManualActive(token);
    soundManager.playKeyClick(snd);
    fn();
    setTimeout(() => setManualActive(null), 120);
  };

  const renderDigit = (d: string, letters: string) => {
    const isHit = active === `digit:${d}`;
    return (
      <button
        key={d}
        type="button"
        onClick={() => tap(`digit:${d}`, () => onDigitPress(d))}
        className={`h-10 rounded-lg flex flex-col items-center justify-center border transition-all active:scale-95 shadow-[0_1px_1px_rgba(0,0,0,0.12)] ${
          isHit ? 'bg-emerald-100 border-emerald-400 ring-2 ring-emerald-400 text-emerald-950' : 'bg-white border-slate-200 text-slate-900 hover:bg-slate-50'
        }`}
      >
        <span className="text-sm font-bold leading-none">{letters}</span>
        <span className="text-[9px] text-slate-400 font-mono leading-none mt-0.5">{d}</span>
      </button>
    );
  };

  return (
    <div id="chinese-9key-keyboard-root" className="w-full bg-[#E5E8EB] p-2 select-none border-t border-slate-300 shadow-sm">
      {/* 1. T9 Syllable Disambiguation Rail */}
      <div className="h-6 mb-1 flex items-center gap-1 overflow-x-auto scrollbar-none px-1 bg-slate-200/70 rounded text-[11px]">
        <span className="text-[9px] text-slate-500 font-semibold shrink-0 px-1">음절:</span>
        {syllableRail.length > 0 ? (
          syllableRail.map((syl) => (
            <button
              key={syl}
              type="button"
              onClick={() => tap(`syllable:${syl}`, () => onSelectSyllable(syl), 'action')}
              className={`px-2 py-0.5 rounded font-mono text-[11px] shrink-0 border ${
                active === `syllable:${syl}`
                  ? 'bg-emerald-500 text-white border-emerald-600'
                  : 'bg-white text-slate-800 border-slate-300 hover:bg-emerald-50'
              }`}
            >
              {syl}
            </button>
          ))
        ) : (
          <span className="text-[10px] text-slate-500 italic">9키 숫자 조합 시 병음 음절 표시</span>
        )}
      </div>

      {/* 2. Hanzi Candidate Bar */}
      <div className="h-8 mb-2 flex items-center gap-1.5 overflow-x-auto scrollbar-none px-1.5 bg-[#F4F6F8] rounded-lg border border-slate-300 shadow-inner">
        {candidates.length > 0 ? (
          candidates.map((hz, idx) => (
            <button
              key={`${hz}-${idx}`}
              type="button"
              onClick={() => tap(`candidate:${hz}`, () => onSelectCandidate(hz), 'action')}
              className={`px-3 py-1 text-xs rounded-md whitespace-nowrap shrink-0 border shadow-xs ${
                idx === 0 || active === `candidate:${hz}`
                  ? 'bg-emerald-100 border-emerald-400 text-emerald-950 font-bold'
                  : 'bg-white border-slate-300 text-slate-800 hover:bg-slate-50'
              }`}
            >
              {hz}
            </button>
          ))
        ) : (
          <span className="text-[10px] text-slate-500 italic flex items-center gap-1">
            <Sparkles className="w-2.5 h-2.5 text-emerald-500" />
            중국 표준 9키 병음 (한자 후보)
          </span>
        )}
      </div>

      {/* 3. 4x4 T9 Grid */}
      <div className="flex flex-col gap-1.5">
        <div className="grid grid-cols-4 gap-1.5">
          <button
            type="button"
            onClick={() => tap('symbol:，', () => onSymbolPress('，'), 'space')}
            className="h-10 rounded-lg bg-[#CFD5DB] hover:bg-[#C2C9D0] text-slate-700 font-bold text-xs flex flex-col items-center justify-center shadow-[0_1px_1px_rgba(0,0,0,0.1)]"
          >
            <span>，。</span>
            <span className="text-[8px] font-mono text-slate-500">1</span>
          </button>
          {renderDigit(T9_KEYS[0].digit, T9_KEYS[0].letters)}
          {renderDigit(T9_KEYS[1].digit, T9_KEYS[1].letters)}
          <button
            type="button"
            onClick={() => tap('backspace:backspace', onBackspace, 'delete')}
            className={`h-10 rounded-lg flex items-center justify-center shadow-[0_1px_1px_rgba(0,0,0,0.1)] ${
              active === 'backspace:backspace' ? 'bg-rose-400 text-white' : 'bg-[#CFD5DB] text-slate-700 hover:bg-[#C2C9D0]'
            }`}
          >
            <Delete className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-4 gap-1.5">
          {renderDigit(T9_KEYS[2].digit, T9_KEYS[2].letters)}
          {renderDigit(T9_KEYS[3].digit, T9_KEYS[3].letters)}
          {renderDigit(T9_KEYS[4].digit, T9_KEYS[4].letters)}
          <button
            type="button"
            onClick={() => tap('lineEnd:\n', onEnter, 'action')}
            className={`h-10 rounded-lg flex items-center justify-center shadow-[0_1px_1px_rgba(0,0,0,0.1)] ${
              active === 'lineEnd:\n' ? 'bg-emerald-500 text-white' : 'bg-[#CFD5DB] text-slate-700 hover:bg-[#C2C9D0]'
            }`}
          >
            <CornerDownLeft className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-4 gap-1.5">
          {renderDigit(T9_KEYS[5].digit, T9_KEYS[5].letters)}
          {renderDigit(T9_KEYS[6].digit, T9_KEYS[6].letters)}
          {renderDigit(T9_KEYS[7].digit, T9_KEYS[7].letters)}
          <button
            type="button"
            onClick={() => tap('space:space', onSpace, 'space')}
            className={`h-10 rounded-lg font-semibold text-xs flex items-center justify-center shadow-[0_1px_1px_rgba(0,0,0,0.1)] ${
              active === 'space:space' ? 'bg-sky-400 text-white' : 'bg-[#CFD5DB] text-slate-700 hover:bg-[#C2C9D0]'
            }`}
          >
            分词/␣
          </button>
        </div>

        <div className="grid grid-cols-4 gap-1.5">
          <button
            type="button"
            onClick={() => tap('symbol:？', () => onSymbolPress('？'), 'standard')}
            className="h-10 rounded-lg bg-[#CFD5DB] hover:bg-[#C2C9D0] text-slate-700 font-semibold text-xs"
          >
            ？！
          </button>
          <button
            type="button"
            onClick={() => tap('symbol:0', () => onSymbolPress('0'), 'standard')}
            className="h-10 rounded-lg bg-white hover:bg-slate-50 text-slate-800 border border-slate-200 font-semibold text-xs"
          >
            0
          </button>
          <button
            type="button"
            onClick={() => tap('toneCycle:toneCycle', () => onToneCycle?.(), 'action')}
            className={`h-10 rounded-lg font-semibold text-xs border ${
              activeTone > 0
                ? 'bg-amber-200 border-amber-400 text-amber-950 font-bold'
                : 'bg-[#CFD5DB] border-slate-300 text-slate-700 hover:bg-[#C2C9D0]'
            }`}
          >
            {activeTone > 0 ? `声调 ${activeTone}` : '声调 1-4'}
          </button>
          <button
            type="button"
            onClick={() => tap('symbol:。', () => onSymbolPress('。'), 'action')}
            className="h-10 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs"
          >
            。
          </button>
        </div>
      </div>
    </div>
  );
};
