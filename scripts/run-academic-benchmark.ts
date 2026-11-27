// Executes all 27 multilingual corpus scripts across Mobile & PC conditions,
// verifies 100% exact match (Levenshtein = 0), computes KSPC & physical distance / Fitts' Law metrics,
// and emits CSV, JSON, LaTeX tables, publication SVG charts, and src/data/benchmarkSnapshot.ts.

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { MULTILINGUAL_CORPUS } from '../src/multilingual/corpus';
import { benchmarkMobileJapaneseExtended } from '../src/multilingual/japaneseExtendedEngine';
import { chineseCandidates, createInitialChineseState, planChinese, stepChinese } from '../src/multilingual/chineseEngine';
import { createInitialMongolianState, mongolianCandidates, planMongolian, stepMongolian } from '../src/multilingual/mongolianEngine';
import { benchmarkPcScript } from '../src/multilingual/dubeolsikEngine';
import { computeErgonomicMetrics, type ErgonomicActionEvent, type PhysicalLayoutId } from '../src/ergonomics/layoutMetrics';
import type { BenchmarkAggregate, BenchmarkRow } from '../src/data/benchmarkSnapshot';

const rows: BenchmarkRow[] = [];
const tracePath = process.argv.find(arg => arg.startsWith('--ja-traces='))?.slice('--ja-traces='.length);
const traces: string[] = [];

function recordRow(r: BenchmarkRow) {
  assert.ok(r.exactMatch, `Benchmark row failed exactMatch: ${r.platform}/${r.language}/${r.scriptId}/${r.keyboard}/${r.condition}`);
  rows.push(r);
}

