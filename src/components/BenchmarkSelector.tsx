import React, { useState } from 'react';
import {
  Sparkles,
  BookOpen,
  Plus,
  Play,
  RotateCcw,
  Sliders,
  Check,
  Zap,
} from 'lucide-react';
import { BenchmarkItem } from '../types';
import { BENCHMARK_PRESETS } from '../data/benchmarks';

interface BenchmarkSelectorProps {
  selectedBenchmark: BenchmarkItem;
  onSelectBenchmark: (item: BenchmarkItem) => void;
  onResetAll: () => void;
  onOpenGuide: () => void;
  onAutoDemo: () => void;
  isAutoDemoing?: boolean;
}

export const BenchmarkSelector: React.FC<BenchmarkSelectorProps> = ({
  selectedBenchmark,
  onSelectBenchmark,
  onResetAll,
  onOpenGuide,
  onAutoDemo,
  isAutoDemoing = false,
}) => {
  const [showCustomModal, setShowCustomModal] = useState(false);
  const [customTitle, setCustomTitle] = useState('');
  const [customKorean, setCustomKorean] = useState('');
  const [customJapanese, setCustomJapanese] = useState('');

  const handleCreateCustom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customKorean.trim() || !customJapanese.trim()) return;

    const newItem: BenchmarkItem = {
      id: `custom_${Date.now()}`,
      title: customTitle.trim() || '사용자 지정 테스트',
      category: 'custom',
      difficulty: 'Medium',
      koreanText: customKorean.trim(),
      japaneseText: customJapanese.trim(),
      description: '사용자가 직접 생성한 사용자 지정 벤치마크 문장',
    };

    onSelectBenchmark(newItem);
    setShowCustomModal(false);
    setCustomTitle('');
    setCustomKorean('');
    setCustomJapanese('');
  };

  return (
    <div id="benchmark-selector-root" className="w-full bg-slate-900/90 backdrop-blur-md border border-slate-800 rounded-3xl p-4 shadow-xl">
      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
        {/* Left: Benchmark Selector & Presets */}
        <div className="flex-1 w-full">
          <div className="flex items-center justify-between mb-2">
            <label className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-sky-400" />
              비교 벤치마크 테스트 문장 선택 (Select Benchmark Sentence)
            </label>
            <div className="flex items-center gap-2">
              <button
                id="btn-open-guide"
                onClick={onOpenGuide}
                className="text-[11px] text-sky-400 hover:text-sky-300 flex items-center gap-1 font-semibold hover:underline"
              >
                <BookOpen className="w-3.5 h-3.5" />
                자판 작동 원리 가이드
              </button>
            </div>
          </div>

          {/* Quick preset chips */}
          <div className="flex flex-wrap gap-1.5 items-center">
            {BENCHMARK_PRESETS.map((preset) => {
              const isSelected = selectedBenchmark.id === preset.id;
              return (
                <button
                  key={preset.id}
                  id={`btn-preset-${preset.id}`}
                  onClick={() => onSelectBenchmark(preset)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 border shadow-sm ${
                    isSelected
                      ? 'bg-sky-600 text-white border-sky-400 ring-2 ring-sky-400/30'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-750 border-slate-700/60'
                  }`}
                >
                  <span>{preset.title}</span>
                  <span
                    className={`text-[9px] px-1.5 py-0.2 rounded-md ${
                      preset.difficulty === 'Easy'
                        ? 'bg-emerald-950 text-emerald-400'
                        : preset.difficulty === 'Medium'
                        ? 'bg-amber-950 text-amber-400'
                        : 'bg-rose-950 text-rose-400'
                    }`}
                  >
                    {preset.difficulty}
                  </span>
                </button>
              );
            })}

            <button
              id="btn-open-custom-modal"
              onClick={() => setShowCustomModal(true)}
              className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-sky-300 border border-dashed border-sky-600/50 flex items-center gap-1 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              직접 입력 추가
            </button>
          </div>
        </div>

        {/* Right Action Controls */}
        <div className="flex items-center gap-2 w-full lg:w-auto justify-end">
          <button
            id="btn-auto-demo"
            onClick={onAutoDemo}
            disabled={isAutoDemoing}
            className={`px-4 py-2.5 rounded-2xl font-bold text-xs flex items-center gap-1.5 transition-all shadow-md ${
              isAutoDemoing
                ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                : 'bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500 text-slate-950 active:scale-95'
            }`}
          >
            <Zap className="w-4 h-4 text-slate-950" />
            {isAutoDemoing ? '자동 시뮬레이션 중...' : '자동 데모 비교 실행'}
          </button>

          <button
            id="btn-reset-all"
            onClick={onResetAll}
            className="px-4 py-2.5 rounded-2xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs flex items-center gap-1.5 transition-all border border-slate-700 active:scale-95 shadow-sm"
          >
            <RotateCcw className="w-3.5 h-3.5 text-rose-400" />
            양쪽 초기화
          </button>
        </div>
      </div>

      {/* Custom Sentence Modal */}
      {showCustomModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="relative w-full max-w-md bg-slate-900 border border-slate-700 rounded-3xl p-6 shadow-2xl space-y-4">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Plus className="w-4 h-4 text-sky-400" />
              사용자 지정 비교 문장 생성
            </h3>
            <form onSubmit={handleCreateCustom} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1">제목 (선택)</label>
                <input
                  type="text"
                  placeholder="예: 나만의 테스트 문장"
                  value={customTitle}
                  onChange={(e) => setCustomTitle(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white focus:outline-none focus:border-sky-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1">
                  🇰🇷 한국어 목표 텍스트 (천지인용)
                </label>
                <input
                  type="text"
                  required
                  placeholder="예: 가을 하늘이 푸르고 맑습니다"
                  value={customKorean}
                  onChange={(e) => setCustomKorean(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white focus:outline-none focus:border-sky-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1">
                  🇯🇵 일본어 목표 텍스트 (12키 플릭용)
                </label>
                <input
                  type="text"
                  required
                  placeholder="예: 秋の空が青くて澄んでいます"
                  value={customJapanese}
                  onChange={(e) => setCustomJapanese(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white focus:outline-none focus:border-sky-500"
                />
              </div>
              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCustomModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-semibold hover:bg-slate-700"
                >
                  취소
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold shadow-sm"
                >
                  적용하기
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
