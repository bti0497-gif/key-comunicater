// Korean 2-Set (두벌식) Physical Keyboard Automata & Multilingual PC IME Engine (Stage 3 / M4)
// Shares the exact same language conversion rules as Cheonjiin across Japanese, Chinese, and Mongolian.

import { decodeCodaText } from '../language-rules/japanese-coda';
import { orthographyForReading } from '../language-rules/japanese-orthography';
import { hangulInputToHiragana } from '../utils/hangulToKana';
import { lookupExtendedJapaneseByChoseong, lookupExtendedJapaneseCandidates, JA_EXTENDED_DICT } from './japaneseExtendedDict';
import { CHINESE_DICT_ENTRIES, lookupChineseCandidates } from './chineseDict';
import { HANGUL_TO_PINYIN_MAP, PINYIN_TO_PRIMARY_HANGUL } from './chineseEngine';
import { computeErgonomicMetrics, type ErgonomicActionEvent, type ErgonomicSummary } from '../ergonomics/layoutMetrics';
import type { MultilingualLanguage, TonePolicy, ToneValue } from './types';

// Standard KS X 5002 Korean 2-Set key mapping (US QWERTY physical key -> Hangul jamo)
export const DUBEOLSIK_KEY_MAP: Record<string, string> = {
  q: 'ㅂ', Q: 'ㅃ',
  w: 'ㅈ', W: 'ㅉ',
  e: 'ㄷ', E: 'ㄸ',
  r: 'ㄱ', R: 'ㄲ',
  t: 'ㅅ', T: 'ㅆ',
  y: 'ㅛ', Y: 'ㅛ',
  u: 'ㅕ', U: 'ㅕ',
  i: 'ㅑ', I: 'ㅑ',
  o: 'ㅐ', O: 'ㅒ',
  p: 'ㅔ', P: 'ㅖ',
  a: 'ㅁ', A: 'ㅁ',
  s: 'ㄴ', S: 'ㄴ',
  d: 'ㅇ', D: 'ㅇ',
  f: 'ㄹ', F: 'ㄹ',
  g: 'ㅎ', G: 'ㅎ',
  h: 'ㅗ', H: 'ㅗ',
  j: 'ㅓ', J: 'ㅓ',
  k: 'ㅏ', K: 'ㅏ',
  l: 'ㅣ', L: 'ㅣ',
  z: 'ㅋ', Z: 'ㅋ',
  x: 'ㅌ', X: 'ㅌ',
  c: 'ㅊ', C: 'ㅊ',
  v: 'ㅍ', V: 'ㅍ',
  b: 'ㅠ', B: 'ㅠ',
  n: 'ㅜ', N: 'ㅜ',
  m: 'ㅡ', M: 'ㅡ',
};

export const JAMO_TO_DUBEOLSIK_KEY: Record<string, string> = (() => {
  const m: Record<string, string> = {};
  for (const [k, v] of Object.entries(DUBEOLSIK_KEY_MAP)) {
    if (!m[v]) m[v] = k;
  }
  return m;
})();

const CHOSEONG = Array.from('ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ');
const JUNGSEONG = Array.from('ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ');
const JONGSEONG = ['', ...Array.from('ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ')];

const VOWEL_COMBINE_2SET: Record<string, string> = {
  'ㅗ+ㅏ': 'ㅘ', 'ㅗ+ㅐ': 'ㅙ', 'ㅗ+ㅣ': 'ㅚ',
  'ㅜ+ㅓ': 'ㅝ', 'ㅜ+ㅔ': 'ㅞ', 'ㅜ+ㅣ': 'ㅟ',
  'ㅡ+ㅣ': 'ㅢ',
};
const VOWEL_SPLIT_2SET: Record<string, [string, string]> = {
  'ㅘ': ['ㅗ', 'ㅏ'], 'ㅙ': ['ㅗ', 'ㅐ'], 'ㅚ': ['ㅗ', 'ㅣ'],
  'ㅝ': ['ㅜ', 'ㅓ'], 'ㅞ': ['ㅜ', 'ㅔ'], 'ㅟ': ['ㅜ', 'ㅣ'],
  'ㅢ': ['ㅡ', 'ㅣ'],
};
const JONG_COMBINE_2SET: Record<string, string> = {
  'ㄱ+ㅅ': 'ㄳ', 'ㄴ+ㅈ': 'ㄵ', 'ㄴ+ㅎ': 'ㄶ',
  'ㄹ+ㄱ': 'ㄺ', 'ㄹ+ㅁ': 'ㄻ', 'ㄹ+ㅂ': 'ㄼ', 'ㄹ+ㅅ': 'ㄽ', 'ㄹ+ㅌ': 'ㄾ', 'ㄹ+ㅍ': 'ㄿ', 'ㄹ+ㅎ': 'ㅀ',
  'ㅂ+ㅅ': 'ㅄ',
};
const JONG_SPLIT_2SET: Record<string, [string, string]> = {
  'ㄳ': ['ㄱ', 'ㅅ'], 'ㄵ': ['ㄴ', 'ㅈ'], 'ㄶ': ['ㄴ', 'ㅎ'],
  'ㄺ': ['ㄹ', 'ㄱ'], 'ㄻ': ['ㄹ', 'ㅁ'], 'ㄼ': ['ㄹ', 'ㅂ'], 'ㄽ': ['ㄹ', 'ㅅ'], 'ㄾ': ['ㄹ', 'ㅌ'], 'ㄿ': ['ㄹ', 'ㅍ'], 'ㅀ': ['ㄹ', 'ㅎ'],
  'ㅄ': ['ㅂ', 'ㅅ'],
};