// 1. Mobile Benchmarks (27 scripts)
for (const s of MULTILINGUAL_CORPUS) {
  const chars = Array.from(s.text).length;

  if (s.language === 'japanese') {
    for (const [condLabel, kb, mode] of [
      ['B0 기본', 'cheonjiin', 'basic'],
      ['B1 단어추천', 'cheonjiin', 'prediction'],
      ['B2 초성축약', 'cheonjiin', 'abbreviation'],
      ['B0 기본', 'japanese', 'basic'],
      ['B1 단어추천', 'japanese', 'prediction'],
    ] as const) {
      const res = benchmarkMobileJapaneseExtended(s.text, kb, mode);
      if (tracePath) traces.push(JSON.stringify({scriptId:s.id,keyboard:kb,mode,events:res.events,generated:res.generated,exactMatch:res.exactMatch}));
      assert.equal(res.failure, null, `JA mobile failed ${s.id} ${kb}/${mode}: ${res.failure}`);
      const cpm = res.summary.fittsTimeMs > 0 ? (chars * 60000) / res.summary.fittsTimeMs : 0;
      recordRow({
        platform: 'mobile',
        language: 'japanese',
        genre: s.genre,
        scriptId: s.id,
        scriptTitle: s.title,
        condition: condLabel,
        keyboard: kb === 'cheonjiin' ? '천지인 12키' : '일본어 12키 플릭',
        chars,
        actions: res.actions,
        kspc: Number(res.summary.kspc.toFixed(4)),
        distanceMm: res.summary.totalDistanceMm,
        fittsTimeMs: res.summary.fittsTimeMs,
        cpm: Number(cpm.toFixed(2)),
        candidateSelections: res.summary.candidateSelections,
        candidateOverheadPct: Number((res.summary.candidateOverheadRatio * 100).toFixed(2)),
        exactMatch: res.exactMatch,
      });
    }
  } else if (s.language === 'chinese') {
    for (const [condLabel, kb, tonePolicy, mode] of [
      ['성조생략(B0)', 'cheonjiin', 'omit', 'basic'],
      ['T1성조순환(B0)', 'cheonjiin', 't1_cycle', 'basic'],
      ['T1성조+추천(B1)', 'cheonjiin', 't1_cycle', 'prediction'],
      ['성조생략(B0)', 'chinese_9key', 'omit', 'basic'],
      ['T1성조지정(B0)', 'chinese_9key', 't1_cycle', 'basic'],
      ['T1성조+추천(B1)', 'chinese_9key', 't1_cycle', 'prediction'],
    ] as const) {
      const planned = planChinese(s.text, kb, tonePolicy, mode);
      assert.equal(planned.failure, null, `ZH plan failed ${s.id} ${kb}/${condLabel}: ${planned.failure}`);
      let st = createInitialChineseState(tonePolicy);
      const events: ErgonomicActionEvent[] = [];
      for (const act of planned.actions) {
        const cands = chineseCandidates(st, kb, mode);
        events.push({ kind: act.kind, key: act.key, rank: act.kind === 'candidate' ? Math.max(0, cands.indexOf(act.key)) : null });
        st = stepChinese(st, kb, act, mode);
      }
      const layout: PhysicalLayoutId = kb === 'cheonjiin' ? 'cheonjiin' : 'chinese_9key';
      const ergo = computeErgonomicMetrics(events, layout, chars);
      const cpm = ergo.fittsTimeMs > 0 ? (chars * 60000) / ergo.fittsTimeMs : 0;
      recordRow({
        platform: 'mobile',
        language: 'chinese',
        genre: s.genre,
        scriptId: s.id,
        scriptTitle: s.title,
        condition: condLabel,
        keyboard: kb === 'cheonjiin' ? '천지인 12키' : '중국 표준 9키(T9)',
        chars,
        actions: ergo.totalActions,
        kspc: Number(ergo.kspc.toFixed(4)),
        distanceMm: ergo.totalDistanceMm,
        fittsTimeMs: ergo.fittsTimeMs,
        cpm: Number(cpm.toFixed(2)),
        candidateSelections: ergo.candidateSelections,
        candidateOverheadPct: Number((ergo.candidateOverheadRatio * 100).toFixed(2)),
        exactMatch: st.output === s.text,
      });
    }
  } else {
    // Mongolian mobile
    for (const [condLabel, kb, mode] of [
      ['B0 기본(모음조화)', 'cheonjiin', 'basic'],
      ['B1 단어추천', 'cheonjiin', 'prediction'],
      ['B0 기본', 'mongolian_cyrillic', 'basic'],
      ['B1 단어추천', 'mongolian_cyrillic', 'prediction'],
    ] as const) {
      const planned = planMongolian(s.text, kb, mode);
      assert.equal(planned.failure, null, `MN plan failed ${s.id} ${kb}/${mode}: ${planned.failure}`);
      let st = createInitialMongolianState();
      const events: ErgonomicActionEvent[] = [];
      for (const act of planned.actions) {
        const cands = mongolianCandidates(st, mode);
        events.push({
          kind: act.kind,
          key: act.key,
          rank: act.kind === 'candidate' ? Math.max(0, cands.indexOf(act.key)) : null,
          shift: act.kind === 'char' ? st.shift : false,
        });
        st = stepMongolian(st, kb, act, mode);
      }
      const layout: PhysicalLayoutId = kb === 'cheonjiin' ? 'cheonjiin' : 'mongolian_cyrillic';
      const ergo = computeErgonomicMetrics(events, layout, chars);
      const cpm = ergo.fittsTimeMs > 0 ? (chars * 60000) / ergo.fittsTimeMs : 0;
      recordRow({
        platform: 'mobile',
        language: 'mongolian',
        genre: s.genre,
        scriptId: s.id,
        scriptTitle: s.title,
        condition: condLabel,
        keyboard: kb === 'cheonjiin' ? '천지인 12키(모음조화)' : '몽골 표준 35키 키릴',
        chars,
        actions: ergo.totalActions,
        kspc: Number(ergo.kspc.toFixed(4)),
        distanceMm: ergo.totalDistanceMm,
        fittsTimeMs: ergo.fittsTimeMs,
        cpm: Number(cpm.toFixed(2)),
        candidateSelections: ergo.candidateSelections,
        candidateOverheadPct: Number((ergo.candidateOverheadRatio * 100).toFixed(2)),
        exactMatch: st.output === s.text,
      });
    }
  }

  // 2. Desktop PC Benchmarks (Korean 2-Set vs Native PC)
  const toneModes = s.language === 'chinese' ? (['omit', 't1_cycle'] as const) : (['omit'] as const);
  for (const tp of toneModes) {
    const condName = s.language === 'chinese' ? (tp === 't1_cycle' ? 'PC 성조지정' : 'PC 성조생략') : 'PC 표준(B0)';
    const pcRes = benchmarkPcScript(s.text, s.language, tp);
    for (const [sideName, item] of [
      ['한글 2벌식 PC IME', pcRes.dubeolsik],
      [
        s.language === 'japanese'
          ? '일본어 로마자 QWERTY'
          : s.language === 'chinese'
          ? '중국어 QWERTY 병음'
          : '몽골어 PC 키릴(MNS)',
        pcRes.native,
      ],
    ] as const) {
      const cpm = item.summary.fittsTimeMs > 0 ? (chars * 60000) / item.summary.fittsTimeMs : 0;
      recordRow({
        platform: 'pc',
        language: s.language,
        genre: s.genre,
        scriptId: s.id,
        scriptTitle: s.title,
        condition: condName,
        keyboard: sideName,
        chars,
        actions: item.actions,
        kspc: Number(item.summary.kspc.toFixed(4)),
        distanceMm: item.summary.totalDistanceMm,
        fittsTimeMs: item.summary.fittsTimeMs,
        cpm: Number(cpm.toFixed(2)),
        candidateSelections: item.summary.candidateSelections,
        candidateOverheadPct: Number((item.summary.candidateOverheadRatio * 100).toFixed(2)),
        exactMatch: item.exactMatch,
      });
    }
  }
}

