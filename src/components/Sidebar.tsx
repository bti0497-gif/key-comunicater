import React, { useState } from 'react';
import {
  Smartphone,
  Globe,
  FileText,
  Settings,
  Volume2,
  VolumeX,
  BarChart3,
  BookOpen,
  Sparkles,
  ChevronRight,
  Check,
  Zap,
  Sliders,
  Flame,
  Layers,
  HelpCircle,
  Menu,
  X,
} from 'lucide-react';
import { BenchmarkItem, KeyboardType } from '../types';

interface SidebarProps {
  // Scripts / Benchmarks
  benchmarks: BenchmarkItem[];
  selectedBenchmark: BenchmarkItem;
  onSelectBenchmark: (benchmark: BenchmarkItem) => void;

  // Language & Keyboard
  leftKeyboard: 'cheonjiin' | 'chinese_9key' | 'mongolian_cyrillic';
  rightKeyboard: 'japanese' | 'english_qwerty';
  onSelectLeftKeyboard: (type: 'cheonjiin' | 'chinese_9key' | 'mongolian_cyrillic') => void;
  onSelectRightKeyboard: (type: 'japanese' | 'english_qwerty') => void;

  // Speed Presets
  selectedPresetCpm: number;
  onSelectPresetCpm: (cpm: number) => void;

  // Sound
  isSoundMuted: boolean;
  onToggleSound: () => void;

  // Modals
  onOpenReport: () => void;
  onOpenGuide: () => void;

