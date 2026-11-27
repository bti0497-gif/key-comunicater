// On-device Personal & Couple Intelligence + Seamless Korean Shorthand Merger.
// Strictly 100% local/on-device (never uploads typed words or candidate selections to Firebase/telemetry).

import { KO_SHORTHAND_DICT, type ShorthandEntry, type ShorthandLang } from './koShorthandDict.ts';

const STORAGE_KEY = 'kc_personal_intel_v1';
const MAX_PAIRS = 500;
const MAX_APPS = 64;
const HALF_LIFE_MS = 30 * 24 * 60 * 60 * 1000; // 30-day decay window
const MAX_RECENT_TURNS = 3;

export type RegisterKind = 'polite' | 'casual';

interface StoredPairStat {
  count: number;
  lastUsedMs: number;
}

interface StoredContextProfile {
  /** Positive -> casual/couple preference, negative -> polite/formal preference */
  casualScore: number;
  politeScore: number;
  lastUsedMs: number;
}

interface StoredIntelSnapshot {
  version: 1;
  pairs: Record<string, StoredPairStat>; // key: `${ctx}\0${lang}\0${hangul}\0${target}`
  custom: Record<string, Record<string, Record<string, string[]>>>; // lang -> ko -> ctx -> targets
  contexts: Record<string, StoredContextProfile>;
}

const memoryFallbackStore = new Map<string, string>();
const recentTurnsByContext = new Map<string, string[]>();

function readStorageRaw(): string | null {
  try {
    if (typeof localStorage !== 'undefined') {
      return localStorage.getItem(STORAGE_KEY);
    }
  } catch {
    // Fallback to memory store in restricted contexts
  }
  return memoryFallbackStore.get(STORAGE_KEY) ?? null;
}

function writeStorageRaw(raw: string): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(STORAGE_KEY, raw);
      return;
    }
  } catch {
    // Fallback below
  }
  memoryFallbackStore.set(STORAGE_KEY, raw);
}

function emptySnapshot(): StoredIntelSnapshot {
  return { version: 1, pairs: {}, custom: {}, contexts: {} };
}

function loadSnapshot(): StoredIntelSnapshot {
  const raw = readStorageRaw();
  if (!raw) return emptySnapshot();
  try {
    const parsed = JSON.parse(raw) as Partial<StoredIntelSnapshot>;
    return {
      version: 1,
      pairs: parsed.pairs && typeof parsed.pairs === 'object' ? parsed.pairs : {},
      custom: parsed.custom && typeof parsed.custom === 'object' ? parsed.custom : {},
      contexts: parsed.contexts && typeof parsed.contexts === 'object' ? parsed.contexts : {},
    };
  } catch {
    return emptySnapshot();
  }
}

function pruneAndSaveSnapshot(snap: StoredIntelSnapshot): void {
  const pairEntries = Object.entries(snap.pairs);
  if (pairEntries.length > MAX_PAIRS) {
    pairEntries.sort((a, b) => b[1].lastUsedMs - a[1].lastUsedMs);
    snap.pairs = Object.fromEntries(pairEntries.slice(0, MAX_PAIRS));
  }
  const ctxEntries = Object.entries(snap.contexts);
  if (ctxEntries.length > MAX_APPS) {
    ctxEntries.sort((a, b) => b[1].lastUsedMs - a[1].lastUsedMs);
    snap.contexts = Object.fromEntries(ctxEntries.slice(0, MAX_APPS));
  }
  writeStorageRaw(JSON.stringify(snap));
}

export function normalizeContextKey(rawContext?: string | null): string {
  const cleaned = (rawContext || 'default').trim().toLowerCase();
  return cleaned || 'default';
}

export function defaultAppRegisterBias(contextKey: string): number {
  const ctx = normalizeContextKey(contextKey);
  if (/(kakao|line|whatsapp|instagram|telegram|wechat|discord|messenger|chat)/.test(ctx)) {
    return 0.35;
  }
  if (/(mail|gm|outlook|slack|teams|office|docs|work|doc)/.test(ctx)) {
    return -0.35;
  }
  return 0;
}