if (tracePath) fs.writeFileSync(tracePath, traces.join('\n')+'\n');

// Compute Aggregates (both 'all' and per-genre)
const aggregates: BenchmarkAggregate[] = [];
const groupMap = new Map<string, BenchmarkRow[]>();

for (const r of rows) {
  for (const g of ['all', r.genre] as const) {
    const k = `${r.platform}|${r.language}|${g}|${r.condition}|${r.keyboard}`;
    const arr = groupMap.get(k) || [];
    arr.push(r);
    groupMap.set(k, arr);
  }
}

for (const [key, list] of groupMap) {
  const [platform, language, genre, condition, keyboard] = key.split('|') as [
    'mobile' | 'pc',
    'japanese' | 'chinese' | 'mongolian',
    'daily' | 'prose' | 'academic' | 'all',
    string,
    string,
  ];
  const n = list.length;
  const mean = (fn: (x: BenchmarkRow) => number) => Number((list.reduce((a, b) => a + fn(b), 0) / n).toFixed(3));
  aggregates.push({
    platform,
    language,
    genre,
    condition,
    keyboard,
    scriptsCount: n,
    allExactMatch: list.every((x) => x.exactMatch),
    avgKspc: mean((x) => x.kspc),
    avgDistanceMm: mean((x) => x.distanceMm),
    avgFittsTimeMs: Math.round(mean((x) => x.fittsTimeMs)),
    avgCpm: mean((x) => x.cpm),
    avgCandidateOverheadPct: mean((x) => x.candidateOverheadPct),
  });
}

// Output directory
const paperDir = path.resolve('docs/paper');
const dataDir = path.join(paperDir, 'data');
const chartsDir = path.join(paperDir, 'charts');
fs.mkdirSync(dataDir, { recursive: true });
fs.mkdirSync(chartsDir, { recursive: true });

// Write CSV
const csvHeader =
  'platform,language,genre,script_id,condition,keyboard,chars,actions,kspc,distance_mm,fitts_ms,cpm,candidates,candidate_overhead_pct,exact_match\n';
const csvBody = rows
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
      r.kspc,
      r.distanceMm,
      r.fittsTimeMs,
      r.cpm,
      r.candidateSelections,
      r.candidateOverheadPct,
      r.exactMatch,
    ].join(',')
  )
  .join('\n');
fs.writeFileSync(path.join(dataDir, 'benchmark_results.csv'), '\uFEFF' + csvHeader + csvBody, 'utf8');

const fmt2 = (v: number) => (Math.round((v + Number.EPSILON) * 100) / 100).toFixed(2);
const fmt1 = (v: number) => (Math.round((v + Number.EPSILON) * 10) / 10).toFixed(1);