  // Mobile / Collapsible toggle
  isOpen?: boolean;
  onClose?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  benchmarks,
  selectedBenchmark,
  onSelectBenchmark,
  leftKeyboard,
  rightKeyboard,
  onSelectLeftKeyboard,
  onSelectRightKeyboard,
  selectedPresetCpm,
  onSelectPresetCpm,
  isSoundMuted,
  onToggleSound,
  onOpenReport,
  onOpenGuide,
  isOpen = true,
  onClose,
}) => {
  const [activeCategory, setActiveCategory] = useState<string>('all');

  const categories = [
    { id: 'all', label: '전체' },
    { id: 'daily', label: '일상 대화' },
    { id: 'tech', label: 'IT·학술' },
    { id: 'challenge', label: '타자 챌린지' },
  ];

  const filteredBenchmarks = activeCategory === 'all'
    ? benchmarks
    : benchmarks.filter((b) => b.category === activeCategory);

  const speedPresets = [
    { cpm: 180, label: '초보 (180)', desc: '학습·적응 단계' },
    { cpm: 300, label: '일반 (300)', desc: '표준 성인 타속' },
    { cpm: 480, label: '숙련 (480)', desc: '고속 타이핑 챌린지' },
  ];

  return (
    <aside
      className={`fixed lg:static inset-y-0 left-0 z-50 w-80 bg-slate-900 border-r border-slate-800 flex flex-col transition-transform duration-300 ease-in-out shadow-2xl lg:shadow-none ${
        isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
      }`}
    >
      {/* Brand Header */}
      <div className="p-5 border-b border-slate-800 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-sky-500 via-indigo-500 to-purple-600 flex items-center justify-center text-white shadow-lg shadow-sky-500/20">
            <Smartphone className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-base font-black tracking-tight text-white flex items-center gap-1.5">
              키보드 커뮤니케이터
            </h1>
            <p className="text-[11px] text-slate-400 font-medium">
              모바일 자판 듀얼 시뮬레이터
            </p>
          </div>
        </div>

        {onClose && (
          <button
            onClick={onClose}
            className="lg:hidden p-1.5 rounded-xl bg-slate-800 text-slate-400 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Scrollable Navigation Body */}
      <div className="flex-1 overflow-y-auto p-4 space-y-6 custom-scrollbar">
        {/* Section 1: Language & Keyboard Selection */}
        <section className="space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold text-sky-400 tracking-wider uppercase">
            <Globe className="w-3.5 h-3.5" />
            <span>언어 및 자판 선택</span>
          </div>

          {/* Left phone keyboard selector */}
          <div className="bg-slate-950/80 p-3 rounded-2xl border border-slate-800 space-y-2">
            <span className="text-[11px] font-semibold text-slate-300 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-sky-400" />
              왼쪽 에뮬레이터 (자판 1)
            </span>
            <div className="grid grid-cols-1 gap-1.5">
              <button
                onClick={() => onSelectLeftKeyboard('cheonjiin')}
                className={`flex items-center justify-between p-2 rounded-xl text-xs font-medium transition-all ${
                  leftKeyboard === 'cheonjiin'
                    ? 'bg-sky-600/20 border border-sky-500 text-sky-200'
                    : 'bg-slate-900/60 border border-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                <span className="flex items-center gap-2">
                  <span className="text-sm">🇰🇷</span>
                  한국어 천지인 (Samsung 12키)
                </span>
                {leftKeyboard === 'cheonjiin' && <Check className="w-3.5 h-3.5 text-sky-400" />}
              </button>

              <button
                disabled
                title="추후 연구 지원 예정"
                className="flex items-center justify-between p-2 rounded-xl text-xs font-medium bg-slate-900/40 border border-slate-800/60 text-slate-600 cursor-not-allowed opacity-60"
              >
                <span className="flex items-center gap-2">
                  <span className="text-sm">🇨🇳</span>
                  중국어 병음 (9키 성조생략)
                </span>
                <span className="text-[10px] bg-slate-800 px-1.5 py-0.5 rounded text-slate-500 font-mono">준비중</span>
              </button>

              <button
                disabled
                title="추후 연구 지원 예정"
                className="flex items-center justify-between p-2 rounded-xl text-xs font-medium bg-slate-900/40 border border-slate-800/60 text-slate-600 cursor-not-allowed opacity-60"
              >
                <span className="flex items-center gap-2">
                  <span className="text-sm">🇲🇳</span>
                  몽골어 키릴 (모음조화 12키)
                </span>
                <span className="text-[10px] bg-slate-800 px-1.5 py-0.5 rounded text-slate-500 font-mono">준비중</span>
              </button>
            </div>
          </div>

          {/* Right phone keyboard selector */}
          <div className="bg-slate-950/80 p-3 rounded-2xl border border-slate-800 space-y-2">
            <span className="text-[11px] font-semibold text-slate-300 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400" />
              오른쪽 에뮬레이터 (자판 2)
            </span>
            <div className="grid grid-cols-1 gap-1.5">
              <button
                onClick={() => onSelectRightKeyboard('japanese')}
                className={`flex items-center justify-between p-2 rounded-xl text-xs font-medium transition-all ${
                  rightKeyboard === 'japanese'
                    ? 'bg-emerald-600/20 border border-emerald-500 text-emerald-200'
                    : 'bg-slate-900/60 border border-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                <span className="flex items-center gap-2">
                  <span className="text-sm">🇯🇵</span>
                  일본어 12키 플릭 (Japanese Flick)
                </span>
                {rightKeyboard === 'japanese' && <Check className="w-3.5 h-3.5 text-emerald-400" />}
              </button>

              <button
                disabled
                title="추후 연구 지원 예정"
                className="flex items-center justify-between p-2 rounded-xl text-xs font-medium bg-slate-900/40 border border-slate-800/60 text-slate-600 cursor-not-allowed opacity-60"
              >
                <span className="flex items-center gap-2">
                  <span className="text-sm">🇺🇸</span>
                  영어 QWERTY 쿼티
                </span>
                <span className="text-[10px] bg-slate-800 px-1.5 py-0.5 rounded text-slate-500 font-mono">준비중</span>
              </button>
            </div>
          </div>
        </section>

        {/* Section 2: Script / Benchmark Selection */}
        <section className="space-y-3">
          <div className="flex items-center justify-between text-xs font-bold text-amber-400 tracking-wider uppercase">
            <div className="flex items-center gap-2">
              <FileText className="w-3.5 h-3.5" />
              <span>대본 선택 (Scripts)</span>
            </div>
            <span className="text-[10px] text-slate-500 font-mono">
              총 {benchmarks.length}개
            </span>
          </div>

          {/* Category Tabs */}
          <div className="grid grid-cols-4 gap-1 p-1 bg-slate-950/80 rounded-xl border border-slate-800 text-[11px] font-semibold">
            {categories.map((cat) => (
              <button
                key={cat.id}
                onClick={() => setActiveCategory(cat.id)}
                className={`py-1 rounded-lg transition-colors text-center ${
                  activeCategory === cat.id
                    ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          {/* Script Cards List */}
          <div className="space-y-2 max-h-56 overflow-y-auto pr-1 custom-scrollbar">
            {filteredBenchmarks.map((bm) => {
              const isSelected = selectedBenchmark.id === bm.id;
              return (
                <button
                  key={bm.id}
                  onClick={() => onSelectBenchmark(bm)}
                  className={`w-full text-left p-3 rounded-2xl transition-all border ${
                    isSelected
                      ? 'bg-gradient-to-r from-amber-500/15 to-orange-500/10 border-amber-500/40 shadow-sm'
                      : 'bg-slate-950/60 border-slate-800 hover:border-slate-700 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <div className="flex items-start justify-between gap-1 mb-1">
                    <span className={`text-xs font-bold ${isSelected ? 'text-amber-300' : 'text-slate-200'}`}>
                      {bm.title}
                    </span>
                    <span
                      className={`text-[9px] px-1.5 py-0.5 rounded font-bold ${
                        bm.difficulty === 'Easy'
                          ? 'bg-emerald-950 text-emerald-400 border border-emerald-800/60'
                          : bm.difficulty === 'Medium'
                          ? 'bg-amber-950 text-amber-400 border border-amber-800/60'
                          : 'bg-rose-950 text-rose-400 border border-rose-800/60'
                      }`}
                    >
                      {bm.difficulty}
                    </span>
                  </div>
                  <p className="text-[11px] text-emerald-300 line-clamp-1 font-medium">
                    🇯🇵 원문: {bm.japaneseText}
                  </p>
                  <p className="text-[10px] text-amber-400/80 line-clamp-1">
                    🇰🇷 천지인 음차: {bm.koreanText}
                  </p>
                </button>
              );
            })}
          </div>
        </section>

        {/* Section 3: Simulation & Settings */}
        <section className="space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold text-indigo-400 tracking-wider uppercase">
            <Settings className="w-3.5 h-3.5" />
            <span>설정 및 프리셋 (Settings)</span>
          </div>

          {/* Speed Preset Selector */}
          <div className="bg-slate-950/80 p-3 rounded-2xl border border-slate-800 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-slate-300 flex items-center gap-1.5">
                <Zap className="w-3.5 h-3.5 text-amber-400" />
                타이핑 속도 프리셋
              </span>
              <span className="text-[10px] text-amber-400 font-bold font-mono">
                {selectedPresetCpm} CPM
              </span>
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              {speedPresets.map((preset) => (
                <button
                  key={preset.cpm}
                  onClick={() => onSelectPresetCpm(preset.cpm)}
                  className={`p-2 rounded-xl text-center transition-all ${
                    selectedPresetCpm === preset.cpm
                      ? 'bg-indigo-600 text-white font-bold shadow-md shadow-indigo-600/30'
                      : 'bg-slate-900 border border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <div className="text-[11px]">{preset.label}</div>
                  <div className="text-[9px] opacity-75">{preset.desc}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Audio toggle & Quick Tool Buttons */}
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={onToggleSound}
              className={`p-2.5 rounded-xl border text-xs font-semibold flex items-center justify-center gap-2 transition-all ${
                isSoundMuted
                  ? 'bg-rose-950/40 border-rose-800/60 text-rose-300'
                  : 'bg-slate-950/80 border-slate-800 text-sky-300 hover:bg-slate-800'
              }`}
            >
              {isSoundMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              {isSoundMuted ? '소리 꺼짐' : '클릭음 켜짐'}
            </button>

            <button
              onClick={onOpenGuide}
              className="p-2.5 rounded-xl bg-slate-950/80 border border-slate-800 text-slate-300 hover:bg-slate-800 text-xs font-semibold flex items-center justify-center gap-2 transition-all"
            >
              <BookOpen className="w-4 h-4 text-emerald-400" />
              자판 가이드
            </button>
          </div>

          {/* Efficiency Report Trigger */}
          <button
            onClick={onOpenReport}
            className="w-full py-3 rounded-2xl bg-gradient-to-r from-sky-600 to-indigo-600 hover:from-sky-500 hover:to-indigo-500 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-lg shadow-sky-600/20 active:scale-98 transition-all"
          >
            <BarChart3 className="w-4 h-4" />
            정밀 효율성 비교 보고서 보기
          </button>
        </section>
      </div>

      {/* Footer Info */}
      <div className="p-4 border-t border-slate-800/80 bg-slate-950/60 text-[10px] text-slate-500 flex items-center justify-between">
        <span>Keyboard Benchmark v1.0</span>
        <span className="font-mono text-slate-400">React 19 + .NET</span>
      </div>
    </aside>
  );
};