function isConsonant(j: string): boolean {
  return CHOSEONG.includes(j);
}

function isVowel(j: string): boolean {
  return JUNGSEONG.includes(j);
}

function composeSyllable(cho: string | null, jung: string | null, jong: string | null): string {
  if (cho && jung) {
    const ci = CHOSEONG.indexOf(cho);
    const ji = JUNGSEONG.indexOf(jung);
    const ti = jong ? JONGSEONG.indexOf(jong) : 0;
    if (ci >= 0 && ji >= 0 && ti >= 0) {
      return String.fromCharCode(0xac00 + (ci * 21 + ji) * 28 + ti);
    }
  }
  return (cho || '') + (jung || '') + (jong || '');
}

export interface Hangul2SetState {
  committed: string;
  cho: string | null;
  jung: string | null;
  jong: string | null;
}

export function createInitial2SetState(): Hangul2SetState {
  return { committed: '', cho: null, jung: null, jong: null };
}

export function get2SetComposing(s: Hangul2SetState): string {
  return composeSyllable(s.cho, s.jung, s.jong);
}

export function get2SetFullText(s: Hangul2SetState): string {
  return s.committed + get2SetComposing(s);
}

export function commit2Set(s: Hangul2SetState): Hangul2SetState {
  return { committed: get2SetFullText(s), cho: null, jung: null, jong: null };
}

export function handle2SetJamo(s: Hangul2SetState, jamo: string): Hangul2SetState {
  if (isConsonant(jamo)) {
    if (!s.cho && !s.jung) {
      return { ...s, cho: jamo };
    }
    if (s.cho && !s.jung) {
      return { committed: s.committed + s.cho, cho: jamo, jung: null, jong: null };
    }
    if (!s.cho && s.jung) {
      return { committed: s.committed + s.jung, cho: jamo, jung: null, jong: null };
    }
    if (s.cho && s.jung && !s.jong) {
      if (JONGSEONG.includes(jamo)) {
        return { ...s, jong: jamo };
      }
      return { committed: get2SetFullText(s), cho: jamo, jung: null, jong: null };
    }
    if (s.cho && s.jung && s.jong) {
      const combined = JONG_COMBINE_2SET[`${s.jong}+${jamo}`];
      if (combined) {
        return { ...s, jong: combined };
      }
      return { committed: get2SetFullText(s), cho: jamo, jung: null, jong: null };
    }
  }

  if (isVowel(jamo)) {
    if (s.cho && s.jung && s.jong) {
      if (JONG_SPLIT_2SET[s.jong]) {
        const [j1, j2] = JONG_SPLIT_2SET[s.jong];
        return {
          committed: s.committed + composeSyllable(s.cho, s.jung, j1),
          cho: j2,
          jung: jamo,
          jong: null,
        };
      }
      return {
        committed: s.committed + composeSyllable(s.cho, s.jung, null),
        cho: s.jong,
        jung: jamo,
        jong: null,
      };
    }
    if (!s.jung) {
      return { ...s, jung: jamo };
    }
    const vComb = VOWEL_COMBINE_2SET[`${s.jung}+${jamo}`];
    if (vComb) {
      return { ...s, jung: vComb };
    }
    return { committed: get2SetFullText(s), cho: null, jung: jamo, jong: null };
  }

  return { committed: get2SetFullText(s) + jamo, cho: null, jung: null, jong: null };
}

export function handle2SetBackspace(s: Hangul2SetState): Hangul2SetState {
  if (s.jong) {
    if (JONG_SPLIT_2SET[s.jong]) {
      return { ...s, jong: JONG_SPLIT_2SET[s.jong][0] };
    }
    return { ...s, jong: null };
  }
  if (s.jung) {
    if (VOWEL_SPLIT_2SET[s.jung]) {
      return { ...s, jung: VOWEL_SPLIT_2SET[s.jung][0] };
    }
    return { ...s, jung: null };
  }
  if (s.cho) {
    return { ...s, cho: null };
  }
  if (s.committed.length > 0) {
    return { ...s, committed: s.committed.slice(0, -1) };
  }
  return s;
}