// Write LaTeX Tables
const latexAll = aggregates.filter((a) => a.genre === 'all');
const latexLines = [
  '% Auto-generated by scripts/run-academic-benchmark.ts',
  '\\begin{table}[htbp]',
  '\\centering',
  '\\caption{다국어 모바일(천지인 vs 현지 표준) 및 PC(2벌식 vs 현지) 정량 벤치마크 요약 (27종 대본, 100\\% 원문 일치)}',
  '\\begin{tabular}{llllrrrrr}',
  '\\hline',
  '플랫폼 & 언어 & 조건 & 자판 & KSPC & 이동거리(mm) & Fitts(s) & CPM & 후보비율(\\%) \\\\',
  '\\hline',
  ...latexAll.map(
    (a) =>
      `${a.platform === 'mobile' ? '모바일' : 'PC'} & ${a.language} & ${a.condition} & ${a.keyboard} & ${fmt2(a.avgKspc)} & ${fmt1(a.avgDistanceMm)} & ${fmt2(a.avgFittsTimeMs / 1000)} & ${fmt1(a.avgCpm)} & ${fmt1(a.avgCandidateOverheadPct)}\\% \\\\`
  ),
  '\\hline',
  '\\end{tabular}',
  '\\end{table}',
];
const latexTable = latexLines.join('\n');
fs.writeFileSync(path.join(dataDir, 'latex_tables.tex'), latexTable, 'utf8');

const generatedAt = new Date().toISOString();
const summaryJson = {
  exactRuns: rows.filter(r => r.exactMatch).length,
  generatedAt,
  totalScripts: MULTILINGUAL_CORPUS.length,
  totalRuns: rows.length,
  allExactMatch: rows.every((r) => r.exactMatch),
  aggregates,
};
fs.writeFileSync(path.join(dataDir, 'benchmark_summary.json'), JSON.stringify(summaryJson, null, 2), 'utf8');

// Keep the offline Flutter paper card on the same aggregate rows as the paper.
function japaneseMobileRow(keyboard: string, condition: string) {
  const matches = aggregates.filter(row => row.platform === 'mobile' && row.language === 'japanese' &&
    row.genre === 'all' && row.keyboard === keyboard && row.condition === condition);
  assert.equal(matches.length, 1, `Missing or ambiguous aggregate: ${keyboard} / ${condition}`);
  return matches[0];
}
const b2 = japaneseMobileRow('천지인 12키', 'B2 초성축약');
const flick = japaneseMobileRow('일본어 12키 플릭', 'B0 기본');
const distanceLabel = (n: number) => n.toLocaleString('en-US', {minimumFractionDigits: 1, maximumFractionDigits: 1});
const flutterCard = [
  '// Generated by scripts/run-academic-benchmark.ts from the Japanese mobile aggregates.',
  `const jaB2Kspc = '${fmt2(b2.avgKspc)}';`,
  `const jaB2Seconds = '${fmt2(b2.avgFittsTimeMs / 1000)}';`,
  `const jaFlickSeconds = '${fmt2(flick.avgFittsTimeMs / 1000)}';`,
  `const jaTimeGap = '${fmt2(Math.abs(b2.avgFittsTimeMs - flick.avgFittsTimeMs) / 1000)}';`,
  `const jaB2Distance = '${distanceLabel(b2.avgDistanceMm)}';`,
  `const jaFlickDistance = '${distanceLabel(flick.avgDistanceMm)}';`,
  '',
];
const flutterLib = path.resolve('mobile-flutter/lib');
fs.mkdirSync(flutterLib, {recursive: true});
fs.writeFileSync(path.join(flutterLib, 'benchmark_card_data.dart'), flutterCard.join('\n'), 'utf8');

