// Standard 35-Letter Dense Mobile Mongolian Cyrillic Keyboard (12 columns across 64mm -> tight targets)

import React, { useState } from 'react';
import { Delete, CornerDownLeft } from 'lucide-react';
import { soundManager } from '../utils/audio';
import type { MultilingualAction } from '../multilingual/types';

interface MongolianCyrillicKeyboardProps {
  replayAction?: MultilingualAction;
  shiftActive: boolean;
  candidates: string[];
  onCharPress: (ch: string) => void;
  onShiftToggle: () => void;
  onSelectCandidate: (word: string) => void;
  onBackspace: () => void;
  onSpace: () => void;
  onEnter: () => void;
  onSymbolPress: (sym: string) => void;
}

const ROW_0 = ['ф', 'ц', 'у', 'ж', 'э', 'н', 'г', 'ш', 'ү', 'з', 'к', 'ъ'];
const ROW_1 = ['й', 'ы', 'б', 'ө', 'а', 'х', 'р', 'о', 'л', 'д', 'п', 'е'];
const ROW_2_LETTERS = ['я', 'ч', 'ё', 'с', 'м', 'и', 'т', 'ь', 'в', 'ю'];

export const MongolianCyrillicKeyboard: React.FC<MongolianCyrillicKeyboardProps> = ({
  replayAction,
  shiftActive,
  candidates,
  onCharPress,
  onShiftToggle,
  onSelectCandidate,
  onBackspace,
  onSpace,
  onEnter,
  onSymbolPress,
}) => {
  const [manualActive, setManualActive] = useState<string | null>(null);
  const active = replayAction ? `${replayAction.kind}:${replayAction.key.toLowerCase()}` : manualActive;

  const tap = (token: string, fn: () => void, snd: 'standard' | 'space' | 'delete' | 'action' = 'standard') => {
    setManualActive(token);
    soundManager.playKeyClick(snd);
    fn();
    setTimeout(() => setManualActive(null), 120);
  };

  const renderLetter = (ch: string) => {
    const label = shiftActive ? ch.toUpperCase() : ch;
    const isHit = active === `char:${ch}`;
    return (
      <button
        key={ch}
        type="button"
        onClick={() => tap(`char:${ch}`, () => onCharPress(ch))}
        className={`h-10 rounded text-[13px] font-semibold flex items-center justify-center border transition-all active:scale-95 ${
          isHit
            ? 'bg-sky-400 text-white border-sky-600 ring-1 ring-sky-300'
            : 'bg-white text-slate-900 border-slate-300 hover:bg-slate-50 shadow-[0_1px_1px_rgba(0,0,0,0.12)]'
        }`}
      >
        {label}
      </button>
    );
  };

  return (
    <div id="mongolian-35key-keyboard-root" className="w-full bg-[#E5E8EB] p-1.5 select-none border-t border-slate-300 shadow-sm">
      {/* Candidate Bar */}
      <div className="h-7 mb-1.5 flex items-center gap-1 overflow-x-auto scrollbar-none px-1.5 bg-[#F4F6F8] rounded-md border border-slate-300">
        {candidates.length > 0 ? (
          candidates.map((word) => (
            <button
              key={word}
              type="button"
              onClick={() => tap(`candidate:${word.toLowerCase()}`, () => onSelectCandidate(word), 'action')}
              className="px-2 py-0.5 text-[11px] bg-white border border-slate-300 rounded text-slate-800 hover:bg-sky-50 shrink-0"
            >
              {word}
            </button>
          ))
        ) : (
          <span className="text-[10px] text-slate-500 italic">몽골 표준 35키 키릴 배열 (모바일 밀집 자판)</span>
        )}
      </div>

      <div className="flex flex-col gap-1">
        {/* Row 0: 12 keys */}
        <div className="grid grid-cols-12 gap-0.5">{ROW_0.map(renderLetter)}</div>

        {/* Row 1: 12 keys */}
        <div className="grid grid-cols-12 gap-0.5">{ROW_1.map(renderLetter)}</div>

        {/* Row 2: Shift + 10 letters + Backspace = 12 keys */}
        <div className="grid grid-cols-12 gap-0.5">
          <button
            type="button"
            onClick={() => tap('shift:shift', onShiftToggle, 'action')}
            className={`h-10 rounded text-xs font-bold flex items-center justify-center border ${
              shiftActive || active === 'shift:shift'
                ? 'bg-sky-600 text-white border-sky-700'
                : 'bg-[#CFD5DB] text-slate-700 border-slate-300 hover:bg-[#C2C9D0]'
            }`}
          >
            ⇧
          </button>
          {ROW_2_LETTERS.map(renderLetter)}
          <button
            type="button"
            onClick={() => tap('backspace:backspace', onBackspace, 'delete')}
            className={`h-10 rounded flex items-center justify-center border ${
              active === 'backspace:backspace'
                ? 'bg-rose-400 text-white border-rose-500'
                : 'bg-[#CFD5DB] text-slate-700 border-slate-300 hover:bg-[#C2C9D0]'
            }`}
          >
            <Delete className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Row 3: щ + , + Space + . / ? + Enter */}
        <div className="grid grid-cols-12 gap-0.5">
          <div className="col-span-1 grid">{renderLetter('щ')}</div>
          <button
            type="button"
            onClick={() => tap('symbol:,', () => onSymbolPress(','), 'space')}
            className="col-span-1 h-10 rounded bg-[#CFD5DB] hover:bg-[#C2C9D0] text-slate-800 font-bold text-xs"
          >
            ,
          </button>
          <button
            type="button"
            onClick={() => tap('space:space', onSpace, 'space')}
            className={`col-span-7 h-10 rounded font-medium text-xs border ${
              active === 'space:space'
                ? 'bg-sky-400 text-white border-sky-500'
                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
            }`}
          >
            Зай (Space)
          </button>
          <button
            type="button"
            onClick={() => tap('symbol:.', () => onSymbolPress('.'), 'space')}
            className="col-span-1 h-10 rounded bg-[#CFD5DB] hover:bg-[#C2C9D0] text-slate-800 font-bold text-xs"
          >
            .
          </button>
          <button
            type="button"
            onClick={() => tap('lineEnd:\n', onEnter, 'action')}
            className={`col-span-2 h-10 rounded flex items-center justify-center ${
              active === 'lineEnd:\n' ? 'bg-emerald-500 text-white' : 'bg-[#CFD5DB] text-slate-700 hover:bg-[#C2C9D0]'
            }`}
          >
            <CornerDownLeft className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