// Convert Hangul syllable string to 2-Set QWERTY key sequence
export function hangulTo2SetKeys(hangul: string): string[] | null {
  const keys: string[] = [];
  for (const ch of hangul) {
    const code = ch.charCodeAt(0) - 0xac00;
    if (code >= 0 && code < 11172) {
      const cho = CHOSEONG[Math.floor(code / 588)];
      const jung = JUNGSEONG[Math.floor((code % 588) / 28)];
      const jong = JONGSEONG[code % 28];

      const kCho = JAMO_TO_DUBEOLSIK_KEY[cho];
      if (!kCho) return null;
      keys.push(kCho);

      if (VOWEL_SPLIT_2SET[jung]) {
        const [v1, v2] = VOWEL_SPLIT_2SET[jung];
        keys.push(JAMO_TO_DUBEOLSIK_KEY[v1], JAMO_TO_DUBEOLSIK_KEY[v2]);
      } else {
        keys.push(JAMO_TO_DUBEOLSIK_KEY[jung]);
      }

      if (jong) {
        if (JONG_SPLIT_2SET[jong]) {
          const [j1, j2] = JONG_SPLIT_2SET[jong];
          keys.push(JAMO_TO_DUBEOLSIK_KEY[j1], JAMO_TO_DUBEOLSIK_KEY[j2]);
        } else {
          keys.push(JAMO_TO_DUBEOLSIK_KEY[jong]);
        }
      }
    } else if (JAMO_TO_DUBEOLSIK_KEY[ch]) {
      keys.push(JAMO_TO_DUBEOLSIK_KEY[ch]);
    } else if (ch === '-' || ch === 'ー') {
      keys.push('-');
    } else {
      return null;
    }
  }
  return keys;
}

// =========================================================================
// Shared Language Conversion Rules on top of 2-Set Hangul
// =========================================================================

export function dubeolsikJapaneseReading(hangulText: string): string {
  if (!hangulText) return '';
  const coda = decodeCodaText(hangulText);
  if (coda.complete) return coda.reading;
  return hangulInputToHiragana(hangulText);
}

export function dubeolsikJapaneseCandidates(hangulText: string): string[] {
  if (/^[ㄱ-ㅎ]{2,}$/.test(hangulText)) {
    return lookupExtendedJapaneseByChoseong(Array.from(hangulText));
  }
  const reading = dubeolsikJapaneseReading(hangulText);
  if (!reading) return [];
  const ortho = orthographyForReading(reading);
  const base = lookupExtendedJapaneseCandidates(reading, true);
  return [...new Set([...ortho.alternatives, ...base])];
}

export function dubeolsikChineseCandidates(
  hangulChunks: { hangul: string; tone: ToneValue }[],
  tonePolicy: TonePolicy
): string[] {
  const full = hangulChunks.map((c) => c.hangul).join('');
  if (!full) return [];
  const charTones: ToneValue[] = [];
  for (const chunk of hangulChunks) {
    for (let i = 0; i < chunk.hangul.length; i++) charTones.push(chunk.tone);
  }
  const results: string[] = [];
  const seen = new Set<string>();

  function dfs(pos: number, syls: string[], tones: ToneValue[]) {
    if (results.length >= 20) return;
    if (pos === full.length) {
      for (const h of lookupChineseCandidates(syls, tones, tonePolicy, true)) {
        if (!seen.has(h)) {
          seen.add(h);
          results.push(h);
        }
      }
      return;
    }
    for (const len of [2, 1]) {
      const sub = full.slice(pos, pos + len);
      if (sub.length !== len) continue;
      const mapped = HANGUL_TO_PINYIN_MAP[sub];
      if (!mapped) continue;
      const t = charTones.slice(pos, pos + len).find((x) => x !== 0) ?? 0;
      for (const py of mapped) {
        dfs(pos + len, [...syls, py], [...tones, t]);
      }
    }
  }
  dfs(0, [], []);
  return results.slice(0, 12);
}

// 100% bijective 2-Set Hangul Jamo -> 35 Mongolian Cyrillic Letters
export const JAMO_TO_MONGOLIAN: Record<string, string> = {
  // 13 Vowels (Vowel-harmony aligned)
  'ㅏ': 'а', 'ㅑ': 'я',
  'ㅗ': 'о', 'ㅛ': 'ё',
  'ㅜ': 'у', 'ㅠ': 'ю',
  'ㅓ': 'э', 'ㅕ': 'е',
  'ㅚ': 'ө', 'ㅟ': 'ү',
  'ㅣ': 'и', 'ㅐ': 'й', 'ㅡ': 'ы',
  'ㅘ': 'оа', 'ㅙ': 'ой', 'ㅝ': 'уэ', 'ㅞ': 'уь', 'ㅢ': 'ыи',
  // 22 Consonants & Signs
  'ㄱ': 'г', 'ㅎ': 'х', 'ㅋ': 'к',
  'ㄴ': 'н', 'ㄹ': 'л', 'ㄲ': 'р',
  'ㄷ': 'д', 'ㅌ': 'т',
  'ㅂ': 'б', 'ㅇ': 'в', 'ㅍ': 'п', 'ㅃ': 'ф',
  'ㅅ': 'с', 'ㅆ': 'ш', 'ㅒ': 'щ',
  'ㅈ': 'ж', 'ㅉ': 'з', 'ㄸ': 'ц', 'ㅊ': 'ч',
  'ㅁ': 'м', 'ㅔ': 'ь', 'ㅖ': 'ъ',
};

