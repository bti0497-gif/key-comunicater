import React, { useEffect, useState } from 'react';
import {
  RotateCcw,
  Send,
  Plus,
  Smile,
  FileText,
} from 'lucide-react';
import { TypingMetrics, CandidateOption } from '../types';
import { CheonjiinKeyboard } from './CheonjiinKeyboard';
import { JapaneseFlickKeyboard } from './JapaneseFlickKeyboard';
import { FlickDirection } from '../utils/japaneseFlick';
import type { Action } from '../experiment/engine';
import { soundManager } from '../utils/audio';

interface PhoneSimulatorProps {
  replayAction?: Action;
  onSymbolPress?: (key: string) => void;
  onCommit?: () => void;
  onFinish?: () => void;
  type: 'cheonjiin' | 'japanese' | 'chinese_9key' | 'mongolian_cyrillic';
  viewMode?: 'chat' | 'document';
  languageMode?: 'japanese' | 'chinese' | 'mongolian';
  theme?: 'kakao' | 'line' | 'wechat' | 'mongolian';
  customKeyboard?: React.ReactNode;
  activeTone?: 0 | 1 | 2 | 3 | 4 | 5;
  onToneCycle?: () => void;
  onToneNeutral?: () => void;
  onToneClear?: () => void;
  shiftActive?: boolean;
  onShiftToggle?: () => void;
  subLabels?: Record<string, string>;
  title: string;
  subtitle: string;
  flag: string;
  targetText: string;
  currentText: string;
  composingText?: string;
  metrics: TypingMetrics;
  onReset: () => void;
  // Cheonjiin handlers
  onCheonjiinConsonant?: (groupKey: string, coords?: { x: number; y: number }) => void;
  onCheonjiinVowel?: (vowel: 'ㅣ' | 'ㆍ' | 'ㅡ', coords?: { x: number; y: number }) => void;
  onCheonjiinBackspace?: (coords?: { x: number; y: number }) => void;
  onCheonjiinSpace?: (coords?: { x: number; y: number }) => void;
  onCheonjiinEnter?: (coords?: { x: number; y: number }) => void;
  // Candidates
  candidates?: (string | CandidateOption)[];
  onSelectCandidate?: (candidate: string) => void;
  onJapaneseFlick?: (keyId: string, direction: FlickDirection, coords?: { x: number; y: number }) => void;
  onJapaneseModifier?: (coords?: { x: number; y: number }) => void;
  onJapaneseBackspace?: (coords?: { x: number; y: number }) => void;
  onJapaneseSpace?: (coords?: { x: number; y: number }) => void;
  onJapaneseEnter?: (coords?: { x: number; y: number }) => void;
}