export function inferRegisterFromText(lang: ShorthandLang, text: string): RegisterKind | null {
  const s = text.trim();
  if (!s) return null;
  if (lang === 'ja') {
    if (/(です|ます|ました|ません|ください|ございます|お願い|申し訳|さん$)/.test(s)) {
      return 'polite';
    }
    if (/(ちゃん$|くん$|マジ|やばい|だよ|だね|かな|よね|笑|ｗ|草|ありがと$|ごめん$)/.test(s)) {
      return 'casual';
    }
  } else if (lang === 'zh') {
    if (/(您|请|请问|谢谢您|不好意思|非常感谢|抱歉)/.test(s)) {
      return 'polite';
    }
    if (/(呀$|啦$|咯$|嘛$|哟$|呢$|宝贝|亲爱的|死我了|yyds|牛啊)/.test(s)) {
      return 'casual';
    }
  } else if (lang === 'mn') {
    if (/(байна уу|гяр|баярлалаа|уучлаарай|хүсье|танайд)/.test(s.toLowerCase())) {
      return 'polite';
    }
    if (/(шүү|даа|ээ$|аа$|минь|юм бэ|чихлээ|хайраа)/.test(s.toLowerCase())) {
      return 'casual';
    }
  }
  return null;
}

function getLiveSessionBias(lang: ShorthandLang, contextKey: string): number {
  const turns = recentTurnsByContext.get(normalizeContextKey(contextKey));
  if (!turns || turns.length === 0) return 0;
  let bias = 0;
  for (let i = 0; i < turns.length; i++) {
    const reg = inferRegisterFromText(lang, turns[i]);
    const weight = 0.25 * ((i + 1) / turns.length);
    if (reg === 'casual') bias += weight;
    else if (reg === 'polite') bias -= weight;
  }
  return bias;
}

function decayedCount(stat: StoredPairStat | undefined, nowMs: number): number {
  if (!stat) return 0;
  const age = Math.max(0, nowMs - stat.lastUsedMs);
  return stat.count * Math.exp(-age / HALF_LIFE_MS);
}

function shorthandCandidatesForEntry(
  entry: ShorthandEntry | undefined,
  customTargets: string[],
  snap: StoredIntelSnapshot,
  lang: ShorthandLang,
  hangulKey: string,
  contextKey: string,
  nowMs: number,
  privateMode: boolean
): { candidates: string[]; topPersonalScore: number } {
  const pool = new Map<string, { reg: RegisterKind | 'custom'; baseRank: number }>();
  if (entry) {
    entry.polite.forEach((w, idx) => {
      if (!pool.has(w)) pool.set(w, { reg: 'polite', baseRank: idx });
    });
    entry.casual.forEach((w, idx) => {
      if (!pool.has(w)) pool.set(w, { reg: 'casual', baseRank: idx });
    });
  }
  customTargets.forEach((w, idx) => {
    if (!pool.has(w)) pool.set(w, { reg: 'custom', baseRank: idx });
  });
  if (pool.size === 0) return { candidates: [], topPersonalScore: 0 };

  const ctx = normalizeContextKey(contextKey);
  const profile = privateMode ? undefined : snap.contexts[ctx];
  const appLearnedBias = profile ? (profile.casualScore - profile.politeScore) * 0.45 : 0;
  const liveBias = privateMode ? 0 : getLiveSessionBias(lang, ctx);
  const registerBias = defaultAppRegisterBias(ctx) + appLearnedBias + liveBias;

  let topPersonalScore = 0;
  const scored = Array.from(pool.entries()).map(([word, meta], insertOrder) => {
    const appStat = snap.pairs[`${ctx}\0${lang}\0${hangulKey}\0${word}`];
    const defStat = ctx === 'default' ? undefined : snap.pairs[`default\0${lang}\0${hangulKey}\0${word}`];
    const personalApp = decayedCount(appStat, nowMs) * 2.0;
    const personalGlobal = decayedCount(defStat, nowMs) * 0.45;
    if (personalApp + personalGlobal > topPersonalScore) {
      topPersonalScore = personalApp + personalGlobal;
    }

    let regScore = 0;
    if (meta.reg === 'casual') {
      regScore = registerBias > 0 ? registerBias * 1.4 : registerBias * 0.4 - 0.1;
    } else if (meta.reg === 'polite') {
      regScore = registerBias < 0 ? -registerBias * 1.4 : -registerBias * 0.4 + 0.15;
    } else {
      regScore = 0.6;
    }

    const total = personalApp + personalGlobal + regScore - meta.baseRank * 0.05;
    return { word, total, insertOrder };
  });

  scored.sort((a, b) => b.total - a.total || a.insertOrder - b.insertOrder);
  return {
    candidates: scored.map((x) => x.word),
    topPersonalScore,
  };
}