export const MONGOLIAN_TO_2SET_KEYS: Record<string, { keys: string[]; uppercaseCap?: boolean }> = (() => {
  const m: Record<string, { keys: string[] }> = {};
  for (const [jamo, cyr] of Object.entries(JAMO_TO_MONGOLIAN)) {
    const vSplit = VOWEL_SPLIT_2SET[jamo];
    const keys = vSplit
      ? [JAMO_TO_DUBEOLSIK_KEY[vSplit[0]], JAMO_TO_DUBEOLSIK_KEY[vSplit[1]]]
      : [JAMO_TO_DUBEOLSIK_KEY[jamo]];
    m[cyr] = { keys };
  }
  return m;
})();

export function hangul2SetToMongolian(hangul: string): string {
  let out = '';
  for (const ch of hangul) {
    const code = ch.charCodeAt(0) - 0xac00;
    if (code >= 0 && code < 11172) {
      const cho = CHOSEONG[Math.floor(code / 588)];
      const jung = JUNGSEONG[Math.floor((code % 588) / 28)];
      const jong = JONGSEONG[code % 28];
      out += JAMO_TO_MONGOLIAN[cho] ?? cho;
      out += JAMO_TO_MONGOLIAN[jung] ?? jung;
      if (jong) {
        if (JONG_SPLIT_2SET[jong]) {
          const [j1, j2] = JONG_SPLIT_2SET[jong];
          out += (JAMO_TO_MONGOLIAN[j1] ?? j1) + (JAMO_TO_MONGOLIAN[j2] ?? j2);
        } else {
          out += JAMO_TO_MONGOLIAN[jong] ?? jong;
        }
      }
    } else {
      out += JAMO_TO_MONGOLIAN[ch] ?? ch;
    }
  }
  return out;
}

// =========================================================================
// Native PC Keyboards (Romaji QWERTY, Pinyin QWERTY, PC Cyrillic MNS 4334)
// =========================================================================

const KANA_TO_ROMAJI: Record<string, string> = {
  あ: 'a', い: 'i', う: 'u', え: 'e', お: 'o',
  か: 'ka', き: 'ki', く: 'ku', け: 'ke', こ: 'ko',
  が: 'ga', ぎ: 'gi', ぐ: 'gu', げ: 'ge', ご: 'go',
  さ: 'sa', し: 'si', す: 'su', せ: 'se', そ: 'so',
  ざ: 'za', じ: 'zi', ず: 'zu', ぜ: 'ze', ぞ: 'zo',
  た: 'ta', ち: 'ti', つ: 'tu', て: 'te', と: 'to',
  だ: 'da', ぢ: 'di', づ: 'du', で: 'de', ど: 'do',
  な: 'na', に: 'ni', ぬ: 'nu', ね: 'ne', の: 'no',
  は: 'ha', ひ: 'hi', ふ: 'hu', へ: 'he', ほ: 'ho',
  ば: 'ba', び: 'bi', ぶ: 'bu', べ: 'be', ぼ: 'bo',
  ぱ: 'pa', ぴ: 'pi', ぷ: 'pu', ぺ: 'pe', ぽ: 'po',
  ま: 'ma', み: 'mi', む: 'mu', め: 'me', も: 'mo',
  や: 'ya', ゆ: 'yu', よ: 'yo',
  ら: 'ra', り: 'ri', る: 'ru', れ: 're', ろ: 'ro',
  わ: 'wa', を: 'wo', ん: 'nn', ー: '-',
  きゃ: 'kya', きゅ: 'kyu', きょ: 'kyo',
  ぎゃ: 'gya', ぎゅ: 'gyu', ぎょ: 'gyo',
  しゃ: 'sya', しゅ: 'syu', しょ: 'syo',
  じゃ: 'zya', じゅ: 'zyu', じょ: 'zyo',
  ちゃ: 'tya', ちゅ: 'tyu', ちょ: 'tyo',
  にゃ: 'nya', にゅ: 'nyu', にょ: 'nyo',
  ひゃ: 'hya', ひゅ: 'hyu', ひょ: 'hyo',
  びゃ: 'bya', びゅ: 'byu', びょ: 'byo',
  ぴゃ: 'pya', ぴゅ: 'pyu', ぴょ: 'pyo',
  みゃ: 'mya', みゅ: 'myu', みょ: 'myo',
  りゃ: 'rya', りゅ: 'ryu', りょ: 'ryo',
  ふぁ: 'fa', ふぃ: 'fi', ふぇ: 'fe', ふぉ: 'fo',
  てぃ: 'thi', でぃ: 'dhi', うぃ: 'wi', うぇ: 'we', うぉ: 'wo',
  ヴぁ: 'va', ヴぃ: 'vi', ヴ: 'vu', ヴぇ: 've', ヴぉ: 'vo',
  ぁ: 'la', ぃ: 'li', ぅ: 'lu', ぇ: 'le', ぉ: 'lo',
};