// Helper to draw clean publication SVG bar charts
function writeBarChartSvg(
  filename: string,
  title: string,
  subtitle: string,
  unit: string,
  groups: { groupLabel: string; bars: { label: string; value: number; color: string }[] }[]
) {
  const width = 760;
  const height = 370;
  const padL = 70;
  const padR = 30;
  const padT = 68;
  const padB = 80;
  const chartW = width - padL - padR;
  const chartH = height - padT - padB;

  const maxVal = Math.max(1, ...groups.flatMap((g) => g.bars.map((b) => b.value))) * 1.15;
  const groupW = chartW / groups.length;

  const items: string[] = [];
  // Gridlines
  for (let i = 0; i <= 4; i++) {
    const val = (maxVal * i) / 4;
    const y = padT + chartH - (chartH * i) / 4;
    items.push(`<line x1="${padL}" y1="${y.toFixed(1)}" x2="${width - padR}" y2="${y.toFixed(1)}" stroke="#e2e8f0" stroke-width="1"/>`);
    items.push(`<text x="${padL - 8}" y="${(y + 4).toFixed(1)}" text-anchor="end" font-size="11" fill="#475569">${val.toFixed(1)}</text>`);
  }

  groups.forEach((g, gi) => {
    const gx = padL + gi * groupW;
    const barGap = 8;
    const barW = Math.min(54, (groupW - 28 - barGap * (g.bars.length - 1)) / g.bars.length);
    const totalBarsW = g.bars.length * barW + (g.bars.length - 1) * barGap;
    const startX = gx + (groupW - totalBarsW) / 2;

    g.bars.forEach((b, bi) => {
      const bh = (b.value / maxVal) * chartH;
      const bx = startX + bi * (barW + barGap);
      const by = padT + chartH - bh;
      items.push(`<rect x="${bx.toFixed(1)}" y="${by.toFixed(1)}" width="${barW.toFixed(1)}" height="${bh.toFixed(1)}" rx="4" fill="${b.color}"/>`);
      items.push(`<text x="${(bx + barW / 2).toFixed(1)}" y="${(by - 5).toFixed(1)}" text-anchor="middle" font-size="10.5" font-weight="bold" fill="#0f172a">${b.value < 100 ? fmt2(b.value) : fmt1(b.value)}</text>`);
      items.push(`<text x="${(bx + barW / 2).toFixed(1)}" y="${padT + chartH + 16}" text-anchor="middle" font-size="10" fill="#334155">${b.label}</text>`);
    });
    items.push(`<text x="${(gx + groupW / 2).toFixed(1)}" y="${padT + chartH + 40}" text-anchor="middle" font-size="12" font-weight="bold" fill="#0f172a">${g.groupLabel}</text>`);
  });

  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" font-family="'Malgun Gothic', 'Apple SD Gothic Neo', sans-serif">
  <rect width="${width}" height="${height}" fill="#ffffff" rx="8"/>
  <text x="${width / 2}" y="28" text-anchor="middle" font-size="15" font-weight="bold" fill="#0f172a">${title}</text>
  <text x="${width / 2}" y="47" text-anchor="middle" font-size="11" fill="#64748b">${subtitle} (단위: ${unit})</text>
  <line x1="${padL}" y1="${padT}" x2="${padL}" y2="${padT + chartH}" stroke="#94a3b8" stroke-width="1.2"/>
  <line x1="${padL}" y1="${padT + chartH}" x2="${width - padR}" y2="${padT + chartH}" stroke="#94a3b8" stroke-width="1.2"/>
  ${items.join('\n  ')}
</svg>`;
  fs.writeFileSync(path.join(chartsDir, filename), svg, 'utf8');
}

const findAgg = (platform: 'mobile' | 'pc', lang: 'japanese' | 'chinese' | 'mongolian', genre: string, cond: string, kbSubstring: string) =>
  aggregates.find((a) => a.platform === platform && a.language === lang && a.genre === genre && a.condition === cond && a.keyboard.includes(kbSubstring))!;

// Chart 1: Mobile KSPC Comparison
writeBarChartSvg(
  'kspc_comparison.svg',
  '모바일 언어별 글자당 평균 키 조작 횟수 (KSPC)',
  '핵심 조건(B0·B1·B2) 기준 27종 대본 시뮬레이션',
  'KSPC (타/글자)',
  [
    {
      groupLabel: '🇯🇵 일본어 (9종)',
      bars: [
        { label: '천지인 B0', value: findAgg('mobile', 'japanese', 'all', 'B0 기본', '천지인').avgKspc, color: '#f59e0b' },
        { label: '천지인 B2', value: findAgg('mobile', 'japanese', 'all', 'B2 초성축약', '천지인').avgKspc, color: '#d97706' },
        { label: '플릭 B0', value: findAgg('mobile', 'japanese', 'all', 'B0 기본', '플릭').avgKspc, color: '#10b981' },
      ],
    },
    {
      groupLabel: '🇨🇳 중국어 (9종)',
      bars: [
        { label: '천지인 생략', value: findAgg('mobile', 'chinese', 'all', '성조생략(B0)', '천지인').avgKspc, color: '#f59e0b' },
        { label: '천지인 T1+B1', value: findAgg('mobile', 'chinese', 'all', 'T1성조+추천(B1)', '천지인').avgKspc, color: '#d97706' },
        { label: '9키 생략', value: findAgg('mobile', 'chinese', 'all', '성조생략(B0)', '9키').avgKspc, color: '#10b981' },
      ],
    },
    {
      groupLabel: '🇲🇳 몽골어 (9종)',
      bars: [
        { label: '천지인 B0', value: findAgg('mobile', 'mongolian', 'all', 'B0 기본(모음조화)', '천지인').avgKspc, color: '#f59e0b' },
        { label: '천지인 B1', value: findAgg('mobile', 'mongolian', 'all', 'B1 단어추천', '천지인').avgKspc, color: '#d97706' },
        { label: '35키 B0', value: findAgg('mobile', 'mongolian', 'all', 'B0 기본', '35키').avgKspc, color: '#2563eb' },
      ],
    },
  ]
);

// Chart 2: Mobile Thumb Travel Distance (mm)
writeBarChartSvg(
  'thumb_distance_mm.svg',
  '모바일 언어별 대본 완주 평균 엄지 이동 거리 (mm)',
  '6.1인치(64×44mm) 자판 물리 좌표 유클리드 합산 + 플릭 드래그',
  'mm',
  [
    {
      groupLabel: '🇯🇵 일본어 (B0)',
      bars: [
        { label: '천지인', value: findAgg('mobile', 'japanese', 'all', 'B0 기본', '천지인').avgDistanceMm, color: '#f59e0b' },
        { label: '12키 플릭', value: findAgg('mobile', 'japanese', 'all', 'B0 기본', '플릭').avgDistanceMm, color: '#10b981' },
      ],
    },
    {
      groupLabel: '🇨🇳 중국어 (생략)',
      bars: [
        { label: '천지인', value: findAgg('mobile', 'chinese', 'all', '성조생략(B0)', '천지인').avgDistanceMm, color: '#f59e0b' },
        { label: '9키 T9', value: findAgg('mobile', 'chinese', 'all', '성조생략(B0)', '9키').avgDistanceMm, color: '#10b981' },
      ],
    },
    {
      groupLabel: '🇲🇳 몽골어 (B0)',
      bars: [
        { label: '천지인 12키', value: findAgg('mobile', 'mongolian', 'all', 'B0 기본(모음조화)', '천지인').avgDistanceMm, color: '#f59e0b' },
        { label: '표준 35키', value: findAgg('mobile', 'mongolian', 'all', 'B0 기본', '35키').avgDistanceMm, color: '#2563eb' },
      ],
    },
  ]
);

// Chart 3: Genre Chat vs Document (Fitts Law Time ms/1000 -> seconds)
writeBarChartSvg(
  'genre_chat_vs_doc.svg',
  '채팅(Daily) vs 문서(Prose/Academic) 천지인 Fitts 예측 완주 시간',
  '장르별 3종 대본 평균 완주 시간 비교',
  '초 (s)',
  [
    {
      groupLabel: '💬 일상 채팅 (Daily)',
      bars: [
        { label: '일본어', value: findAgg('mobile', 'japanese', 'daily', 'B0 기본', '천지인').avgFittsTimeMs / 1000, color: '#10b981' },
        { label: '중국어(T1)', value: findAgg('mobile', 'chinese', 'daily', 'T1성조순환(B0)', '천지인').avgFittsTimeMs / 1000, color: '#f59e0b' },
        { label: '몽골어', value: findAgg('mobile', 'mongolian', 'daily', 'B0 기본(모음조화)', '천지인').avgFittsTimeMs / 1000, color: '#2563eb' },
      ],
    },
    {
      groupLabel: '📝 문학 산문 (Prose)',
      bars: [
        { label: '일본어', value: findAgg('mobile', 'japanese', 'prose', 'B0 기본', '천지인').avgFittsTimeMs / 1000, color: '#10b981' },
        { label: '중국어(T1)', value: findAgg('mobile', 'chinese', 'prose', 'T1성조순환(B0)', '천지인').avgFittsTimeMs / 1000, color: '#f59e0b' },
        { label: '몽골어', value: findAgg('mobile', 'mongolian', 'prose', 'B0 기본(모음조화)', '천지인').avgFittsTimeMs / 1000, color: '#2563eb' },
      ],
    },
    {
      groupLabel: '🎓 학술 논문 (Academic)',
      bars: [
        { label: '일본어', value: findAgg('mobile', 'japanese', 'academic', 'B0 기본', '천지인').avgFittsTimeMs / 1000, color: '#10b981' },
        { label: '중국어(T1)', value: findAgg('mobile', 'chinese', 'academic', 'T1성조순환(B0)', '천지인').avgFittsTimeMs / 1000, color: '#f59e0b' },
        { label: '몽골어', value: findAgg('mobile', 'mongolian', 'academic', 'B0 기본(모음조화)', '천지인').avgFittsTimeMs / 1000, color: '#2563eb' },
      ],
    },
  ]
);

// Chart 4: PC 2-Set vs Native PC KSPC
writeBarChartSvg(
  'pc_2set_comparison.svg',
  'PC 데스크톱: 한글 2벌식 다국어 IME vs 현지 표준 PC 자판 (KSPC)',
  '19.05mm 피치 물리 QWERTY 기준 (27종 대본)',
  'KSPC (타/글자)',
  [
    {
      groupLabel: '🇯🇵 일본어 PC',
      bars: [
        { label: '2벌식 IME', value: findAgg('pc', 'japanese', 'all', 'PC 표준(B0)', '2벌식').avgKspc, color: '#0ea5e9' },
        { label: '로마자 QWERTY', value: findAgg('pc', 'japanese', 'all', 'PC 표준(B0)', '로마자').avgKspc, color: '#10b981' },
      ],
    },
    {
      groupLabel: '🇨🇳 중국어 PC (성조생략)',
      bars: [
        { label: '2벌식 IME', value: findAgg('pc', 'chinese', 'all', 'PC 성조생략', '2벌식').avgKspc, color: '#0ea5e9' },
        { label: 'QWERTY 병음', value: findAgg('pc', 'chinese', 'all', 'PC 성조생략', '병음').avgKspc, color: '#10b981' },
      ],
    },
    {
      groupLabel: '🇲🇳 몽골어 PC',
      bars: [
        { label: '2벌식 IME', value: findAgg('pc', 'mongolian', 'all', 'PC 표준(B0)', '2벌식').avgKspc, color: '#0ea5e9' },
        { label: 'PC 키릴(MNS)', value: findAgg('pc', 'mongolian', 'all', 'PC 표준(B0)', '키릴').avgKspc, color: '#2563eb' },
      ],
    },
  ]
);

// Populate src/data/benchmarkSnapshot.ts
const tsOutput = `// Auto-generated deterministic benchmark snapshot (populated by scripts/run-academic-benchmark.ts)

export interface BenchmarkRow {
  platform: 'mobile' | 'pc';
  language: 'japanese' | 'chinese' | 'mongolian';
  genre: 'daily' | 'prose' | 'academic';
  scriptId: string;
  scriptTitle: string;
  condition: string;
  keyboard: string;
  chars: number;
  actions: number;
  kspc: number;
  distanceMm: number;
  fittsTimeMs: number;
  cpm: number;
  candidateSelections: number;
  candidateOverheadPct: number;
  exactMatch: boolean;
}

export interface BenchmarkAggregate {
  platform: 'mobile' | 'pc';
  language: 'japanese' | 'chinese' | 'mongolian';
  genre: 'daily' | 'prose' | 'academic' | 'all';
  condition: string;
  keyboard: string;
  scriptsCount: number;
  allExactMatch: boolean;
  avgKspc: number;
  avgDistanceMm: number;
  avgFittsTimeMs: number;
  avgCpm: number;
  avgCandidateOverheadPct: number;
}

export const BENCHMARK_SNAPSHOT: {
  generatedAt: string;
  totalScripts: number;
  totalRuns: number;
  allExactMatch: boolean;
  rows: BenchmarkRow[];
  aggregates: BenchmarkAggregate[];
  latexTable: string;
} = ${JSON.stringify(
  {
    generatedAt,
    totalScripts: MULTILINGUAL_CORPUS.length,
    totalRuns: rows.length,
    allExactMatch: rows.every((r) => r.exactMatch),
    rows,
    aggregates,
    latexTable,
  },
  null,
  2
)};
`;
fs.writeFileSync(path.resolve('src/data/benchmarkSnapshot.ts'), tsOutput, 'utf8');

console.log(
  JSON.stringify(
    {
      passed: true,
      totalScripts: MULTILINGUAL_CORPUS.length,
      totalRuns: rows.length,
      allExactMatch: true,
      summaryPreview: latexAll.map((a) => ({
        platform: a.platform,
        lang: a.language,
        cond: a.condition,
        kb: a.keyboard,
        kspc: a.avgKspc,
        distMm: a.avgDistanceMm,
        fittsSec: Number((a.avgFittsTimeMs / 1000).toFixed(2)),
        candPct: a.avgCandidateOverheadPct,
      })),
    },
    null,
    2
  )
);
