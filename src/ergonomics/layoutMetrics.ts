// Physical geometry (mm) and Fitts' Law / ergonomic telemetry across mobile & PC keyboards.
// Preserves src/experiment/engine.ts untouched by computing metrics purely from logged actions.

import type { Track } from '../experiment/engine';

export type PhysicalLayoutId =
  | 'cheonjiin'
  | 'japanese'
  | 'chinese_9key'
  | 'mongolian_cyrillic'
  | 'dubeolsik_pc'
  | 'romaji_pc'
  | 'pinyin_pc'
  | 'cyrillic_pc';

export interface KeyGeometry {
  xMm: number;
  yMm: number;
  widthMm: number;
  heightMm: number;
}

export interface ErgonomicActionEvent {
  kind: string;
  key: string;
  direction?: 'center' | 'left' | 'up' | 'right' | 'down';
  rank?: number | null;
  shift?: boolean;
}

export interface ErgonomicSummary {
  layout: PhysicalLayoutId;
  totalActions: number;
  outputChars: number;
  kspc: number;
  travelDistanceMm: number;
  flickDragMm: number;
  totalDistanceMm: number;
  avgDistancePerActionMm: number;
  avgDistancePerCharMm: number;
  fittsTimeMs: number;
  sameKeyRepeats: number;
  candidateSelections: number;
  candidateOverheadRatio: number;
  averageTargetWidthMm: number;
}

// Standard 6.1" smartphone keyboard area: 64mm wide x 44mm tall (4 cols x 4 rows)
const GRID_4X4_X = [8, 24, 40, 56] as const;
const GRID_4X4_Y = [5.5, 16.5, 27.5, 38.5] as const;

function gridCell(col: number, row: number, widthMm = 15, heightMm = 10): KeyGeometry {
  return { xMm: GRID_4X4_X[col], yMm: GRID_4X4_Y[row], widthMm, heightMm };
}

export const CHEONJIIN_GEOMETRY: Record<string, KeyGeometry> = {
  'ㅣ': gridCell(0, 0),
  'ㆍ': gridCell(1, 0),
  'ㅡ': gridCell(2, 0),
  backspace: gridCell(3, 0),
  'ㄱㅋ': gridCell(0, 1),
  'ㄴㄹ': gridCell(1, 1),
  'ㄷㅌ': gridCell(2, 1),
  enter: gridCell(3, 1),
  '\n': gridCell(3, 1),
  'ㅂㅍ': gridCell(0, 2),
  'ㅅㅎ': gridCell(1, 2),
  'ㅈㅊ': gridCell(2, 2),
  punct: gridCell(3, 2),
  shift: gridCell(0, 3, 7.2, 10),
  '!#1': gridCell(0, 3, 7.2, 10),
  lang: gridCell(0, 3, 7.2, 10),
  'ㅇㅁ': gridCell(1, 3),
  space: gridCell(2, 3),
  next: gridCell(2, 3),
  hanja: gridCell(3, 3),
  toneCycle: gridCell(3, 3),
  toneNeutral: { xMm: 22, yMm: -13, widthMm: 10, heightMm: 6 },
  toneClear: { xMm: 34, yMm: -13, widthMm: 10, heightMm: 6 },
  candidate: { xMm: 24, yMm: -6, widthMm: 18, heightMm: 7 },
  commit: { xMm: 32, yMm: -13, widthMm: 30, heightMm: 6 },
  lineEnd: { xMm: 58, yMm: -16, widthMm: 8, heightMm: 8 },
  finish: { xMm: 58, yMm: -16, widthMm: 8, heightMm: 8 },
  symbol: { xMm: 32, yMm: -19, widthMm: 10, heightMm: 6 },
};

export const JAPANESE_FLICK_GEOMETRY: Record<string, KeyGeometry> = {
  '1': gridCell(0, 0),
  '2': gridCell(1, 0),
  '3': gridCell(2, 0),
  backspace: gridCell(3, 0),
  '4': gridCell(0, 1),
  '5': gridCell(1, 1),
  '6': gridCell(2, 1),
  enter: gridCell(3, 1),
  '\n': gridCell(3, 1),
  '7': gridCell(0, 2),
  '8': gridCell(1, 2),
  '9': gridCell(2, 2),
  modifier: gridCell(3, 2),
  mode: gridCell(0, 3),
  '0': gridCell(1, 3),
  space: gridCell(2, 3),
  next: gridCell(2, 3),
  punct: gridCell(3, 3),
  candidate: { xMm: 24, yMm: -6, widthMm: 18, heightMm: 7 },
  commit: { xMm: 32, yMm: -13, widthMm: 30, heightMm: 6 },
  lineEnd: { xMm: 58, yMm: -16, widthMm: 8, heightMm: 8 },
  finish: { xMm: 58, yMm: -16, widthMm: 8, heightMm: 8 },
  symbol: { xMm: 32, yMm: -19, widthMm: 10, heightMm: 6 },
};