export const PhoneSimulator: React.FC<PhoneSimulatorProps> = ({
  type,
  viewMode = 'chat',
  languageMode = 'japanese',
  theme,
  customKeyboard,
  activeTone = 0,
  onToneCycle,
  onToneNeutral,
  onToneClear,
  shiftActive = false,
  onShiftToggle,
  subLabels,
  replayAction,
  onSymbolPress,
  onCommit,
  onFinish,
  targetText,
  currentText,
  composingText = '',
  metrics,
  onReset,
  onCheonjiinConsonant,
  onCheonjiinVowel,
  onCheonjiinBackspace,
  onCheonjiinSpace,
  onCheonjiinEnter,
  candidates = [],
  onSelectCandidate,
  onJapaneseFlick,
  onJapaneseModifier,
  onJapaneseBackspace,
  onJapaneseSpace,
  onJapaneseEnter,
}) => {
  const [currentTime, setCurrentTime] = useState('09:41');

  const isKakao = type === 'cheonjiin' || theme === 'kakao';
  const isWechat = theme === 'wechat' || type === 'chinese_9key';
  const isMongolian = theme === 'mongolian' || type === 'mongolian_cyrillic';

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      const hours = String(now.getHours()).padStart(2, '0');
      const mins = String(now.getMinutes()).padStart(2, '0');
      setCurrentTime(`${hours}:${mins}`);
    };
    updateTime();
    const timer = setInterval(updateTime, 10000);
    return () => clearInterval(timer);
  }, []);

  const fullDisplay = currentText + (composingText || '');

  // Handle Send button click (commits the typed message into chat/doc)
  const handleSend = () => {
    soundManager.playKeyClick('action');
    if (onFinish) {
      onFinish();
      return;
    }
    if (type === 'cheonjiin') {
      if (onCheonjiinEnter) onCheonjiinEnter();
    } else {
      if (onJapaneseEnter) onJapaneseEnter();
    }
  };

  const chatBgClass = isKakao
    ? 'bg-[#9BBAD8]'
    : isWechat
    ? 'bg-[#EDEDED]'
    : isMongolian
    ? 'bg-[#8DA7BE]'
    : 'bg-[#849EB5]';

  const inputBarClass = isKakao
    ? 'bg-[#9BBAD8] border-[#8CA9C4]'
    : isWechat
    ? 'bg-[#F5F5F5] border-[#DCDCDC]'
    : isMongolian
    ? 'bg-[#8DA7BE] border-[#7B95AC]'
    : 'bg-[#849EB5] border-[#758FA6]';

  const bubbleClass = isKakao
    ? 'bg-[#FEE500] text-[#191919] font-medium'
    : isWechat
    ? 'bg-[#95EC69] text-[#111111] font-medium'
    : isMongolian
    ? 'bg-[#2563EB] text-white font-medium'
    : 'bg-[#06C755] text-white font-medium';

  const sendBtnClass = isKakao
    ? 'bg-[#FEE500] hover:bg-[#FDD835] text-black shadow-amber-900/20'
    : isWechat
    ? 'bg-[#07C160] hover:bg-[#06AD56] text-white shadow-emerald-900/20'
    : isMongolian
    ? 'bg-[#2563EB] hover:bg-[#1D4ED8] text-white shadow-blue-900/20'
    : 'bg-[#06C755] hover:bg-[#05B04B] text-white shadow-emerald-900/20';

  const inputPlaceholder =
    viewMode === 'document'
      ? '문서를 작성하세요'
      : isKakao
      ? '메시지를 입력하세요'
      : languageMode === 'chinese'
      ? '输入消息'
      : languageMode === 'mongolian'
      ? 'Мессеж бичих...'
      : 'メッセージを入力';

  return (
    <div
      id={`phone-simulator-${type}`}
      className="flex flex-col items-center w-full max-w-[340px] xl:max-w-[350px] mx-auto select-none"
    >
      {/* Device Shell */}
      <div className="relative w-full rounded-[36px] p-2 bg-gradient-to-b from-slate-700 via-slate-800 to-slate-900 shadow-2xl border-[3px] border-slate-700/80">
        {/* Screen Bezel Area */}
        <div className="relative w-full bg-slate-950 rounded-[28px] overflow-hidden flex flex-col h-[520px] border border-slate-800 shadow-inner">
          {/* 1. Ultra-slim Status Bar */}
          <div className="h-6 px-4 flex items-center justify-between text-[11px] text-slate-400 font-medium bg-slate-950/95 z-20 shrink-0">
            <span className="font-semibold text-[10px] tracking-tight">{currentTime}</span>
            {/* Dynamic Island / Notch */}
            <div className="w-16 h-3 bg-black rounded-full flex items-center justify-center gap-1.5 border border-slate-800/80">
              <div
                className={`w-1 h-1 rounded-full animate-pulse ${
                  isKakao ? 'bg-amber-400' : isMongolian ? 'bg-sky-400' : 'bg-emerald-400'
                }`}
              />
            </div>
            <span className="text-[9px] font-semibold text-slate-500">5G</span>
          </div>

          {/* 2. Compact Status & Progress Header Bar */}
          {(() => {
            const progress = Math.min(
              100,
              Math.round((Array.from(fullDisplay).length / Math.max(Array.from(targetText).length, 1)) * 100)
            );

            return (
              <div
                className={`px-3 py-1.5 border-b flex flex-wrap gap-1 items-center justify-between z-10 shrink-0 ${
                  isKakao
                    ? 'bg-slate-900/95 border-amber-900/30'
                    : 'bg-slate-900/95 border-emerald-900/30'
                }`}
              >
                {/* Left: Progress Percentage */}
                <div className="flex items-center gap-2">
                  <div
                    className={`flex items-center gap-1.5 px-2 py-0.5 rounded-lg border text-xs font-mono font-bold ${
                      isKakao
                        ? 'bg-amber-950/40 border-amber-800/50 text-amber-300'
                        : 'bg-emerald-950/40 border-emerald-800/50 text-emerald-300'
                    }`}
                  >
                    <span className="text-[10px] text-slate-400 font-sans font-medium">{targetText ? '진행률' : '자유 입력'}</span>
                    {targetText && <span className="text-sm font-black">{progress}%</span>}
                    <span className="text-[9px] text-slate-500 font-sans">
                      {targetText ? `(${Array.from(fullDisplay).length}/${Array.from(targetText).length})` : `${Array.from(fullDisplay).length}자`}
                    </span>
                  </div>
                </div>

                {/* Right: Compact HUD metrics & reset */}
                <div className="flex items-center gap-2 text-[10px]">
                  <div className="flex items-center gap-1.5 bg-slate-950/90 px-2 py-0.5 rounded-lg border border-slate-800">
                    <span className="text-slate-400">모델 CPM</span>
                    <span className="font-extrabold text-sky-400">{metrics.totalKeystrokes ? metrics.cpm.toFixed(0) : '—'}</span>
                    <span className="text-slate-600">|</span>
                    <span className="text-slate-400">KSPC</span>
                    <span className="font-extrabold text-amber-400">{metrics.charCount ? metrics.kspc.toFixed(2) : '—'}</span>
                  </div>

                  <button
                    type="button"
                    onClick={onReset}
                    title="초기화"
                    className="p-1 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-rose-400 transition-colors"
                  >
                    <RotateCcw className="w-3 h-3" />
                  </button>
                </div>
              </div>
            );
          })()}

          {/* 3. Adaptive Top View: Messenger Chat View OR Lined Document/Memo View */}
          {viewMode === 'document' ? (
            <div className="flex-1 min-h-0 p-2.5 overflow-y-auto flex flex-col bg-[#FAF8F2] text-slate-900">
              <div className="flex items-center justify-between text-[10px] bg-amber-100/80 border border-amber-200 px-2.5 py-1 rounded-md text-amber-950 mb-2 shrink-0">
                <span className="flex items-center gap-1 truncate max-w-[215px]">
                  <FileText className="w-3 h-3 shrink-0 text-amber-700" />
                  <span className="truncate">
                    {targetText ? '문서 원문: ' : '자유 문서 작성 · '}
                    <strong className="font-semibold">{targetText}</strong>
                  </span>
                </span>
                <span className="text-[9px] text-amber-800 font-mono shrink-0">
                  {Array.from(fullDisplay).length}/{Array.from(targetText).length}자
                </span>
              </div>
              <div className="flex-1 bg-white border border-slate-200 rounded-lg p-2.5 shadow-xs text-xs leading-relaxed whitespace-pre-wrap break-words overflow-y-auto font-sans">
                {currentText || composingText ? (
                  <>
                    <span>{currentText}</span>
                    {composingText && (
                      <span className="underline decoration-2 decoration-amber-600 bg-amber-100 text-amber-900 font-bold px-0.5 rounded">
                        {composingText}
                      </span>
                    )}
                  </>
                ) : (
                  <span className="italic text-[11px] text-slate-400">자판을 눌러 산문/논문 문서를 작성하세요...</span>
                )}
                <span className="inline-block w-1 h-3.5 ml-0.5 bg-slate-800 animate-pulse align-middle" />
              </div>
            </div>
          ) : (
            <div
              className={`flex-1 min-h-0 p-2.5 overflow-y-auto flex flex-col justify-end space-y-1.5 transition-colors ${chatBgClass}`}
            >
              {/* Target Hint Tag (Compact at top of chat) */}
              <div className="flex items-center justify-between text-[10px] bg-black/20 backdrop-blur-xs px-2.5 py-1 rounded-full text-white/90 mb-auto">
                <span className="truncate max-w-[210px]">
                  {targetText ? '목표: ' : '목표 없이 직접 입력'}
                  <strong className="text-yellow-200 font-bold">{targetText}</strong>
                </span>
                <span className="text-[9px] text-white/70 font-mono">
                  {Array.from(fullDisplay).length}/{Array.from(targetText).length}자
                </span>
              </div>

              {/* Outgoing Message Bubble */}
              <div className="flex flex-col items-end space-y-1 mt-auto">
                <div className="flex items-end gap-1.5 max-w-[95%]">
                  {/* Status indicator (Unread 1 / Read 既読 / 已读) */}
                  <div className="flex flex-col items-end text-[8.5px] leading-tight select-none">
                    {metrics.isCompleted ? (
                      <span className="text-emerald-700 font-bold mb-0.5">입력완료</span>
                    ) : (
                      <span className={`font-bold ${isKakao ? 'text-amber-900' : isWechat ? 'text-slate-600' : 'text-emerald-950'}`}>
                        {isKakao ? '1' : isWechat ? '已读' : isMongolian ? '✓' : '既読'}
                      </span>
                    )}
                    <span className="text-slate-700/80">{currentTime}</span>
                  </div>

                  {/* Message Bubble Body */}
                  <div className={`px-3 py-2 rounded-2xl rounded-tr-xs shadow-md transition-all ${bubbleClass}`}>
                    <div className="text-xs break-words whitespace-pre-wrap leading-relaxed min-w-[50px] max-h-32 overflow-y-auto">
                      {currentText || composingText ? (
                        <>
                          <span>{currentText}</span>
                          {composingText && (
                            <span
                              className={`underline decoration-2 font-bold animate-pulse ${
                                isKakao || isWechat
                                  ? 'decoration-red-600 text-red-700 bg-amber-300/60 px-0.5 rounded'
                                  : 'decoration-yellow-300 text-yellow-200 bg-emerald-600/60 px-0.5 rounded'
                              }`}
                            >
                              {composingText}
                            </span>
                          )}
                        </>
                      ) : (
                        <span
                          className={`italic text-[10px] ${
                            isKakao || isWechat ? 'text-amber-900/60' : 'text-emerald-100/70'
                          }`}
                        >
                          자판을 눌러 메시지 입력...
                        </span>
                      )}
                      <span
                        className={`inline-block w-1.5 h-3 ml-0.5 animate-pulse align-middle ${
                          isKakao || isWechat ? 'bg-amber-900' : 'bg-white'
                        }`}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 4. Authentic Chat Input Bar with Prominent "전송" Send Button */}
          <div className={`px-2 py-1.5 flex items-center gap-1.5 shrink-0 border-t ${inputBarClass}`}>
            {/* Plus (+) Button for Attachments */}
            <button
              type="button"
              title="추가 메뉴"
              onClick={() => soundManager.playKeyClick('standard')}
              className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 shadow-xs transition-all active:scale-95 ${
                isKakao
                  ? 'bg-[#8CA9C4] hover:bg-[#7D9BB7] text-white'
                  : isWechat
                  ? 'bg-slate-300 hover:bg-slate-400 text-slate-700'
                  : 'bg-[#758FA6] hover:bg-[#688299] text-white'
              }`}
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
            </button>

            {/* Input Bubble Box showing active typed characters */}
            <div className="bg-white rounded-full px-3 py-1 flex items-center border border-slate-300 shadow-xs flex-1 min-w-0">
              <div className="flex-1 truncate text-xs text-slate-900 font-medium">
                {fullDisplay ? (
                  <span>{fullDisplay}</span>
                ) : (
                  <span className="text-slate-400 italic text-[11px]">{inputPlaceholder}</span>
                )}
                <span className="inline-block w-1 h-3 ml-0.5 bg-slate-800 animate-pulse align-middle" />
              </div>

              {/* Emoji Icon inside Input Pill */}
              <button
                type="button"
                title="이모티콘"
                onClick={() => soundManager.playKeyClick('standard')}
                className="text-slate-400 hover:text-slate-600 ml-1 shrink-0"
              >
                <Smile className="w-4 h-4" />
              </button>
            </div>

            {/* Iconic Round Send Button */}
            <button
              id={type === 'cheonjiin' ? 'btn-send-cheonjiin' : type === 'japanese' ? 'btn-send-japanese' : `btn-send-${type}`}
              type="button"
              title={viewMode === 'document' ? '문서 입력 완료' : '입력 완료 (LF 없음)'}
              aria-label={type === 'cheonjiin' ? '천지인 입력 완료' : type === 'japanese' ? '일본어 입력 완료' : `${type} 입력 완료`}
              onClick={handleSend}
              className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 shadow-md transition-all active:scale-90 ${
                replayAction?.kind === 'lineEnd' && replayAction.key === '' ? 'ring-4 ring-emerald-400 scale-110' : ''
              } ${sendBtnClass}`}
            >
              <Send
                className={`w-3.5 h-3.5 -rotate-12 translate-x-[-1px] ${
                  isKakao ? 'fill-black stroke-black' : 'fill-white stroke-white'
                }`}
              />
            </button>
          </div>

          {/* 5. Bottom Docked Keyboard */}
          <div className="w-full shrink-0">
            {customKeyboard ? (
              customKeyboard
            ) : type === 'cheonjiin' ? (
              <CheonjiinKeyboard
                replayAction={replayAction}
                languageMode={languageMode}
                activeTone={activeTone}
                onToneCycle={onToneCycle}
                onToneNeutral={onToneNeutral}
                onToneClear={onToneClear}
                shiftActive={shiftActive}
                onShiftToggle={onShiftToggle}
                subLabels={subLabels}
                onSymbolPress={onSymbolPress}
                candidates={candidates}
                onSelectCandidate={onSelectCandidate || (() => {})}
                onConsonantPress={onCheonjiinConsonant || (() => {})}
                onVowelPress={onCheonjiinVowel || (() => {})}
                onBackspace={onCheonjiinBackspace || (() => {})}
                onSpace={onCheonjiinSpace || (() => {})}
                onEnter={onCheonjiinEnter || (() => {})}
                onCommit={onCommit}
              />
            ) : (
              <JapaneseFlickKeyboard
                replayAction={replayAction}
                onSymbolPress={onSymbolPress}
                candidates={candidates}
                onSelectCandidate={onSelectCandidate || (() => {})}
                onFlickInput={onJapaneseFlick || (() => {})}
                onModifier={onJapaneseModifier || (() => {})}
                onBackspace={onJapaneseBackspace || (() => {})}
                onSpace={onJapaneseSpace || (() => {})}
                onEnter={onJapaneseEnter || (() => {})}
                onCommit={onCommit}
              />
            )}
          </div>

          {/* 6. Ultra-slim Home Indicator Bar */}
          <div className="h-3 bg-[#E5E8EB] flex items-center justify-center shrink-0">
            <div className="w-20 h-1 bg-slate-400 rounded-full" />
          </div>
        </div>
      </div>
    </div>
  );
};