export interface MergeCandidatesOptions {
  lang: ShorthandLang;
  hangulKey: string;
  phoneticCandidates: string[];
  hasExactPhoneticHit: boolean;
  contextKey?: string | null;
  privateMode?: boolean;
  maxResults?: number;
}

/**
 * Seamlessly merges Korean semantic shorthand candidates with target phonetic candidates.
 * Never adds artificial badges/tags like "[한]" so foreign & native choices feel unified.
 */
export function mergeInteractiveCandidates(opts: MergeCandidatesOptions): string[] {
  const maxResults = opts.maxResults ?? 8;
  const cleanKey = opts.hangulKey.trim();
  const basePhonetic = opts.phoneticCandidates.filter(Boolean);
  if (!cleanKey) return basePhonetic.slice(0, maxResults);

  const nowMs = Date.now();
  const ctx = normalizeContextKey(opts.contextKey);
  const snap = opts.privateMode ? emptySnapshot() : loadSnapshot();

  // Rank phonetic candidates with gentle personal frequency boost while preserving default order
  const rankedPhonetic = basePhonetic
    .map((word, idx) => {
      const pScore = opts.privateMode
        ? 0
        : decayedCount(snap.pairs[`${ctx}\0${opts.lang}\0${cleanKey}\0${word}`], nowMs) * 1.5;
      return { word, idx, pScore };
    })
    .sort((a, b) => (Math.floor(b.pScore * 10) !== Math.floor(a.pScore * 10) ? b.pScore - a.pScore : a.idx - b.idx))
    .map((x) => x.word);

  const entry = KO_SHORTHAND_DICT[opts.lang][cleanKey];
  const customForKey = opts.privateMode ? {} : snap.custom[opts.lang]?.[cleanKey] ?? {};
  const customTargets = Array.from(
    new Set([...(customForKey[ctx] ?? []), ...(ctx === 'default' ? [] : customForKey['default'] ?? [])])
  );

  const { candidates: shorthandCands, topPersonalScore } = shorthandCandidatesForEntry(
    entry,
    customTargets,
    snap,
    opts.lang,
    cleanKey,
    ctx,
    nowMs,
    Boolean(opts.privateMode)
  );

  if (shorthandCands.length === 0) {
    return rankedPhonetic.slice(0, maxResults);
  }

  const out: string[] = [];
  const add = (w: string) => {
    if (w && !out.includes(w)) out.push(w);
  };

  if (!opts.hasExactPhoneticHit || topPersonalScore >= 3.0) {
    for (const s of shorthandCands) add(s);
    for (const p of rankedPhonetic) add(p);
  } else {
    if (rankedPhonetic.length > 0) add(rankedPhonetic[0]);
    for (const s of shorthandCands) add(s);
    for (const p of rankedPhonetic.slice(1)) add(p);
  }

  return out.slice(0, maxResults);
}

export function getShorthandCandidateSet(
  lang: ShorthandLang,
  hangulKey: string,
  contextKey?: string | null,
  privateMode = false
): Set<string> {
  const cleanKey = hangulKey.trim();
  const out = new Set<string>();
  const entry = KO_SHORTHAND_DICT[lang][cleanKey];
  if (entry) {
    entry.polite.forEach((w) => out.add(w));
    entry.casual.forEach((w) => out.add(w));
  }
  if (!privateMode) {
    const snap = loadSnapshot();
    const ctx = normalizeContextKey(contextKey);
    const customForKey = snap.custom[lang]?.[cleanKey] ?? {};
    for (const w of customForKey[ctx] ?? []) out.add(w);
    for (const w of customForKey['default'] ?? []) out.add(w);
  }
  return out;
}