export const CHINESE_9KEY_GEOMETRY: Record<string, KeyGeometry> = {
  '1': gridCell(0, 0),
  punct: gridCell(0, 0),
  '2': gridCell(1, 0),
  '3': gridCell(2, 0),
  backspace: gridCell(3, 0),
  '4': gridCell(0, 1),
  '5': gridCell(1, 1),
  '6': gridCell(2, 1),
  enter: gridCell(3, 1),
  '\n': gridCell(3, 1),
  '7': gridCell(0, 2),
  '8': gridCell(1, 2),
  '9': gridCell(2, 2),
  space: gridCell(3, 2),
  next: gridCell(3, 2),
  sym: gridCell(0, 3),
  '0': gridCell(1, 3),
  toneCycle: gridCell(2, 3),
  send: gridCell(3, 3),
  finish: gridCell(3, 3),
  lineEnd: gridCell(3, 3),
  syllable: { xMm: 28, yMm: -5.5, widthMm: 14, heightMm: 6 },
  candidate: { xMm: 24, yMm: -12, widthMm: 16, heightMm: 7 },
  commit: { xMm: 32, yMm: -18, widthMm: 28, heightMm: 6 },
  symbol: { xMm: 32, yMm: -18, widthMm: 10, heightMm: 6 },
};

// Authentic 35-letter dense mobile Cyrillic keyboard (12 narrow columns across 64mm -> widthMm = 5.0mm)
const MN_ROW_0 = ['ф', 'ц', 'у', 'ж', 'э', 'н', 'г', 'ш', 'ү', 'з', 'к', 'ъ'];
const MN_ROW_1 = ['й', 'ы', 'б', 'ө', 'а', 'х', 'р', 'о', 'л', 'д', 'п', 'е'];
const MN_ROW_2 = ['shift', 'я', 'ч', 'ё', 'с', 'м', 'и', 'т', 'ь', 'в', 'ю', 'backspace'];

export const MONGOLIAN_CYRILLIC_GEOMETRY: Record<string, KeyGeometry> = (() => {
  const map: Record<string, KeyGeometry> = {};
  const colStep = 64 / 12; // 5.333mm
  MN_ROW_0.forEach((k, i) => {
    map[k] = { xMm: colStep * (i + 0.5), yMm: 5.5, widthMm: 5.0, heightMm: 9.8 };
  });
  MN_ROW_1.forEach((k, i) => {
    map[k] = { xMm: colStep * (i + 0.5), yMm: 16.5, widthMm: 5.0, heightMm: 9.8 };
  });
  MN_ROW_2.forEach((k, i) => {
    map[k] = { xMm: colStep * (i + 0.5), yMm: 27.5, widthMm: 5.0, heightMm: 9.8 };
  });
  // Row 3: щ, comma, space, period/question, enter
  map['щ'] = { xMm: colStep * 0.5, yMm: 38.5, widthMm: 5.0, heightMm: 9.8 };
  map[','] = { xMm: 10.5, yMm: 38.5, widthMm: 6.5, heightMm: 9.8 };
  map['space'] = { xMm: 31, yMm: 38.5, widthMm: 26, heightMm: 9.8 };
  map['next'] = { xMm: 31, yMm: 38.5, widthMm: 26, heightMm: 9.8 };
  map['.'] = { xMm: 48, yMm: 38.5, widthMm: 6.5, heightMm: 9.8 };
  map['enter'] = { xMm: 57.5, yMm: 38.5, widthMm: 11, heightMm: 9.8 };
  map['\n'] = { xMm: 57.5, yMm: 38.5, widthMm: 11, heightMm: 9.8 };
  map['candidate'] = { xMm: 24, yMm: -6, widthMm: 18, heightMm: 7 };
  map['commit'] = { xMm: 32, yMm: -13, widthMm: 28, heightMm: 6 };
  map['lineEnd'] = { xMm: 58, yMm: -16, widthMm: 8, heightMm: 8 };
  map['finish'] = { xMm: 58, yMm: -16, widthMm: 8, heightMm: 8 };
  map['symbol'] = { xMm: 48, yMm: 38.5, widthMm: 6.5, heightMm: 9.8 };
  return map;
})();

// Standard 19.05mm pitch ANSI/KS PC keyboard geometry
const PC_PITCH = 19.05;
const PC_ROWS: { row: number; offset: number; keys: string[] }[] = [
  { row: 0, offset: 0, keys: ['`', '1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-', '=', 'backspace'] },
  { row: 1, offset: 9.5, keys: ['tab', 'q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p', '[', ']', '\\'] },
  { row: 2, offset: 14.3, keys: ['caps', 'a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l', ';', "'", 'enter'] },
  { row: 3, offset: 23.8, keys: ['shift', 'z', 'x', 'c', 'v', 'b', 'n', 'm', ',', '.', '/', 'rshift'] },
];

