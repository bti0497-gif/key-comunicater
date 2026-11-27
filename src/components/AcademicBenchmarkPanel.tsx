// Academic Benchmark & Paper Data Explorer Panel (CSV Download & LaTeX Table Copy)

import React, { useState } from 'react';
import { BENCHMARK_SNAPSHOT } from '../data/benchmarkSnapshot';

export const AcademicBenchmarkPanel: React.FC = () => {
  const [platformFilter, setPlatformFilter] = useState<'all' | 'mobile' | 'pc'>('all');
  const [langFilter, setLangFilter] = useState<'all' | 'japanese' | 'chinese' | 'mongolian'>('all');
  const [copied, setCopied] = useState(false);

  const aggregates = BENCHMARK_SNAPSHOT.aggregates.filter(
    (a) =>
      a.genre === 'all' &&
      (platformFilter === 'all' || a.platform === platformFilter) &&
      (langFilter === 'all' || a.language === langFilter)
  );

  const rows = BENCHMARK_SNAPSHOT.rows.filter(
    (r) =>
      (platformFilter === 'all' || r.platform === platformFilter) &&
      (langFilter === 'all' || r.language === langFilter)
  );

  const downloadCsv = () => {
    const header =
      'platform,language,genre,script_id,condition,keyboard,chars,actions,kspc,distance_mm,fitts_ms,cpm,candidates,candidate_overhead_pct,exact_match\n';
    const body = rows
      .map((r) =>
        [
          r.platform,
          r.language,
          r.genre,
          r.scriptId,
          r.condition,
          r.keyboard,
          r.chars,
          r.actions,
          r.kspc.toFixed(4),
          r.distanceMm.toFixed(2),
          r.fittsTimeMs,
          r.cpm.toFixed(1),
          r.candidateSelections,
          r.candidateOverheadPct.toFixed(2),
          r.exactMatch,
        ].join(',')
      )
      .join('\n');
    const blob = new Blob([header + body], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `key-comunicater-benchmark-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const copyLatex = async () => {
    try {
      await navigator.clipboard.writeText(BENCHMARK_SNAPSHOT.latexTable);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors in headless environments
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-5">
      <section className="bg-slate-900 border border-slate-800 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold">학술 논문 벤치마크 데이터셋 ({BENCHMARK_SNAPSHOT.totalScripts}종 대본 · {BENCHMARK_SNAPSHOT.rows.filter(r => r.exactMatch).length}/{BENCHMARK_SNAPSHOT.totalRuns}회 원문 일치)</h2>
          <p className="text-xs text-slate-400 mt-1">
            생성 시각: {BENCHMARK_SNAPSHOT.generatedAt} · 총 실행 {BENCHMARK_SNAPSHOT.totalRuns}회 · 결정론적 상태 전이 엔진 + Fitts&apos; Law 물리 좌표(mm) 모델 (사람 실측과 구분)
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <select
            value={platformFilter}
            onChange={(e) => setPlatformFilter(e.target.value as typeof platformFilter)}
            className="bg-slate-800 rounded px-3 py-1.5 text-xs"
          >
            <option value="all">모바일 + PC 전체</option>
            <option value="mobile">모바일 (천지인 vs 현지)</option>
            <option value="pc">PC (2벌식 vs 현지)</option>
          </select>
          <select
            value={langFilter}
            onChange={(e) => setLangFilter(e.target.value as typeof langFilter)}
            className="bg-slate-800 rounded px-3 py-1.5 text-xs"
          >
            <option value="all">전체 언어 (일·중·몽)</option>
            <option value="japanese">일본어</option>
            <option value="chinese">중국어</option>
            <option value="mongolian">몽골어</option>
          </select>
          <button
            type="button"
            onClick={downloadCsv}
            className="bg-emerald-700 hover:bg-emerald-600 rounded px-3 py-1.5 text-xs font-semibold"
          >
            📥 CSV 다운로드
          </button>
          <button
            type="button"
            onClick={() => void copyLatex()}
            className="border border-slate-600 hover:bg-slate-800 rounded px-3 py-1.5 text-xs font-semibold"
          >
            {copied ? '✓ LaTeX 표 복사됨' : '📋 LaTeX 논문 표 복사'}
          </button>
        </div>
      </section>

      {/* Summary Aggregates Table */}
      <section className="bg-slate-900 border border-slate-800 rounded-xl p-5 overflow-x-auto">
        <h3 className="font-semibold text-sm mb-3">언어·플랫폼별 평균 요약</h3>
        <table className="w-full text-xs text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-700 text-slate-400">
              <th className="py-2 pr-3">플랫폼</th>
              <th className="py-2 pr-3">언어</th>
              <th className="py-2 pr-3">조건</th>
              <th className="py-2 pr-3">자판</th>
              <th className="py-2 pr-3">대본 수</th>
              <th className="py-2 pr-3">평균 KSPC</th>
              <th className="py-2 pr-3">평균 이동거리 (mm)</th>
              <th className="py-2 pr-3">Fitts 시간 (s)</th>
              <th className="py-2 pr-3">모델 CPM</th>
              <th className="py-2 pr-3">후보 비율 (%)</th>
              <th className="py-2">일치</th>
            </tr>
          </thead>
          <tbody>
            {aggregates.map((a, idx) => (
              <tr key={idx} className="border-b border-slate-800/80 hover:bg-slate-800/40">
                <td className="py-2 pr-3 font-medium">{a.platform === 'mobile' ? '스마트폰' : 'PC'}</td>
                <td className="py-2 pr-3">{a.language}</td>
                <td className="py-2 pr-3 text-slate-300">{a.condition}</td>
                <td className="py-2 pr-3 font-semibold text-amber-300">{a.keyboard}</td>
                <td className="py-2 pr-3 font-mono">{a.scriptsCount}</td>
                <td className="py-2 pr-3 font-mono">{a.avgKspc.toFixed(2)}</td>
                <td className="py-2 pr-3 font-mono text-sky-300">{a.avgDistanceMm.toFixed(1)}</td>
                <td className="py-2 pr-3 font-mono">{(a.avgFittsTimeMs / 1000).toFixed(2)}</td>
                <td className="py-2 pr-3 font-mono">{a.avgCpm.toFixed(1)}</td>
                <td className="py-2 pr-3 font-mono">{a.avgCandidateOverheadPct.toFixed(1)}%</td>
                <td className="py-2 text-emerald-400 font-bold">{a.allExactMatch ? '100%' : '일부 실패'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {/* Detailed per-script table */}
      <section className="bg-slate-900 border border-slate-800 rounded-xl p-5 overflow-x-auto">
        <h3 className="font-semibold text-sm mb-3">대본별 상세 시뮬레이션 결과 ({rows.length}건)</h3>
        <table className="w-full text-xs text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-700 text-slate-400">
              <th className="py-2 pr-2">ID</th>
              <th className="py-2 pr-2">장르</th>
              <th className="py-2 pr-2">자판</th>
              <th className="py-2 pr-2">조건</th>
              <th className="py-2 pr-2">글자수</th>
              <th className="py-2 pr-2">타수</th>
              <th className="py-2 pr-2">KSPC</th>
              <th className="py-2 pr-2">이동거리(mm)</th>
              <th className="py-2 pr-2">Fitts(ms)</th>
              <th className="py-2">일치</th>
            </tr>
          </thead>
          <tbody>
            {rows.slice(0, 120).map((r, i) => (
              <tr key={i} className="border-b border-slate-800/60">
                <td className="py-1.5 pr-2 font-mono">{r.scriptId}</td>
                <td className="py-1.5 pr-2">{r.genre}</td>
                <td className="py-1.5 pr-2">{r.keyboard}</td>
                <td className="py-1.5 pr-2 text-slate-400">{r.condition}</td>
                <td className="py-1.5 pr-2 font-mono">{r.chars}</td>
                <td className="py-1.5 pr-2 font-mono">{r.actions}</td>
                <td className="py-1.5 pr-2 font-mono">{r.kspc.toFixed(2)}</td>
                <td className="py-1.5 pr-2 font-mono">{r.distanceMm.toFixed(1)}</td>
                <td className="py-1.5 pr-2 font-mono">{r.fittsTimeMs}</td>
                <td className="py-1.5 text-emerald-400">{r.exactMatch ? '✓' : '✗'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
};