export function recordInteractiveSelection(opts: {
  lang: ShorthandLang;
  hangulKey: string;
  selected: string;
  contextKey?: string | null;
  privateMode?: boolean;
}): void {
  const selected = opts.selected.trim();
  if (!selected || opts.privateMode) return;

  const ctx = normalizeContextKey(opts.contextKey);
  const turns = recentTurnsByContext.get(ctx) ?? [];
  turns.push(selected);
  if (turns.length > MAX_RECENT_TURNS) turns.shift();
  recentTurnsByContext.set(ctx, turns);

  const cleanKey = opts.hangulKey.trim();
  if (!cleanKey) return;

  const nowMs = Date.now();
  const snap = loadSnapshot();
  const pairKey = `${ctx}\0${opts.lang}\0${cleanKey}\0${selected}`;
  const cur = snap.pairs[pairKey];
  snap.pairs[pairKey] = { count: (cur?.count ?? 0) + 1, lastUsedMs: nowMs };

  const entry = KO_SHORTHAND_DICT[opts.lang][cleanKey];
  let matchedReg: RegisterKind | null = null;
  if (entry) {
    const isCasual = entry.casual.includes(selected);
    const isPolite = entry.polite.includes(selected);
    if (isCasual && !isPolite) matchedReg = 'casual';
    else if (isPolite && !isCasual) matchedReg = 'polite';
  }
  if (!matchedReg) {
    matchedReg = inferRegisterFromText(opts.lang, selected);
  }

  if (matchedReg) {
    const prof = snap.contexts[ctx] ?? { casualScore: 0, politeScore: 0, lastUsedMs: nowMs };
    if (matchedReg === 'casual') {
      prof.casualScore = Math.min(20, prof.casualScore * 0.9 + 1.0);
      prof.politeScore = prof.politeScore * 0.9;
    } else {
      prof.politeScore = Math.min(20, prof.politeScore * 0.9 + 1.0);
      prof.casualScore = prof.casualScore * 0.9;
    }
    prof.lastUsedMs = nowMs;
    snap.contexts[ctx] = prof;
  }

  pruneAndSaveSnapshot(snap);
}

export function recordCustomShorthand(opts: {
  lang: ShorthandLang;
  hangulKey: string;
  target: string;
  contextKey?: string | null;
  privateMode?: boolean;
}): void {
  const cleanKey = opts.hangulKey.trim();
  const target = opts.target.trim();
  if (!cleanKey || !target || opts.privateMode) return;
  const ctx = normalizeContextKey(opts.contextKey);
  const snap = loadSnapshot();
  snap.custom[opts.lang] ??= {};
  snap.custom[opts.lang]![cleanKey] ??= {};
  snap.custom[opts.lang]![cleanKey]![ctx] ??= [];
  const list = snap.custom[opts.lang]![cleanKey]![ctx]!;
  if (!list.includes(target)) list.unshift(target);
  snap.pairs[`${ctx}\0${opts.lang}\0${cleanKey}\0${target}`] = {
    count: (snap.pairs[`${ctx}\0${opts.lang}\0${cleanKey}\0${target}`]?.count ?? 0) + 1,
    lastUsedMs: Date.now(),
  };
  pruneAndSaveSnapshot(snap);
}

export function resetSessionContext(contextKey?: string | null): void {
  if (contextKey) {
    recentTurnsByContext.delete(normalizeContextKey(contextKey));
  } else {
    recentTurnsByContext.clear();
  }
}

export function resetPersonalIntelligenceForTest(): void {
  recentTurnsByContext.clear();
  memoryFallbackStore.clear();
  try {
    if (typeof localStorage !== 'undefined' && typeof localStorage.removeItem === 'function') {
      localStorage.removeItem(STORAGE_KEY);
    } else if (typeof localStorage !== 'undefined') {
      localStorage.setItem(STORAGE_KEY, '');
    }
  } catch {
    // Ignore storage error
  }
}