export const PC_QWERTY_GEOMETRY: Record<string, KeyGeometry> = (() => {
  const map: Record<string, KeyGeometry> = {};
  for (const { row, offset, keys } of PC_ROWS) {
    keys.forEach((k, col) => {
      map[k] = { xMm: offset + col * PC_PITCH, yMm: row * PC_PITCH, widthMm: 18, heightMm: 18 };
    });
  }
  map['\n'] = map['enter'];
  map['space'] = { xMm: 115, yMm: 4 * PC_PITCH, widthMm: 110, heightMm: 18 };
  map['next'] = map['space'];
  map[' '] = map['space'];
  map['candidate'] = { xMm: 95, yMm: -18, widthMm: 24, heightMm: 14 };
  map['commit'] = map['space'];
  map['lineEnd'] = map['enter'];
  map['finish'] = map['enter'];
  map['symbol'] = { xMm: 180, yMm: 3 * PC_PITCH, widthMm: 18, heightMm: 18 };
  return map;
})();

function geometryTable(layout: PhysicalLayoutId): Record<string, KeyGeometry> {
  switch (layout) {
    case 'cheonjiin':
      return CHEONJIIN_GEOMETRY;
    case 'japanese':
      return JAPANESE_FLICK_GEOMETRY;
    case 'chinese_9key':
      return CHINESE_9KEY_GEOMETRY;
    case 'mongolian_cyrillic':
      return MONGOLIAN_CYRILLIC_GEOMETRY;
    case 'dubeolsik_pc':
    case 'romaji_pc':
    case 'pinyin_pc':
    case 'cyrillic_pc':
      return PC_QWERTY_GEOMETRY;
  }
}

const FLICK_DRAG_MM = 10;
const FLICK_OFFSET: Record<NonNullable<ErgonomicActionEvent['direction']>, { dx: number; dy: number }> = {
  center: { dx: 0, dy: 0 },
  left: { dx: -FLICK_DRAG_MM, dy: 0 },
  up: { dx: 0, dy: -FLICK_DRAG_MM },
  right: { dx: FLICK_DRAG_MM, dy: 0 },
  down: { dx: 0, dy: FLICK_DRAG_MM },
};

function resolveKeyGeometry(layout: PhysicalLayoutId, ev: ErgonomicActionEvent): KeyGeometry {
  const table = geometryTable(layout);
  const isPc = layout.endsWith('_pc');
  if (ev.kind === 'candidate') {
    if (isPc) {
      const rank = Math.max(0, ev.rank ?? 0);
      if (rank === 0) return table.space;
      return table[String(Math.min(9, rank + 1))] || table.space;
    }
    const base = table.candidate || { xMm: 24, yMm: -6, widthMm: 16, heightMm: 7 };
    const rankShift = Math.max(0, ev.rank ?? 0) * (base.widthMm + 2);
    return { ...base, xMm: Math.min(58, base.xMm + rankShift) };
  }
  if (ev.kind === 'syllable') {
    const base = table.syllable || { xMm: 28, yMm: -5.5, widthMm: 14, heightMm: 6 };
    const rankShift = Math.max(0, ev.rank ?? 0) * 12;
    return isPc ? { ...base, xMm: base.xMm + rankShift } : { ...base, xMm: Math.min(58, base.xMm + rankShift) };
  }
  if (ev.kind === 'lineEnd') {
    return ev.key === '\n' ? (table['\n'] || table.enter) : (table.finish || table.lineEnd || table.enter);
  }
  if (ev.kind === 'commit') return table.commit || table.space;
  if (ev.kind === 'next' || ev.kind === 'space') return table.space;
  if (ev.kind === 'backspace') return table.backspace;
  if (ev.kind === 'modifier') return table.modifier || table.shift || table.space;
  if (ev.kind === 'toneCycle' || ev.kind === 'toneNeutral' || ev.kind === 'toneClear') {
    return table[ev.kind] || table.toneCycle || table.hanja;
  }
  const lower = ev.key.toLowerCase();
  if (table[ev.key]) return table[ev.key];
  if (table[lower]) return table[lower];
  if (ev.kind === 'symbol') return table.symbol || table.punct || { xMm: 56, yMm: 27.5, widthMm: 15, heightMm: 10 };
  return { xMm: 32, yMm: 22, widthMm: layout === 'mongolian_cyrillic' ? 5.0 : 15, heightMm: 10 };
}

