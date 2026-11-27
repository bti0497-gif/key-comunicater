import React from 'react';
import { Play, Pause, RotateCcw } from 'lucide-react';
import { BenchmarkItem, TypingMetrics } from '../types';

interface ScriptFlowPreviewProps {
  selectedBenchmark: BenchmarkItem;
  nextBenchmark?: BenchmarkItem;
  cheonjiinCurrentText?: string;
  cheonjiinMetrics?: TypingMetrics;
  japaneseCurrentText?: string;
  japaneseMetrics?: TypingMetrics;
  isAutoDemoing: boolean;
  onToggleAutoDemo: () => void;
  onResetAll: () => void;
}

export const ScriptFlowPreview: React.FC<ScriptFlowPreviewProps> = ({
  selectedBenchmark,
  isAutoDemoing,
  onToggleAutoDemo,
  onResetAll,
}) => {
  return (
    <div className="w-full bg-slate-900/95 border border-slate-800 rounded-xl px-3.5 py-2 shadow-sm flex items-center justify-between gap-3">
      {/* Left: Clean Current Line Only (No letter-by-letter split, no next line, no % clutter) */}
      <div className="flex items-center gap-2.5 min-w-0">
        <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[10px] font-bold shrink-0">
          현재 대본
        </span>
        <span className="text-sm font-bold text-slate-100 font-sans truncate">
          {selectedBenchmark.japaneseText}
        </span>
        <span className="text-xs text-amber-300/90 font-medium shrink-0">
          ({selectedBenchmark.koreanText})
        </span>
      </div>

      {/* Right: Auto Demo Play & Reset Controls in Same Row */}
      <div className="flex items-center gap-1.5 shrink-0">
        <button
          id="btn-teleprompter-autodemo"
          type="button"
          onClick={onToggleAutoDemo}
          className={`px-3 py-1 rounded-lg font-bold text-xs flex items-center gap-1.5 transition-all shadow-sm active:scale-95 ${
            isAutoDemoing
              ? 'bg-rose-600 hover:bg-rose-500 text-white'
              : 'bg-emerald-600 hover:bg-emerald-500 text-white'
          }`}
        >
          {isAutoDemoing ? (
            <>
              <Pause className="w-3 h-3" />
              중지
            </>
          ) : (
            <>
              <Play className="w-3 h-3 fill-current" />
              자동입력 시작
            </>
          )}
        </button>

        <button
          id="btn-teleprompter-reset"
          type="button"
          onClick={onResetAll}
          title="초기화"
          className="p-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-rose-400 transition-colors border border-slate-700"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
