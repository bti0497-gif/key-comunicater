// Extended Japanese Mobile Benchmark Engine (Cheonjiin vs 12-Key Flick) using JA_EXTENDED_DICT
// Supports B0 (basic), B1 (prediction), and B2 (Cheonjiin Choseong abbreviation) across all 9 Japanese corpus scripts.
// Leaves src/experiment/engine.ts and its frozen dictionaries completely untouched.

import {hangulActions, SYMBOLS} from '../experiment/engine';
import {JapaneseBenchmarkReplay, type JapaneseKeyboard} from './japaneseBenchmarkReplay';
import * as J from '../utils/japaneseFlick';
import { standardCodaTokens } from '../language-rules/japanese-coda';
import { JA_EXTENDED_DICT, readingToChoseongSeq } from './japaneseExtendedDict';
import { computeErgonomicMetrics, type ErgonomicActionEvent, type ErgonomicSummary } from '../ergonomics/layoutMetrics';
import type { ExperimentConditionMode } from './types';

function flickKanaActions(kana: string): ErgonomicActionEvent[] | null {
  let best: ErgonomicActionEvent[] | null = null;
  for (const key of Object.values(J.JAPANESE_KEYS)) {
    for (const dir of ['center', 'left', 'up', 'right', 'down'] as const) {
      let s = J.handleFlickInput(J.createInitialJapaneseState(), key.keyId, dir);
      const acts: ErgonomicActionEvent[] = [{ kind: 'flick', key: key.keyId, direction: dir }];
      for (let step = 0; step < 4; step++) {
        if (s.composingText === kana && (!best || acts.length < best.length)) best = [...acts];
        s = J.handleModifier(s);
        acts.push({ kind: 'modifier', key: 'modifier' });
      }
    }
  }
  return best;
}

function readingToFlickEvents(reading: string): ErgonomicActionEvent[] | null {
  const events: ErgonomicActionEvent[] = [];
  for (const ch of reading) {
    if (ch === 'ー') {
      events.push({ kind: 'flick', key: '0', direction: 'right' });
      continue;
    }
    const acts = flickKanaActions(ch);
    if (!acts) return null;
    events.push(...acts);
  }
  return events;
}

function readingToCheonjiinEvents(reading: string): ErgonomicActionEvent[] | null {
  const tokens: string[] = [];
  for (const part of reading.split(/(ー)/)) {
    const group = part === 'ー' ? [part] : standardCodaTokens(part);
    if (!group) return null;
    tokens.push(...group);
  }
  const events: ErgonomicActionEvent[] = [];
  for (const tok of tokens) {
    if (tok === 'ー' || tok === '-') {
      events.push({ kind: 'symbol', key: 'ー' });
      continue;
    }
    const acts = hangulActions(tok);
    if (!acts) return null;
    events.push(...acts, { kind: 'next', key: 'space' });
  }
  return events;
}

export interface ExtendedJapaneseResult {
  keyboard: 'cheonjiin' | 'japanese';
  mode: ExperimentConditionMode;
  generated: string;
  exactMatch: boolean;
  actions: number;
  events: ErgonomicActionEvent[];
  summary: ErgonomicSummary;
  failure: string | null;
}

const entries = Object.entries(JA_EXTENDED_DICT)
  .flatMap(([reading,list]) => list.map((surface, rank) => ({reading,surface,rank})))
  .sort((a,b) => b.surface.length-a.surface.length || a.rank-b.rank || a.reading.length-b.reading.length);

function planSegment(surface: string, reading: string, keyboard: JapaneseKeyboard, mode: ExperimentConditionMode) {
  const spell = keyboard === 'japanese' ? readingToFlickEvents : readingToCheonjiinEvents;
  function tryKeys(keys: ErgonomicActionEvent[] | null, maxRank: number, rawAllowed: boolean) {
    if (!keys?.length) return null;
    const state = new JapaneseBenchmarkReplay(keyboard,mode);
    for (const key of keys) state.step(key);
    if (rawAllowed && state.reading() === surface) return [...keys, {kind:'commit', key:'commit'}];
    const rank = state.candidates().indexOf(surface);
    return rank >= 0 && rank <= maxRank ? [...keys, {kind:'candidate',key:'candidate',rank}] : null;
  }
  if (mode === 'abbreviation' && keyboard === 'cheonjiin') {
    const initials = readingToChoseongSeq(reading);
    const keys: ErgonomicActionEvent[] = [];
    for (const initial of initials.slice(0,4)) {
      const presses = hangulActions(initial);
      if (!presses) break;
      keys.push(...presses,{kind:'next',key:'space'});
      const result = tryKeys(keys,4,false);
      if (result) return result;
    }
  }
  if (mode !== 'basic') {
    for (let n = 2; n < reading.length; n++) {
      const result = tryKeys(spell(reading.slice(0,n)),4,false);
      if (result) return result;
    }
  }
  return tryKeys(spell(reading),Infinity,true);
}

export function benchmarkMobileJapaneseExtended(text: string, keyboard: JapaneseKeyboard, mode: ExperimentConditionMode): ExtendedJapaneseResult {
  const events: ErgonomicActionEvent[] = [];
  let failure: string | null = null;
  for (let pos = 0; pos < text.length;) {
    const ch = String.fromCodePoint(text.codePointAt(pos)!);
    if (ch === ' ' || ch === '\n') {
      if (events.at(-1)?.kind === 'commit') events.pop();
      events.push(ch === ' ' ? {kind:'space',key:'space'} : {kind:'lineEnd',key:'lineEnd'});
      pos++;
      continue;
    }
    if (SYMBOLS.includes(ch)) {
      const keys = keyboard === 'japanese' ? flickKanaActions(ch) : null;
      events.push(...(keys ?? [{kind:'symbol',key:ch}]), {kind:'commit',key:'commit'});
      pos += ch.length;
      continue;
    }
    let matched = false;
    for (const item of entries) {
      if (!text.startsWith(item.surface,pos)) continue;
      const keys = planSegment(item.surface,J.katakanaToHiragana(item.reading),keyboard,mode);
      if (!keys) continue;
      events.push(...keys);
      pos += item.surface.length;
      matched = true;
      break;
    }
    if (matched) continue;
    const keys = planSegment(ch,J.katakanaToHiragana(ch),keyboard,mode);
    if (!keys) { failure = 'No physical input plan at offset '+pos; break; }
    events.push(...keys);
    pos += ch.length;
  }
  if (events.at(-1)?.kind === 'commit') events.pop();
  events.push({kind:'finish',key:'finish'});
  const replay = new JapaneseBenchmarkReplay(keyboard,mode);
  for (const key of events) replay.step(key);
  const generated = replay.output;
  return {keyboard,mode,events,generated,actions:events.length,exactMatch:!failure && generated===text,
    failure:failure ?? (generated===text ? null : 'Replay mismatch'),
    summary:computeErgonomicMetrics(events,keyboard,Array.from(generated).length)};
}