function kanaToRomaji(kana: string): string {
  let out = '';
  for (let i = 0; i < kana.length;) {
    if (kana[i] === 'っ' && i + 1 < kana.length) {
      const nextTwo = KANA_TO_ROMAJI[kana.slice(i + 1, i + 3)];
      const nextOne = KANA_TO_ROMAJI[kana[i + 1]];
      const nxt = nextTwo || nextOne;
      if (nxt && /^[a-z]/.test(nxt)) {
        out += nxt[0];
        i++;
        continue;
      }
      out += 'ltu';
      i++;
      continue;
    }
    const two = kana.slice(i, i + 2);
    if (KANA_TO_ROMAJI[two]) {
      out += KANA_TO_ROMAJI[two];
      i += 2;
      continue;
    }
    out += KANA_TO_ROMAJI[kana[i]] || kana[i];
    i++;
  }
  return out;
}

// Direct kana -> Hangul phonetic spelling (using coda ㅇ for ん and ㅅ for っ)
const KANA_TO_HANGUL: Record<string, string> = {
  あ: '아', い: '이', う: '우', え: '에', お: '오',
  か: '카', き: '키', く: '쿠', け: '케', こ: '코',
  が: '가', ぎ: '기', ぐ: '구', げ: '게', ご: '고',
  さ: '사', し: '시', す: '스', せ: '세', そ: '소',
  ざ: '자', じ: '지', ず: '즈', ぜ: '제', ぞ: '조',
  た: '타', ち: '치', つ: '츠', て: '테', と: '토',
  だ: '다', ぢ: '디', づ: '두', で: '데', ど: '도',
  な: '나', に: '니', ぬ: '누', ね: '네', の: '노',
  は: '하', ひ: '히', ふ: '후', へ: '헤', ほ: '호',
  ば: '바', び: '비', ぶ: '부', べ: '베', ぼ: '보',
  ぱ: '파', ぴ: '피', ぷ: '푸', ぺ: '페', ぽ: '포',
  ま: '마', み: '미', む: '무', め: '메', も: '모',
  や: '야', ゆ: '유', よ: '요',
  ら: '라', り: '리', る: '루', れ: '레', ろ: '로',
  わ: '와', を: '워',
  きゃ: '캬', きゅ: '큐', きょ: '쿄',
  ぎゃ: '갸', ぎゅ: '규', ぎょ: '교',
  しゃ: '샤', しゅ: '슈', しょ: '쇼',
  じゃ: '쟈', じゅ: '쥬', じょ: '죠',
  ちゃ: '차', ちゅ: '추', ちょ: '초',
  にゃ: '냐', にゅ: '뉴', にょ: '뇨',
  ひゃ: '햐', ひゅ: '휴', ひょ: '효',
  びゃ: '뱌', びゅ: '뷰', びょ: '뵤',
  ぴゃ: '퍄', ぴゅ: '퓨', ぴょ: '표',
  みゃ: '먀', みゅ: '뮤', みょ: '묘',
  りゃ: '랴', りゅ: '류', りょ: '료',
  ふぁ: '파', ふぃ: '피', ふぇ: '페', ふぉ: '포',
  てぃ: '티', でぃ: '디', うぃ: '위', うぇ: '웨', うぉ: '워',
  ヴぁ: '바', ヴぃ: '비', ヴ: '부', ヴぇ: '베', ヴぉ: '보',
};

function addCodaToHangul(syllable: string, coda: 'ㅇ' | 'ㅅ'): string {
  const code = syllable.charCodeAt(0) - 0xac00;
  if (code < 0 || code >= 11172 || code % 28 !== 0) return syllable;
  const idx = coda === 'ㅇ' ? 21 : 19;
  return String.fromCharCode(0xac00 + code + idx);
}

