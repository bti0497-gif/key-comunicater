import React, { useState } from 'react';
import {
  Trophy,
  X,
  Zap,
  Gauge,
  Target,
  Clock,
  ArrowRight,
  TrendingDown,
  TrendingUp,
  Award,
  BarChart3,
  FileText,
  Copy,
  Check,
  Smartphone,
  Share2,
} from 'lucide-react';
import { ComparisonReport } from '../types';

interface EfficiencyReportModalProps {
  report: ComparisonReport;
  isOpen: boolean;
  onClose: () => void;
}

export const EfficiencyReportModal: React.FC<EfficiencyReportModalProps> = ({
  report,
  isOpen,
  onClose,
}) => {
  const [copied, setCopied] = useState(false);
  const [activeTab, setActiveTab] = useState<'summary' | 'detailed' | 'timeline'>('summary');

  if (!isOpen) return null;

  const { benchmark, cheonjiinMetrics, japaneseMetrics, winner, analysisNotes } = report;

  const formatWinner = (type: 'cheonjiin' | 'japanese' | 'tie') => {
    if (type === 'cheonjiin') return '🇰🇷 천지인 우세';
    if (type === 'japanese') return '🇯🇵 일본어 플릭 우세';
    return '🤝 대등 (Tie)';
  };

  const getWinnerColor = (type: 'cheonjiin' | 'japanese' | 'tie') => {
    if (type === 'cheonjiin') return 'text-sky-400 bg-sky-950/60 border-sky-800/80';
    if (type === 'japanese') return 'text-amber-400 bg-amber-950/60 border-amber-800/80';
    return 'text-slate-300 bg-slate-800 border-slate-700';
  };

  const generateMarkdownReport = () => {
    return `
# 📊 모바일 자판 효율성 비교 분석 보고서
**제시문:** ${benchmark.title}
- 한국어: ${benchmark.koreanText}
- 일본어: ${benchmark.japaneseText}

## 🏆 종합 평가 요약
- ⚡ **타이핑 속도(CPM):** ${formatWinner(winner.speed)} (천지인: ${cheonjiinMetrics.cpm} CPM vs 일본어: ${japaneseMetrics.cpm} CPM)
- 🎯 **타수 효율성(KSPC):** ${formatWinner(winner.efficiency)} (천지인: ${cheonjiinMetrics.kspc.toFixed(2)} vs 일본어: ${japaneseMetrics.kspc.toFixed(2)})
- 🖐 **인체공학 이동거리:** ${formatWinner(winner.ergonomics)} (천지인: ${cheonjiinMetrics.fingerDistanceMm}mm vs 일본어: ${japaneseMetrics.fingerDistanceMm}mm)
- 🎯 **정확도:** ${formatWinner(winner.accuracy)} (천지인: ${cheonjiinMetrics.accuracy}% vs 일본어: ${japaneseMetrics.accuracy}%)

## 📈 상세 지표 비교
| 지표 항목 | 🇰🇷 천지인 (Cheonjiin) | 🇯🇵 일본어 12키 (Flick) |
|---|---|---|
| 소요 시간 | ${cheonjiinMetrics.elapsedSeconds.toFixed(1)}초 | ${japaneseMetrics.elapsedSeconds.toFixed(1)}초 |
| 분당 타수 (CPM) | ${cheonjiinMetrics.cpm} CPM | ${japaneseMetrics.cpm} CPM |
| 1자당 타수 (KSPC) | ${cheonjiinMetrics.kspc.toFixed(2)} 타/자 | ${japaneseMetrics.kspc.toFixed(2)} 타/자 |
| 총 키 입력 횟수 | ${cheonjiinMetrics.totalKeystrokes} 회 | ${japaneseMetrics.totalKeystrokes} 회 |
| 백스페이스 횟수 | ${cheonjiinMetrics.backspaces} 회 | ${japaneseMetrics.backspaces} 회 |
| 추정 엄지 이동거리 | ${cheonjiinMetrics.fingerDistanceMm} mm | ${japaneseMetrics.fingerDistanceMm} mm |

## 💡 분석 인사이트
${analysisNotes.map((n) => `- ${n}`).join('\n')}
    `.trim();
  };

  const handleCopyReport = () => {
    navigator.clipboard.writeText(generateMarkdownReport());
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div
      id="modal-efficiency-report"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200"
    >
      <div className="relative w-full max-w-4xl max-h-[90vh] bg-slate-900 border border-slate-700/80 rounded-3xl shadow-2xl flex flex-col overflow-hidden">
        {/* Modal Header */}
        <div className="px-6 py-4 bg-slate-850 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-amber-500 to-indigo-600 flex items-center justify-center text-white shadow-md">
              <BarChart3 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold text-white flex items-center gap-2">
                입력 방식 효율성 비교 분석 보고서
                <span className="text-xs px-2 py-0.5 rounded-full bg-sky-950 text-sky-300 border border-sky-800 font-normal">
                  {benchmark.difficulty} 난이도
                </span>
              </h2>
              <p className="text-xs text-slate-400">
                천지인(조합형 오토마타) vs 일본어 12키(4방향 플릭 & 캔디데이트) 종합 효율 검증
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              id="btn-copy-report"
              onClick={handleCopyReport}
              className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 flex items-center gap-1.5 transition-colors border border-slate-700"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? '복사 완료' : '보고서 복사'}
            </button>
            <button
              id="btn-close-report-modal"
              onClick={onClose}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="px-6 pt-3 bg-slate-900 border-b border-slate-800 flex gap-2">
          <button
            onClick={() => setActiveTab('summary')}
            className={`px-4 py-2 text-xs font-bold rounded-t-xl transition-all border-b-2 ${
              activeTab === 'summary'
                ? 'bg-slate-800 text-sky-400 border-sky-400'
                : 'text-slate-400 hover:text-slate-200 border-transparent'
            }`}
          >
            📊 종합 평가 요약 (Executive Summary)
          </button>
          <button
            onClick={() => setActiveTab('detailed')}
            className={`px-4 py-2 text-xs font-bold rounded-t-xl transition-all border-b-2 ${
              activeTab === 'detailed'
                ? 'bg-slate-800 text-sky-400 border-sky-400'
                : 'text-slate-400 hover:text-slate-200 border-transparent'
            }`}
          >
            🔬 심층 지표 분석 (Deep Metrics)
          </button>
          <button
            onClick={() => setActiveTab('timeline')}
            className={`px-4 py-2 text-xs font-bold rounded-t-xl transition-all border-b-2 ${
              activeTab === 'timeline'
                ? 'bg-slate-800 text-sky-400 border-sky-400'
                : 'text-slate-400 hover:text-slate-200 border-transparent'
            }`}
          >
            ⏱️ 입력 로그 타임라인 (Keystroke Log)
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 p-6 overflow-y-auto space-y-6">
          {activeTab === 'summary' && (
            <>
              {/* Tested Sentences Banner */}
              <div className="p-4 rounded-2xl bg-slate-850 border border-slate-800 grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-3 bg-slate-900 rounded-xl border border-slate-800">
                  <div className="text-xs font-bold text-sky-400 mb-1 flex items-center gap-1.5">
                    <span>🇰🇷 한국어 천지인 목표문</span>
                  </div>
                  <p className="text-sm font-medium text-slate-200">{benchmark.koreanText}</p>
                </div>
                <div className="p-3 bg-slate-900 rounded-xl border border-slate-800">
                  <div className="text-xs font-bold text-amber-400 mb-1 flex items-center gap-1.5">
                    <span>🇯🇵 일본어 12키 플릭 목표문</span>
                  </div>
                  <p className="text-sm font-medium text-slate-200">{benchmark.japaneseText}</p>
                </div>
              </div>

              {/* 4 Winner Category Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {/* Speed Card */}
                <div className="p-4 rounded-2xl bg-slate-850 border border-slate-800 flex flex-col justify-between">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs text-slate-400 font-semibold flex items-center gap-1">
                      <Gauge className="w-3.5 h-3.5 text-sky-400" /> 속도 (CPM)
                    </span>
                    <Trophy className="w-4 h-4 text-amber-400" />
                  </div>
                  <div className={`px-2.5 py-1.5 rounded-xl border text-xs font-bold text-center ${getWinnerColor(winner.speed)}`}>
                    {formatWinner(winner.speed)}
                  </div>
                  <div className="mt-2 text-[11px] text-slate-400 flex justify-between">
                    <span>천: {cheonjiinMetrics.cpm}</span>
                    <span>일: {japaneseMetrics.cpm}</span>
                  </div>
                </div>

                {/* KSPC Card */}
                <div className="p-4 rounded-2xl bg-slate-850 border border-slate-800 flex flex-col justify-between">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs text-slate-400 font-semibold flex items-center gap-1">
                      <Zap className="w-3.5 h-3.5 text-amber-400" /> 타수 효율 (KSPC)
                    </span>
                    <Trophy className="w-4 h-4 text-amber-400" />
                  </div>
                  <div className={`px-2.5 py-1.5 rounded-xl border text-xs font-bold text-center ${getWinnerColor(winner.efficiency)}`}>
                    {formatWinner(winner.efficiency)}
                  </div>
                  <div className="mt-2 text-[11px] text-slate-400 flex justify-between">
                    <span>천: {cheonjiinMetrics.kspc.toFixed(2)}</span>
                    <span>일: {japaneseMetrics.kspc.toFixed(2)}</span>
                  </div>
                </div>

                {/* Accuracy Card */}
                <div className="p-4 rounded-2xl bg-slate-850 border border-slate-800 flex flex-col justify-between">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs text-slate-400 font-semibold flex items-center gap-1">
                      <Target className="w-3.5 h-3.5 text-emerald-400" /> 정확도
                    </span>
                    <Trophy className="w-4 h-4 text-amber-400" />
                  </div>
                  <div className={`px-2.5 py-1.5 rounded-xl border text-xs font-bold text-center ${getWinnerColor(winner.accuracy)}`}>
                    {formatWinner(winner.accuracy)}
                  </div>
                  <div className="mt-2 text-[11px] text-slate-400 flex justify-between">
                    <span>천: {cheonjiinMetrics.accuracy}%</span>
                    <span>일: {japaneseMetrics.accuracy}%</span>
                  </div>
                </div>

                {/* Ergonomics Card */}
                <div className="p-4 rounded-2xl bg-slate-850 border border-slate-800 flex flex-col justify-between">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs text-slate-400 font-semibold flex items-center gap-1">
                      <Smartphone className="w-3.5 h-3.5 text-indigo-400" /> 엄지 피로도
                    </span>
                    <Trophy className="w-4 h-4 text-amber-400" />
                  </div>
                  <div className={`px-2.5 py-1.5 rounded-xl border text-xs font-bold text-center ${getWinnerColor(winner.ergonomics)}`}>
                    {formatWinner(winner.ergonomics)}
                  </div>
                  <div className="mt-2 text-[11px] text-slate-400 flex justify-between">
                    <span>천: {cheonjiinMetrics.fingerDistanceMm}mm</span>
                    <span>일: {japaneseMetrics.fingerDistanceMm}mm</span>
                  </div>
                </div>
              </div>

              {/* Side-by-Side Visual Bar Comparisons */}
              <div className="p-5 rounded-2xl bg-slate-850 border border-slate-800 space-y-4">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-sky-400" />
                  핵심 지표 상대 비교 차트
                </h3>

                {/* CPM Comparison Bar */}
                <div>
                  <div className="flex justify-between text-xs text-slate-300 font-medium mb-1">
                    <span>분당 타수 (CPM, 높을수록 빠름)</span>
                    <div className="flex gap-4">
                      <span className="text-sky-400">천지인: {cheonjiinMetrics.cpm} CPM</span>
                      <span className="text-amber-400">일본어: {japaneseMetrics.cpm} CPM</span>
                    </div>
                  </div>
                  <div className="h-3 w-full bg-slate-950 rounded-full overflow-hidden flex gap-1 p-0.5">
                    <div
                      className="h-full bg-sky-500 rounded-full transition-all duration-500"
                      style={{
                        width: `${Math.min(
                          100,
                          (cheonjiinMetrics.cpm / Math.max(cheonjiinMetrics.cpm + japaneseMetrics.cpm, 1)) * 100
                        )}%`,
                      }}
                    />
                    <div
                      className="h-full bg-amber-500 rounded-full transition-all duration-500"
                      style={{
                        width: `${Math.min(
                          100,
                          (japaneseMetrics.cpm / Math.max(cheonjiinMetrics.cpm + japaneseMetrics.cpm, 1)) * 100
                        )}%`,
                      }}
                    />
                  </div>
                </div>

                {/* KSPC Comparison Bar */}
                <div>
                  <div className="flex justify-between text-xs text-slate-300 font-medium mb-1">
                    <span>KSPC (글자당 필요 타수, 낮을수록 효율적)</span>
                    <div className="flex gap-4">
                      <span className="text-sky-400">천지인: {cheonjiinMetrics.kspc.toFixed(2)}</span>
                      <span className="text-amber-400">일본어: {japaneseMetrics.kspc.toFixed(2)}</span>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <div className="h-2.5 bg-slate-950 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-sky-500 rounded-full"
                          style={{ width: `${Math.min(100, (cheonjiinMetrics.kspc / 5) * 100)}%` }}
                        />
                      </div>
                    </div>
                    <div className="space-y-1">
                      <div className="h-2.5 bg-slate-950 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-amber-500 rounded-full"
                          style={{ width: `${Math.min(100, (japaneseMetrics.kspc / 5) * 100)}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Analysis Notes / Insights */}
              <div className="p-5 rounded-2xl bg-slate-850 border border-slate-800">
                <h3 className="text-sm font-bold text-white flex items-center gap-2 mb-3">
                  <FileText className="w-4 h-4 text-emerald-400" />
                  입력 방식 비교 분석 보고 및 언어공학적 고찰
                </h3>
                <div className="space-y-2.5 text-xs text-slate-300 leading-relaxed">
                  {analysisNotes.map((note, idx) => (
                    <div key={idx} className="p-3 bg-slate-900/90 rounded-xl border border-slate-800 flex items-start gap-2.5">
                      <div className="w-5 h-5 rounded-full bg-sky-950 text-sky-400 flex items-center justify-center font-bold text-[10px] flex-shrink-0 mt-0.5 border border-sky-800">
                        {idx + 1}
                      </div>
                      <p>{note}</p>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {activeTab === 'detailed' && (
            <div className="space-y-6">
              {/* Detailed Metrics Table */}
              <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-850">
                <table className="w-full text-left text-xs text-slate-300">
                  <thead className="bg-slate-900 text-slate-400 border-b border-slate-800">
                    <tr>
                      <th className="px-4 py-3 font-bold">지표 항목 (Metric)</th>
                      <th className="px-4 py-3 font-bold text-sky-400">🇰🇷 천지인 (Cheonjiin)</th>
                      <th className="px-4 py-3 font-bold text-amber-400">🇯🇵 일본어 12키 플릭 (Japanese)</th>
                      <th className="px-4 py-3 font-bold">효율 우위</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800 font-medium">
                    <tr>
                      <td className="px-4 py-3 text-slate-400">소요 시간</td>
                      <td className="px-4 py-3 font-bold text-white">{cheonjiinMetrics.elapsedSeconds.toFixed(1)} 초</td>
                      <td className="px-4 py-3 font-bold text-white">{japaneseMetrics.elapsedSeconds.toFixed(1)} 초</td>
                      <td className="px-4 py-3 font-semibold">
                        {cheonjiinMetrics.elapsedSeconds < japaneseMetrics.elapsedSeconds ? '천지인 빠름' : '일본어 빠름'}
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-3 text-slate-400">분당 타수 (CPM)</td>
                      <td className="px-4 py-3 font-bold text-sky-400">{cheonjiinMetrics.cpm} CPM</td>
                      <td className="px-4 py-3 font-bold text-amber-400">{japaneseMetrics.cpm} CPM</td>
                      <td className="px-4 py-3 font-semibold">
                        {cheonjiinMetrics.cpm > japaneseMetrics.cpm ? '천지인 우위' : '일본어 우위'}
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-3 text-slate-400">글자당 타수 (KSPC)</td>
                      <td className="px-4 py-3 font-bold text-white">{cheonjiinMetrics.kspc.toFixed(2)} 타/자</td>
                      <td className="px-4 py-3 font-bold text-white">{japaneseMetrics.kspc.toFixed(2)} 타/자</td>
                      <td className="px-4 py-3 font-semibold">
                        {cheonjiinMetrics.kspc < japaneseMetrics.kspc ? '천지인 적음' : '일본어 적음'}
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-3 text-slate-400">총 키 입력 횟수</td>
                      <td className="px-4 py-3 font-bold text-white">{cheonjiinMetrics.totalKeystrokes} 회</td>
                      <td className="px-4 py-3 font-bold text-white">{japaneseMetrics.totalKeystrokes} 회</td>
                      <td className="px-4 py-3 font-semibold">
                        {cheonjiinMetrics.totalKeystrokes < japaneseMetrics.totalKeystrokes ? '천지인 적음' : '일본어 적음'}
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-3 text-slate-400">오타 수정 (Backspace)</td>
                      <td className="px-4 py-3 font-bold text-white">{cheonjiinMetrics.backspaces} 회</td>
                      <td className="px-4 py-3 font-bold text-white">{japaneseMetrics.backspaces} 회</td>
                      <td className="px-4 py-3 font-semibold">
                        {cheonjiinMetrics.backspaces < japaneseMetrics.backspaces ? '천지인 적음' : '일본어 적음'}
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-3 text-slate-400">추정 엄지 이동거리</td>
                      <td className="px-4 py-3 font-bold text-white">{cheonjiinMetrics.fingerDistanceMm} mm</td>
                      <td className="px-4 py-3 font-bold text-white">{japaneseMetrics.fingerDistanceMm} mm</td>
                      <td className="px-4 py-3 font-semibold">
                        {cheonjiinMetrics.fingerDistanceMm < japaneseMetrics.fingerDistanceMm ? '천지인 짧음' : '일본어 짧음'}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Structural Principles Comparison */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-2xl bg-slate-850 border border-slate-800">
                  <h4 className="text-xs font-bold text-sky-400 mb-2">🇰🇷 천지인 자판의 공학적 특성</h4>
                  <ul className="space-y-1.5 text-xs text-slate-300">
                    <li>• 기본 모음 3개(ㅣ, ㆍ, ㅡ)로 21개 한글 모음을 자유자재로 합성</li>
                    <li>• 7개 자음 키에 다중 매핑되어 연타(Cycle) 또는 띄어쓰기 딜레이 필요</li>
                    <li>• 종성(받침)과 다음 음절 초성 분할이 오토마타로 자동 처리</li>
                  </ul>
                </div>
                <div className="p-4 rounded-2xl bg-slate-850 border border-slate-800">
                  <h4 className="text-xs font-bold text-amber-400 mb-2">🇯🇵 일본어 12키 플릭의 공학적 특성</h4>
                  <ul className="space-y-1.5 text-xs text-slate-300">
                    <li>• 4방향 제스처(좌/상/우/하)로 1회 입력만으로 50음도 단번에 입력</li>
                    <li>• 予測変換(예측 변환/한자 후보) 선택 시 복합 어휘를 단 1클릭으로 치환</li>
                    <li>• 탁점/반탁점/촉음 변환을 위한 전용 변환키(゛゜小) 존재</li>
                  </ul>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'timeline' && (
            <div className="space-y-4">
              <p className="text-xs text-slate-400">
                양쪽 시뮬레이터에서 발생한 키스트로크 입력 순서 로그입니다.
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Cheonjiin Logs */}
                <div className="p-4 bg-slate-850 rounded-2xl border border-slate-800">
                  <h4 className="text-xs font-bold text-sky-400 mb-3 flex items-center justify-between">
                    <span>🇰🇷 천지인 입력 기록 ({cheonjiinMetrics.keystrokeLogs.length} 건)</span>
                  </h4>
                  <div className="max-h-60 overflow-y-auto space-y-1 text-xs">
                    {cheonjiinMetrics.keystrokeLogs.map((log, i) => (
                      <div key={i} className="flex justify-between px-2.5 py-1 bg-slate-900 rounded-lg text-slate-300">
                        <span className="font-mono text-sky-400 font-bold">Key: {log.key}</span>
                        <span className="text-slate-400">{log.isBackspace ? '⌫ Delete' : `"${log.charProduced}"`}</span>
                      </div>
                    ))}
                    {cheonjiinMetrics.keystrokeLogs.length === 0 && (
                      <div className="text-slate-500 italic text-center py-4">기록된 입력 없음</div>
                    )}
                  </div>
                </div>

                {/* Japanese Logs */}
                <div className="p-4 bg-slate-850 rounded-2xl border border-slate-800">
                  <h4 className="text-xs font-bold text-amber-400 mb-3 flex items-center justify-between">
                    <span>🇯🇵 일본어 입력 기록 ({japaneseMetrics.keystrokeLogs.length} 건)</span>
                  </h4>
                  <div className="max-h-60 overflow-y-auto space-y-1 text-xs">
                    {japaneseMetrics.keystrokeLogs.map((log, i) => (
                      <div key={i} className="flex justify-between px-2.5 py-1 bg-slate-900 rounded-lg text-slate-300">
                        <span className="font-mono text-amber-400 font-bold">Key: {log.key}</span>
                        <span className="text-slate-400">{log.isBackspace ? '⌫ Delete' : `"${log.charProduced}"`}</span>
                      </div>
                    ))}
                    {japaneseMetrics.keystrokeLogs.length === 0 && (
                      <div className="text-slate-500 italic text-center py-4">기록된 입력 없음</div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-4 bg-slate-850 border-t border-slate-800 flex items-center justify-between">
          <span className="text-xs text-slate-400">
            총 분석 지표: CPM, KSPC, 정확도, 피로도, 수정 비용
          </span>
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs transition-colors shadow-sm"
          >
            확인 및 닫기
          </button>
        </div>
      </div>
    </div>
  );
};
