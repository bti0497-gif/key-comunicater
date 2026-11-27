import { replayKey, type Action } from '../experiment/engine';
import React, { useState, useRef, useEffect } from 'react';
import {FlickPointer} from '../input/flick-pointer';
import { Delete, CornerDownLeft, Sparkles, ChevronDown, ChevronUp, Smile, ArrowRightLeft, Check } from 'lucide-react';
import {
  JAPANESE_KEYS,
  JapaneseKeyDef,
  FlickDirection,
} from '../utils/japaneseFlick';
import { soundManager } from '../utils/audio';
import { CandidateOption } from '../types';

interface JapaneseFlickKeyboardProps {
  replayAction?: Action;
  candidates?: (string | CandidateOption)[];
  onSelectCandidate: (candidate: string) => void;
  onFlickInput: (keyId: string, direction: FlickDirection, coords?: { x: number; y: number }) => void;
  onModifier: (coords?: { x: number; y: number }) => void;
  onBackspace: (coords?: { x: number; y: number }) => void;
  onSpace: (coords?: { x: number; y: number }) => void;
  onEnter: (coords?: { x: number; y: number }) => void;
  onCommit?: () => void;
  onSymbolPress?: (sym: string) => void;
}

export const JapaneseFlickKeyboard: React.FC<JapaneseFlickKeyboardProps> = ({
  replayAction,
  candidates = [],
  onSelectCandidate,
  onFlickInput,
  onModifier,
  onBackspace,
  onSpace,
  onEnter,
  onCommit,
  onSymbolPress,
}) => {
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [flickState, setFlickState] = useState<{
    keyDef: JapaneseKeyDef | null;
    activeDirection: FlickDirection;
    startX: number;
    startY: number;
    currentCoords?: { x: number; y: number };
  }>({
    keyDef: null,
    activeDirection: 'center',
    startX: 0,
    startY: 0,
  });

  const [manualActiveKey, setActiveKey] = useState<string | null>(null);
  const activeKey = replayAction ? replayKey(replayAction) : manualActiveKey;
  const containerRef = useRef<HTMLDivElement>(null);
  const gesture=useRef(new FlickPointer());
  const originCoords=useRef<{x:number;y:number}>();
  const clearPopup=()=>setFlickState({keyDef:null,activeDirection:'center',startX:0,startY:0});
  useEffect(()=>{const cancel=()=>{gesture.current.cancel();clearPopup();};window.addEventListener('blur',cancel);return()=>{window.removeEventListener('blur',cancel);gesture.current.cancel();};},[]);

  const handlePointerDown = (
    keyDef: JapaneseKeyDef,
    e: React.PointerEvent<HTMLButtonElement>
  ) => {
    if(!gesture.current.start(e.pointerId,keyDef.keyId,e.clientX,e.clientY,e.button,e.isPrimary))return;
    e.preventDefault();
    const rect = e.currentTarget.getBoundingClientRect();
    const coords = {
      x: Math.round(rect.left + rect.width / 2),
      y: Math.round(rect.top + rect.height / 2),
    };
    originCoords.current=coords;
    e.currentTarget.setPointerCapture(e.pointerId);

    setFlickState({
      keyDef,
      activeDirection: 'center',
      startX: e.clientX,
      startY: e.clientY,
      currentCoords: coords,
    });
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const dir=gesture.current.move(e.pointerId,e.clientX,e.clientY);
    if(dir!==null)setFlickState(prev=>({...prev,activeDirection:dir}));
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    const result=gesture.current.finish(e.pointerId,e.clientX,e.clientY);
    try {
      if(e.currentTarget.hasPointerCapture(e.pointerId))e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }

    if(result){soundManager.playKeyClick('standard');onFlickInput(result.keyId,result.direction,originCoords.current);}
    clearPopup();
  };

  const handlePointerCancel = (e:React.PointerEvent<HTMLButtonElement>) => {
    gesture.current.cancel(e.pointerId);clearPopup();
  };

  const handleSimpleClick = (
    keyId: string,
    action: (coords: { x: number; y: number }) => void,
    soundType: 'standard' | 'space' | 'delete' | 'action' = 'standard'
  ) => {
    return (e: React.MouseEvent<HTMLButtonElement>) => {
      e.preventDefault();
      const rect = e.currentTarget.getBoundingClientRect();
      const coords = {
        x: Math.round(rect.left + rect.width / 2),
        y: Math.round(rect.top + rect.height / 2),
      };
      setActiveKey(keyId);
      soundManager.playKeyClick(soundType);
      action(coords);
      setTimeout(() => setActiveKey(null), 120);
    };
  };

  const renderFlickKey = (kId: string, numberBadge: string) => {
    const kDef = JAPANESE_KEYS[kId];
    if (!kDef) return null;
    const isFlickingThisKey = flickState.keyDef?.keyId === kId || (replayAction?.kind === 'flick' && replayAction.key === kId);
    const activeDirection = replayAction?.kind === 'flick' ? replayAction.direction : flickState.activeDirection;

    return (
      <div key={kId} className="relative">
        {/* Radial Flower Flick Popup */}
        {isFlickingThisKey && (
          <div className="absolute -top-20 left-1/2 -translate-x-1/2 z-50 pointer-events-none w-28 h-28 flex items-center justify-center">
            <div className="relative w-24 h-24 bg-white/95 backdrop-blur-xl border-2 border-emerald-500 rounded-2xl shadow-2xl p-1 grid grid-cols-3 grid-rows-3 text-center text-xs font-bold animate-in fade-in zoom-in duration-100">
              {/* Top: Up kana */}
              <div
                className={`col-start-2 row-start-1 flex items-center justify-center rounded-md ${
                  activeDirection === 'up'
                    ? 'bg-emerald-500 text-white font-black scale-110 shadow-lg'
                    : 'text-slate-600'
                }`}
              >
                {kDef.up}
              </div>

              {/* Left: Left kana */}
              <div
                className={`col-start-1 row-start-2 flex items-center justify-center rounded-md ${
                  activeDirection === 'left'
                    ? 'bg-emerald-500 text-white font-black scale-110 shadow-lg'
                    : 'text-slate-600'
                }`}
              >
                {kDef.left}
              </div>

              {/* Center: Center kana */}
              <div
                className={`col-start-2 row-start-2 flex items-center justify-center rounded-md ${
                  activeDirection === 'center'
                    ? 'bg-emerald-500 text-white font-black scale-110 shadow-lg'
                    : 'text-emerald-700 font-extrabold'
                }`}
              >
                {kDef.center}
              </div>

              {/* Right: Right kana */}
              <div
                className={`col-start-3 row-start-2 flex items-center justify-center rounded-md ${
                  activeDirection === 'right'
                    ? 'bg-emerald-500 text-white font-black scale-110 shadow-lg'
                    : 'text-slate-600'
                }`}
              >
                {kDef.right}
              </div>

              {/* Bottom: Down kana */}
              <div
                className={`col-start-2 row-start-3 flex items-center justify-center rounded-md ${
                  activeDirection === 'down'
                    ? 'bg-emerald-500 text-white font-black scale-110 shadow-lg'
                    : 'text-slate-600'
                }`}
              >
                {kDef.down}
              </div>
            </div>
          </div>
        )}

        <button
          id={`btn-japanese-key-${kId}`}
          type="button"
          onPointerDown={(e) => handlePointerDown(kDef, e)}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerCancel}
          onLostPointerCapture={handlePointerCancel}
          className={`w-full h-10 rounded-lg flex flex-col items-center justify-center font-bold transition-all select-none touch-none shadow-[0_1px_1px_rgba(0,0,0,0.12)] border border-slate-200/50 relative ${
            isFlickingThisKey
              ? 'bg-emerald-100 text-emerald-900 ring-2 ring-emerald-500 scale-95'
              : 'bg-white text-slate-900 hover:bg-slate-50'
          }`}
        >
          <span className="text-lg font-bold leading-none">{kDef.label}</span>
          <span className="text-[7.5px] text-slate-400 flex gap-0.5 tracking-tighter mt-0.5">
            <span>{kDef.left}</span>
            <span>{kDef.up}</span>
            <span>{kDef.right}</span>
            <span>{kDef.down}</span>
          </span>
          <span className="absolute top-1 right-1.5 text-[9px] text-slate-400 font-mono">
            {numberBadge}
          </span>
        </button>
      </div>
    );
  };

  return (
    <div
      ref={containerRef}
      id="japanese-flick-keyboard-root"
      className="relative w-full bg-[#E5E8EB] p-2 select-none border-t border-slate-300 shadow-sm"
    >
      {/* 1. Quick Toolbar (校正, 翻訳, LINE Toolbar) */}
      {onCommit && <button id="btn-japanese-commit" aria-label="일본어 같은 줄 확정" type="button" onClick={handleSimpleClick('commit',onCommit,'action')} className={`w-full mb-1 rounded text-xs py-1 ${activeKey === 'commit' ? 'bg-emerald-500 text-white ring-2 ring-emerald-400' : 'bg-white text-slate-700'}`}>확정 · 같은 줄</button>}
      <div className="h-6 mb-1.5 flex items-center justify-between px-2 text-[11px] text-slate-600 font-medium border-b border-slate-300/80 pb-1">
        <div className="flex items-center gap-3">
          <button
            type="button"
            className="flex items-center gap-1 hover:text-slate-900 transition-colors"
            onClick={() => soundManager.playKeyClick('action')}
          >
            <Check className="w-3.5 h-3.5 text-slate-500" />
            <span>校正</span>
          </button>
          <button
            type="button"
            className="flex items-center gap-1 hover:text-slate-900 transition-colors"
            onClick={() => soundManager.playKeyClick('action')}
          >
            <ArrowRightLeft className="w-3.5 h-3.5 text-slate-500" />
            <span>翻訳</span>
          </button>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-slate-400 font-extrabold tracking-widest text-xs">···</span>
        </div>
      </div>

      {/* 2. Kana-Kanji Candidate Strip */}
      {(() => {
        const normalizedCandidates: CandidateOption[] = candidates.map((cand) =>
          typeof cand === 'string' ? { text: cand } : cand
        );

        return (
          <div className="relative h-8 mb-2 flex items-center justify-between gap-1 px-1 bg-[#F4F6F8] rounded-lg border border-slate-300 shadow-inner">
            {/* Left scroll / collapse button */}
            <button
              type="button"
              onClick={() => soundManager.playKeyClick('standard')}
              className="p-1 rounded text-slate-400 hover:text-slate-700 shrink-0"
            >
              <span className="font-bold text-xs">&lt;</span>
            </button>

            {/* Scrollable chips */}
            <div className="flex-1 flex items-center gap-1.5 overflow-x-auto scrollbar-none py-0.5">
              {normalizedCandidates.length > 0 ? (
                normalizedCandidates.map((cand, idx) => {
                  const isPrimary = cand.isPrimary || (replayAction?.kind === 'candidate' && replayAction.key === cand.text);
                  return (
                    <button
                      key={`${cand.text}-${idx}`}
                      id={`btn-japanese-cand-${idx}`}
                      type="button"
                      onClick={() => {
                        soundManager.playKeyClick('action');
                        onSelectCandidate(cand.text);
                      }}
                      className={`px-3 py-1 text-xs rounded-md whitespace-nowrap transition-all flex items-center shrink-0 border shadow-xs ${
                        isPrimary
                          ? 'bg-emerald-100 text-emerald-950 font-bold border-emerald-300 ring-1 ring-emerald-400/50'
                          : 'bg-white hover:bg-slate-50 text-slate-800 border-slate-300'
                      }`}
                    >
                      <span className="font-medium">{cand.text}</span>
                    </button>
                  );
                })
              ) : (
                <span className="text-[10px] text-slate-500 italic px-1 flex items-center gap-1">
                  <Sparkles className="w-2.5 h-2.5 text-emerald-600" />
                  플릭 입력 시 한자/카타카나 변환 후보 표시
                </span>
              )}
            </div>

            {/* Right emoji sticker and dropdown chevron */}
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
                  <ChevronUp className="w-3.5 h-3.5 text-emerald-600" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" />
                )}
              </button>
            </div>

            {/* Dropdown Popup Overlay when expanded */}
            {isDropdownOpen && normalizedCandidates.length > 0 && (
              <div className="absolute top-9 left-0 right-0 z-50 p-2 bg-white border border-slate-300 rounded-xl shadow-2xl grid grid-cols-2 gap-1.5 max-h-40 overflow-y-auto animate-in fade-in zoom-in-95 duration-100">
                {normalizedCandidates.map((cand, idx) => (
                  <button
                    key={`dropdown-jp-${cand.text}-${idx}`}
                    type="button"
                    onClick={() => {
                      soundManager.playKeyClick('action');
                      onSelectCandidate(cand.text);
                      setIsDropdownOpen(false);
                    }}
                    className={`p-1.5 text-xs text-left rounded-lg transition-all border flex items-center justify-between gap-1.5 ${
                      cand.isPrimary
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-950 font-bold'
                        : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-800'
                    }`}
                  >
                    <span className="truncate">{cand.text}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        );
      })()}

      {/* 3. 4 Columns x 4 Rows Japanese Keyboard Grid (LINE Style, matching Cheonjiin dimensions) */}
      <div className="flex flex-col gap-1.5">
        {/* Row 1: あ (1) | か (2) | さ (3) | ⌫ */}
        <div className="grid grid-cols-4 gap-1.5">
          {renderFlickKey('1', '1')}
          {renderFlickKey('2', '2')}
          {renderFlickKey('3', '3')}
          <button
            id="btn-japanese-backspace"
            type="button"
            onClick={handleSimpleClick('backspace', (coords) => onBackspace(coords), 'delete')}
            className={`h-10 rounded-lg flex items-center justify-center transition-all active:scale-95 shadow-[0_1px_1px_rgba(0,0,0,0.1)] ${
              activeKey === 'backspace' ? 'bg-rose-400 text-white' : 'bg-[#CFD5DB] text-slate-700 hover:bg-[#C2C9D0]'
            }`}
          >
            <Delete className="w-5 h-5 text-slate-700" />
          </button>
        </div>

        {/* Row 2: た (4) | な (5) | は (6) | ↵ */}
        <div className="grid grid-cols-4 gap-1.5">
          {renderFlickKey('4', '4')}
          {renderFlickKey('5', '5')}
          {renderFlickKey('6', '6')}
          <button
            id="btn-japanese-enter"
            aria-label="일본어 줄바꿈"
            title="줄바꿈 (LF)"
            type="button"
            onClick={handleSimpleClick('enter', (coords) => onEnter(coords), 'action')}
            className={`h-10 rounded-lg flex items-center justify-center transition-all active:scale-95 shadow-[0_1px_1px_rgba(0,0,0,0.1)] ${
              activeKey === 'enter' ? 'bg-emerald-500 text-white' : 'bg-[#CFD5DB] text-slate-700 hover:bg-[#C2C9D0]'
            }`}
          >
            <CornerDownLeft className="w-5 h-5 text-slate-700" />
          </button>
        </div>

        {/* Row 3: ま (7) | や (8) | ら (9) | ゛゜小 */}
        <div className="grid grid-cols-4 gap-1.5">
          {renderFlickKey('7', '7')}
          {renderFlickKey('8', '8')}
          {renderFlickKey('9', '9')}
          <button
            id="btn-japanese-modifier"
            type="button"
            onClick={handleSimpleClick('modifier', (coords) => onModifier(coords))}
            className={`h-10 rounded-lg flex flex-col items-center justify-center font-bold transition-all active:scale-95 shadow-[0_1px_1px_rgba(0,0,0,0.1)] ${
              activeKey === 'modifier' ? 'bg-emerald-100 text-emerald-900 ring-2 ring-emerald-500' : 'bg-[#CFD5DB] text-slate-700 hover:bg-[#C2C9D0]'
            }`}
          >
            <span className="text-xs font-bold leading-tight">゛゜小</span>
            <span className="text-[7.5px] text-slate-500">탁점/촉음</span>
          </button>
        </div>

        {/* Row 4: あ/A/1 | わ (0) | 空白 (Space) | 、。?! */}
        <div className="grid grid-cols-4 gap-1.5">
          <button
            id="btn-japanese-mode-toggle"
            type="button"
            onClick={handleSimpleClick('mode', () => soundManager.playKeyClick('action'), 'standard')}
            className="h-10 rounded-lg bg-[#CFD5DB] hover:bg-[#C2C9D0] text-slate-700 font-semibold text-xs flex items-center justify-center active:scale-95 shadow-[0_1px_1px_rgba(0,0,0,0.1)]"
          >
            あ/A/1
          </button>

          {renderFlickKey('0', '0')}

          <button
            id="btn-japanese-space"
            type="button"
            onClick={handleSimpleClick('space', (coords) => onSpace(coords), 'space')}
            className={`h-10 rounded-lg flex items-center justify-center font-semibold text-xs transition-all active:scale-95 shadow-[0_1px_1px_rgba(0,0,0,0.1)] ${
              activeKey === 'space' ? 'bg-emerald-400 text-white' : 'bg-[#CFD5DB] text-slate-700 hover:bg-[#C2C9D0]'
            }`}
          >
            空白
          </button>

          <button
            id="btn-japanese-punct"
            type="button"
            onClick={handleSimpleClick('punct', () => onSymbolPress && onSymbolPress('、'), 'space')}
            className={`h-10 rounded-lg flex items-center justify-center font-bold text-xs tracking-tight transition-all active:scale-95 shadow-[0_1px_1px_rgba(0,0,0,0.1)] ${
              activeKey === 'punct' ? 'bg-emerald-100 text-emerald-900' : 'bg-[#CFD5DB] text-slate-700 hover:bg-[#C2C9D0]'
            }`}
          >
            、。?!
          </button>
        </div>
      </div>
    </div>
  );
};