export function kanaToHangulCodaString(kana: string): string | null {
  const syls: string[] = [];
  for (let i = 0; i < kana.length;) {
    const ch = kana[i];
    if (ch === 'ー') {
      syls.push('-');
      i++;
      continue;
    }
    if (ch === 'ん') {
      if (syls.length === 0) return null;
      syls[syls.length - 1] = addCodaToHangul(syls[syls.length - 1], 'ㅇ');
      i++;
      continue;
    }
    if (ch === 'っ') {
      if (syls.length === 0) return null;
      syls[syls.length - 1] = addCodaToHangul(syls[syls.length - 1], 'ㅅ');
      i++;
      continue;
    }
    const two = kana.slice(i, i + 2);
    if (KANA_TO_HANGUL[two]) {
      syls.push(KANA_TO_HANGUL[two]);
      i += 2;
      continue;
    }
    if (KANA_TO_HANGUL[ch]) {
      syls.push(KANA_TO_HANGUL[ch]);
      i++;
      continue;
    }
    return null;
  }
  return syls.join('');
}

// Standard Windows Mongolian PC Cyrillic (MNS 4334) letter -> QWERTY physical key
export const MONGOLIAN_PC_KEY_MAP: Record<string, string> = {
  ф: 'q', ц: 'w', у: 'e', ж: 'r', э: 't', н: 'y', г: 'u', ш: 'i', ү: 'o', з: 'p', к: '[', ъ: ']',
  й: 'a', ы: 's', б: 'd', ө: 'f', а: 'g', х: 'h', р: 'j', о: 'k', л: 'l', д: ';', п: "'",
  я: 'z', ч: 'x', ё: 'c', с: 'v', м: 'b', и: 'n', т: 'm', ь: ',', в: '.', ю: '/',
  е: '`', щ: '=',
};

export interface PcComparisonResult {
  language: MultilingualLanguage;
  side: 'dubeolsik_pc' | 'native_pc';
  generated: string;
  exactMatch: boolean;
  actions: number;
  summary: ErgonomicSummary;
  failure: string | null;
}

function replay2SetKeySequence(keys: string[]): string {
  let st = createInitial2SetState();
  for (const k of keys) {
    const jamo = DUBEOLSIK_KEY_MAP[k];
    if (jamo) {
      st = handle2SetJamo(st, jamo);
    } else {
      st = { committed: get2SetFullText(st) + k, cho: null, jung: null, jong: null };
    }
  }
  return get2SetFullText(commit2Set(st));
}