function euclidean(a: { xMm: number; yMm: number }, b: { xMm: number; yMm: number }): number {
  return Math.hypot(b.xMm - a.xMm, b.yMm - a.yMm);
}

export function computeErgonomicMetrics(
  events: ErgonomicActionEvent[],
  layout: PhysicalLayoutId,
  outputChars: number
): ErgonomicSummary {
  if (events.length === 0) {
    return {
      layout,
      totalActions: 0,
      outputChars,
      kspc: 0,
      travelDistanceMm: 0,
      flickDragMm: 0,
      totalDistanceMm: 0,
      avgDistancePerActionMm: 0,
      avgDistancePerCharMm: 0,
      fittsTimeMs: 0,
      sameKeyRepeats: 0,
      candidateSelections: 0,
      candidateOverheadRatio: 0,
      averageTargetWidthMm: 0,
    };
  }

  let travelDistanceMm = 0;
  let flickDragMm = 0;
  let fittsTimeMs = 0;
  let sameKeyRepeats = 0;
  let candidateSelections = 0;
  let widthSum = 0;
  let prevPos: { xMm: number; yMm: number } | null = null;
  let prevKeyToken: string | null = null;

  for (const ev of events) {
    const geom = resolveKeyGeometry(layout, ev);
    widthSum += geom.widthMm;

    if (ev.kind === 'candidate') candidateSelections++;

    // Add shift travel if needed on PC/dense keyboards
    let reachStart = prevPos;
    if (ev.shift && prevPos) {
      const shiftGeom = geometryTable(layout).shift;
      if (shiftGeom) {
        const dShift = euclidean(prevPos, shiftGeom);
        travelDistanceMm += dShift;
        fittsTimeMs += 50 + 150 * Math.log2(dShift / shiftGeom.widthMm + 1);
        reachStart = { xMm: shiftGeom.xMm, yMm: shiftGeom.yMm };
      }
    }

    const keyToken = `${ev.kind}:${ev.key}`;
    if (reachStart === null) {
      // First press starts near home key: 0 travel, base tap dwell
      fittsTimeMs += 110;
    } else {
      const d = euclidean(reachStart, geom);
      if (d < 0.01 && prevKeyToken === keyToken) {
        sameKeyRepeats++;
        fittsTimeMs += 75;
      } else {
        travelDistanceMm += d;
        fittsTimeMs += 50 + 150 * Math.log2(d / geom.widthMm + 1);
      }
    }

    // Directional flick adds swipe distance and end-position displacement
    if (ev.kind === 'flick' && ev.direction && ev.direction !== 'center') {
      const vec = FLICK_OFFSET[ev.direction];
      flickDragMm += FLICK_DRAG_MM;
      fittsTimeMs += 50 + 150 * Math.log2(FLICK_DRAG_MM / geom.widthMm + 1);
      prevPos = { xMm: geom.xMm + vec.dx, yMm: geom.yMm + vec.dy };
    } else {
      prevPos = { xMm: geom.xMm, yMm: geom.yMm };
    }

    // Visual scan penalty for candidate search & rank
    if (ev.kind === 'candidate') {
      fittsTimeMs += 160 + Math.max(0, ev.rank ?? 0) * 60;
    }

    prevKeyToken = keyToken;
  }

  const totalActions = events.length;
  const totalDistanceMm = travelDistanceMm + flickDragMm;
  const chars = Math.max(outputChars, 0);

  return {
    layout,
    totalActions,
    outputChars: chars,
    kspc: chars > 0 ? totalActions / chars : 0,
    travelDistanceMm: Number(travelDistanceMm.toFixed(2)),
    flickDragMm: Number(flickDragMm.toFixed(2)),
    totalDistanceMm: Number(totalDistanceMm.toFixed(2)),
    avgDistancePerActionMm: Number((totalDistanceMm / totalActions).toFixed(2)),
    avgDistancePerCharMm: chars > 0 ? Number((totalDistanceMm / chars).toFixed(2)) : 0,
    fittsTimeMs: Math.round(fittsTimeMs),
    sameKeyRepeats,
    candidateSelections,
    candidateOverheadRatio: totalActions > 0 ? Number((candidateSelections / totalActions).toFixed(4)) : 0,
    averageTargetWidthMm: Number((widthSum / totalActions).toFixed(2)),
  };
}

/** Compute real ergonomic metrics from an existing Japanese experiment Track without altering engine.ts */
export function computeJapaneseTrackErgonomics(track: Track, outputChars: number): ErgonomicSummary {
  const events: ErgonomicActionEvent[] = track.logs.map((log) => ({
    kind: log.action.kind,
    key: log.action.key,
    direction: log.action.direction,
    rank: log.rank,
  }));
  return computeErgonomicMetrics(events, track.keyboard, outputChars);
}