export function benchmarkPcScript(
  text: string,
  language: MultilingualLanguage,
  tonePolicy: TonePolicy = 't1_cycle'
): { dubeolsik: PcComparisonResult; native: PcComparisonResult } {
  const targetChars = Array.from(text).length;

  if (language === 'japanese') {
    const dictEntries = Object.entries(JA_EXTENDED_DICT)
      .flatMap(([reading, list]) => list.map((surface) => ({ reading, surface, rank: list.indexOf(surface) })))
      .sort((a, b) => b.surface.length - a.surface.length || a.rank - b.rank || a.reading.length - b.reading.length);

    const runSide = (side: 'dubeolsik_pc' | 'native_pc'): PcComparisonResult => {
      const events: ErgonomicActionEvent[] = [];
      let out = '';
      for (let pos = 0; pos < text.length;) {
        const ch = text[pos];
        if (ch === '\n') {
          events.push({ kind: 'lineEnd', key: '\n' });
          out += '\n';
          pos++;
          continue;
        }
        if (/^[、。！？!?.,:;「」（）()ー\s]$/.test(ch)) {
          events.push({ kind: 'symbol', key: ch === ' ' ? 'space' : ch });
          out += ch;
          pos++;
          continue;
        }
        const match = dictEntries.find((item) => text.startsWith(item.surface, pos));
        if (match) {
          const reading = match.reading.replace(/[\u30a1-\u30f6]/g, (m) => String.fromCharCode(m.charCodeAt(0) - 0x60));
          const keySeq =
            side === 'dubeolsik_pc'
              ? hangulTo2SetKeys(kanaToHangulCodaString(reading) || '')
              : Array.from(kanaToRomaji(reading));
          if (!keySeq) {
            return { language, side, generated: out, exactMatch: false, actions: events.length, summary: computeErgonomicMetrics(events, side === 'dubeolsik_pc' ? 'dubeolsik_pc' : 'romaji_pc', targetChars), failure: `읽기 변환 불가: ${reading}` };
          }
          let actualRank = match.rank;
          if (side === 'dubeolsik_pc') {
            const replayedHangul = replay2SetKeySequence(keySeq);
            const decodedReading = dubeolsikJapaneseReading(replayedHangul);
            if (decodedReading !== reading) {
              return { language, side, generated: out, exactMatch: false, actions: events.length, summary: computeErgonomicMetrics(events, 'dubeolsik_pc', targetChars), failure: `2벌식 일본어 오토마타 불일치: ${reading} != ${decodedReading}` };
            }
            const cands = dubeolsikJapaneseCandidates(replayedHangul);
            const idx = cands.indexOf(match.surface);
            if (idx < 0) {
              return { language, side, generated: out, exactMatch: false, actions: events.length, summary: computeErgonomicMetrics(events, 'dubeolsik_pc', targetChars), failure: `2벌식 일본어 후보 누락: ${match.surface}` };
            }
            actualRank = idx;
          }
          for (const k of keySeq) {
            const lower = k.toLowerCase();
            events.push({ kind: 'char', key: lower, shift: k !== lower });
          }
          if (match.surface !== reading) {
            events.push({ kind: 'candidate', key: match.surface, rank: actualRank });
          } else {
            events.push({ kind: 'commit', key: 'space' });
          }
          out += match.surface;
          pos += match.surface.length;
          continue;
        }
        // Raw kana fallback
        const kataToHira = ch.replace(/[\u30a1-\u30f6]/g, (m) => String.fromCharCode(m.charCodeAt(0) - 0x60));
        const keySeq =
          side === 'dubeolsik_pc'
            ? hangulTo2SetKeys(kanaToHangulCodaString(kataToHira) || '')
            : Array.from(kanaToRomaji(kataToHira));
        if (!keySeq) {
          return { language, side, generated: out, exactMatch: false, actions: events.length, summary: computeErgonomicMetrics(events, side === 'dubeolsik_pc' ? 'dubeolsik_pc' : 'romaji_pc', targetChars), failure: `가나 변환 불가: ${ch}` };
        }
        if (side === 'dubeolsik_pc') {
          const replayedHangul = replay2SetKeySequence(keySeq);
          const decodedReading = dubeolsikJapaneseReading(replayedHangul);
          if (decodedReading !== kataToHira) {
            return { language, side, generated: out, exactMatch: false, actions: events.length, summary: computeErgonomicMetrics(events, 'dubeolsik_pc', targetChars), failure: `2벌식 단음 오토마타 불일치: ${kataToHira} != ${decodedReading}` };
          }
        }
        for (const k of keySeq) {
          const lower = k.toLowerCase();
          events.push({ kind: 'char', key: lower, shift: k !== lower });
        }
        if (ch !== kataToHira) {
          events.push({ kind: 'candidate', key: ch, rank: 1 });
        }
        out += ch;
        pos++;
      }
      const layout = side === 'dubeolsik_pc' ? 'dubeolsik_pc' : 'romaji_pc';
      return { language, side, generated: out, exactMatch: out === text, actions: events.length, summary: computeErgonomicMetrics(events, layout, targetChars), failure: out === text ? null : '불일치' };
    };

    return { dubeolsik: runSide('dubeolsik_pc'), native: runSide('native_pc') };
  }

  if (language === 'chinese') {
    const sorted = CHINESE_DICT_ENTRIES.slice().sort((a, b) => b.hanzi.length - a.hanzi.length || b.freq - a.freq);

    const runSide = (side: 'dubeolsik_pc' | 'native_pc'): PcComparisonResult => {
      const events: ErgonomicActionEvent[] = [];
      let out = '';
      for (let pos = 0; pos < text.length;) {
        const ch = text[pos];
        if (ch === '\n') {
          events.push({ kind: 'lineEnd', key: '\n' });
          out += '\n';
          pos++;
          continue;
        }
        if (/^[，。！？、,.!?:;()（）\s0-9]$/.test(ch)) {
          events.push({ kind: 'symbol', key: ch === ' ' ? 'space' : ch });
          out += ch;
          pos++;
          continue;
        }
        const entry = sorted.find((e) => text.startsWith(e.hanzi, pos));
        if (!entry) {
          return { language, side, generated: out, exactMatch: false, actions: events.length, summary: computeErgonomicMetrics(events, side === 'dubeolsik_pc' ? 'dubeolsik_pc' : 'pinyin_pc', targetChars), failure: `미등록 문자: ${ch}` };
        }

        if (side === 'dubeolsik_pc') {
          const replayedChunks: { hangul: string; tone: ToneValue }[] = [];
          for (let si = 0; si < entry.syllables.length; si++) {
            const py = entry.syllables[si];
            const hangul = PINYIN_TO_PRIMARY_HANGUL[py]!;
            const keys = hangulTo2SetKeys(hangul)!;
            const replayedHangul = replay2SetKeySequence(keys);
            if (replayedHangul !== hangul) {
              return { language, side, generated: out, exactMatch: false, actions: events.length, summary: computeErgonomicMetrics(events, 'dubeolsik_pc', targetChars), failure: `2벌식 중국어 오토마타 불일치: ${hangul} != ${replayedHangul}` };
            }
            for (const k of keys) events.push({ kind: 'char', key: k.toLowerCase(), shift: k !== k.toLowerCase() });
            const appliedTone: ToneValue = tonePolicy === 't1_cycle' && entry.tones[si] ? entry.tones[si] : 0;
            if (appliedTone) {
              // Matches standalone Windows IME & PcDubeolsikLab: Shift+1..5 tone disambiguation
              events.push({ kind: 'char', key: String(appliedTone), shift: true });
            }
            replayedChunks.push({ hangul: replayedHangul, tone: appliedTone });
          }
          const cands = dubeolsikChineseCandidates(replayedChunks, tonePolicy);
          const rank = cands.indexOf(entry.hanzi);
          if (rank < 0) {
            return { language, side, generated: out, exactMatch: false, actions: events.length, summary: computeErgonomicMetrics(events, 'dubeolsik_pc', targetChars), failure: `2벌식 중국어 후보 누락: ${entry.hanzi}` };
          }
          events.push({ kind: 'candidate', key: entry.hanzi, rank });
        } else {
          for (let si = 0; si < entry.syllables.length; si++) {
            const py = entry.syllables[si].replace('ü', 'v');
            for (const k of py) events.push({ kind: 'char', key: k });
            if (tonePolicy === 't1_cycle' && entry.tones[si]) {
              // Symmetric Shift+1..5 tone key cost under unified PC tone protocol
              events.push({ kind: 'char', key: String(entry.tones[si]), shift: true });
            }
          }
          const cands = lookupChineseCandidates(
            entry.syllables,
            tonePolicy === 't1_cycle' ? entry.tones : entry.syllables.map(() => 0),
            tonePolicy,
            true
          );
          const rank = Math.max(0, cands.indexOf(entry.hanzi));
          events.push({ kind: 'candidate', key: entry.hanzi, rank });
        }
        out += entry.hanzi;
        pos += entry.hanzi.length;
      }
      const layout = side === 'dubeolsik_pc' ? 'dubeolsik_pc' : 'pinyin_pc';
      return { language, side, generated: out, exactMatch: out === text, actions: events.length, summary: computeErgonomicMetrics(events, layout, targetChars), failure: out === text ? null : '불일치' };
    };

    return { dubeolsik: runSide('dubeolsik_pc'), native: runSide('native_pc') };
  }

  // Mongolian PC
  const runSide = (side: 'dubeolsik_pc' | 'native_pc'): PcComparisonResult => {
    const events: ErgonomicActionEvent[] = [];
    let out = '';
    for (const ch of text) {
      if (ch === '\n') {
        events.push({ kind: 'lineEnd', key: '\n' });
        out += '\n';
        continue;
      }
      if (ch === ' ') {
        events.push({ kind: 'space', key: 'space' });
        out += ' ';
        continue;
      }
      if (/^[.,!?;:()"\-0-9]$/.test(ch)) {
        events.push({ kind: 'symbol', key: ch });
        out += ch;
        continue;
      }
      const lower = ch.toLowerCase();
      const isUpper = ch !== lower && ch.toUpperCase() === ch;
      if (side === 'dubeolsik_pc') {
        const entry = MONGOLIAN_TO_2SET_KEYS[lower];
        if (!entry) {
          return { language, side, generated: out, exactMatch: false, actions: events.length, summary: computeErgonomicMetrics(events, 'dubeolsik_pc', targetChars), failure: `지원 불가: ${ch}` };
        }
        const replayedHangul = replay2SetKeySequence(entry.keys);
        const rawCyr = hangul2SetToMongolian(replayedHangul);
        const replayedCh = isUpper && rawCyr.length > 0 ? rawCyr[0].toUpperCase() + rawCyr.slice(1) : rawCyr;
        if (replayedCh !== ch) {
          return { language, side, generated: out, exactMatch: false, actions: events.length, summary: computeErgonomicMetrics(events, 'dubeolsik_pc', targetChars), failure: `2벌식 몽골어 오토마타 불일치: ${ch} != ${replayedCh}` };
        }
        if (isUpper) events.push({ kind: 'char', key: '`' });
        for (const k of entry.keys) events.push({ kind: 'char', key: k.toLowerCase(), shift: k !== k.toLowerCase() });
        out += replayedCh;
      } else {
        const k = MONGOLIAN_PC_KEY_MAP[lower];
        if (!k) {
          return { language, side, generated: out, exactMatch: false, actions: events.length, summary: computeErgonomicMetrics(events, 'cyrillic_pc', targetChars), failure: `지원 불가: ${ch}` };
        }
        events.push({ kind: 'char', key: k, shift: isUpper });
        out += ch;
      }
    }
    const layout = side === 'dubeolsik_pc' ? 'dubeolsik_pc' : 'cyrillic_pc';
    return { language, side, generated: out, exactMatch: out === text, actions: events.length, summary: computeErgonomicMetrics(events, layout, targetChars), failure: out === text ? null : '불일치' };
  };

  return { dubeolsik: runSide('dubeolsik_pc'), native: runSide('native_pc') };
}
