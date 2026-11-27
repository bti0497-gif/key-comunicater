// Real stateful Chinese Cheonjiin-Pinyin (with T1 Tone Cycle Key) and 9-Key T9 Pinyin engines.
// Auto-planners and manual UI share the exact same stepChinese() transition function.

import * as C from '../utils/hangulCheonjiin';
import {
  ALL_PINYIN_SYLLABLES,
  CHINESE_DICT_ENTRIES,
  lookupChineseCandidates,
} from './chineseDict';
import type {
  ExperimentConditionMode,
  MultilingualAction,
  TonePolicy,
  ToneValue,
} from './types';

export type ChineseKeyboard = 'cheonjiin' | 'chinese_9key';

// Authoritative Hangul -> Mandarin Pinyin syllable map (supports 1-syllable compact & 2-syllable forms)
export const HANGUL_TO_PINYIN_MAP: Record<string, string[]> = {
  // Zero-initial vowels
  '아': ['a'], '애': ['ai'], '안': ['an'], '앙': ['ang'], '아오': ['ao'],
  '어': ['e'], '에': ['ei', 'e'], '언': ['en'], '엉': ['eng'], '얼': ['er'],
  '오': ['o', 'ou'], '오우': ['ou'],
  '이': ['yi'], '야': ['ya'], '옌': ['yan'], '이엔': ['yan'], '양': ['yang'], '야오': ['yao'],
  '예': ['ye'], '인': ['yin'], '잉': ['ying'], '요': ['yo'], '용': ['yong'], '유': ['you'],
  '우': ['wu'], '와': ['wa'], '왜': ['wai'], '완': ['wan'], '왕': ['wang'],
  '웨': ['wei', 'yue'], '웨이': ['wei'], '원': ['wen'], '웡': ['weng'], '워': ['wo'],
  '위': ['yu'], '웬': ['yuan', 'wen'], '위안': ['yuan'], '위에': ['yue'], '윈': ['yun'],

  // b
  '바': ['ba'], '배': ['bai'], '바이': ['bai'], '반': ['ban'], '방': ['bang'], '바오': ['bao'],
  '베': ['bei'], '베이': ['bei'], '번': ['ben'], '벙': ['beng'],
  '비': ['bi'], '볜': ['bian'], '비엔': ['bian'], '뱌오': ['biao'], '볘': ['bie'],
  '빈': ['bin'], '빙': ['bing'], '보': ['bo'], '부': ['bu'],

  // p / f (both standard Korean phonetic forms supported)
  '파': ['pa', 'fa'], '패': ['pai'], '판': ['fan', 'pan'], '팡': ['fang', 'pang'], '파오': ['pao'],
  '페': ['fei', 'pei'], '페이': ['fei', 'pei'], '펀': ['fen', 'pen'], '펑': ['feng', 'peng'],
  '피': ['pi'], '폔': ['pian'], '퍄오': ['piao'], '폐': ['pie'], '핀': ['pin'], '핑': ['ping'],
  '포': ['po', 'fo'], '포우': ['pou', 'fou'], '푸': ['fu', 'pu'],

  // m
  '마': ['ma'], '매': ['mai'], '만': ['man'], '망': ['mang'], '마오': ['mao'],
  '머': ['me'], '메': ['mei'], '메이': ['mei'], '먼': ['men'], '멍': ['meng'],
  '미': ['mi'], '몐': ['mian'], '미엔': ['mian'], '먀오': ['miao'], '몌': ['mie'],
  '민': ['min'], '밍': ['ming'], '뮤': ['miu'], '모': ['mo'], '모우': ['mou'], '무': ['mu'],

  // d
  '다': ['da'], '대': ['dai'], '단': ['dan'], '당': ['dang'], '다오': ['dao'],
  '더': ['de'], '데': ['dei'], '던': ['den'], '덩': ['deng'],
  '디': ['di'], '뎬': ['dian'], '디엔': ['dian'], '댜오': ['diao'], '뎨': ['die'],
  '딩': ['ding'], '듀': ['diu'], '동': ['dong'], '도우': ['dou'],
  '두': ['du'], '돤': ['duan'], '되': ['dui'], '두이': ['dui'], '둔': ['dun'], '둬': ['duo'],

  // t
  '타': ['ta'], '태': ['tai'], '탄': ['tan'], '탕': ['tang'], '타오': ['tao'],
  '터': ['te'], '텅': ['teng'],
  '티': ['ti'], '톈': ['tian'], '티엔': ['tian'], '탸오': ['tiao'], '티아오': ['tiao'], '톄': ['tie'],
  '팅': ['ting'], '통': ['tong'], '토우': ['tou'],
  '투': ['tu'], '퇀': ['tuan'], '퇴': ['tui'], '투이': ['tui'], '툰': ['tun'], '퉈': ['tuo'],

  // n
  '나': ['na'], '내': ['nai'], '난': ['nan'], '낭': ['nang'], '나오': ['nao'],
  '너': ['ne'], '네': ['nei'], '넌': ['nen'], '능': ['neng'],
  '니': ['ni'], '녠': ['nian'], '냥': ['niang'], '냐오': ['niao'], '녜': ['nie'],
  '닌': ['nin'], '닝': ['ning'], '뉴': ['niu'], '농': ['nong'],
  '누': ['nu'], '뉘': ['nv', 'nü'], '놘': ['nuan'], '눼': ['nue'], '눠': ['nuo'],

  // l
  '라': ['la'], '래': ['lai'], '란': ['lan', 'ran'], '랑': ['lang', 'rang'], '라오': ['lao', 'rao'],
  '러': ['le', 're'], '레': ['lei'], '렁': ['leng', 'reng'],
  '리': ['li'], '랴': ['lia'], '롄': ['lian'], '량': ['liang'], '랴오': ['liao'],
  '례': ['lie'], '린': ['lin'], '링': ['ling'], '류': ['liu'],
  '롱': ['long', 'rong'], '로우': ['lou', 'rou'],
  '루': ['lu', 'ru'], '뤼': ['lv', 'lü'], '롼': ['luan', 'ruan'], '뤠': ['lue', 'rui'],
  '룬': ['lun', 'run'], '뤄': ['luo', 'ruo'],

  // r distinct
  '런': ['ren'], '르': ['ri'],

  // g
  '가': ['ga'], '개': ['gai'], '간': ['gan'], '강': ['gang'], '가오': ['gao'],
  '거': ['ge'], '게': ['gei'], '건': ['gen'], '겅': ['geng'],
  '공': ['gong'], '고우': ['gou'],
  '구': ['gu'], '과': ['gua'], '괘': ['guai'], '관': ['guan'], '광': ['guang'],
  '괴': ['gui'], '구이': ['gui'], '군': ['gun'], '궈': ['guo'],

  // k
  '카': ['ka'], '캐': ['kai'], '칸': ['kan'], '캉': ['kang'], '카오': ['kao'],
  '커': ['ke'], '컨': ['ken'], '컹': ['keng'],
  '콩': ['kong'], '코우': ['kou'],
  '쿠': ['ku'], '콰': ['kua'], '쾌': ['kuai'], '콴': ['kuan'], '쾅': ['kuang'],
  '퀘': ['kui'], '쿠이': ['kui'], '쿤': ['kun'], '쿼': ['kuo'],

  // h
  '하': ['ha'], '해': ['hai'], '한': ['han'], '항': ['hang'], '하오': ['hao'],
  '허': ['he'], '헤': ['hei'], '헌': ['hen'], '헝': ['heng'],
  '홍': ['hong'], '호우': ['hou'],
  '후': ['hu'], '화': ['hua'], '홰': ['huai'], '환': ['huan'], '황': ['huang'],
  '회': ['hui'], '후이': ['hui'], '훈': ['hun'], '훠': ['huo'],

  // j / z / zh
  '지': ['ji'], '쟈': ['jia', 'zha'], '지아': ['jia'], '젠': ['jian'], '지엔': ['jian'],
  '쟝': ['jiang', 'zhang'], '쟈오': ['jiao', 'zhao'], '졔': ['jie'], '지에': ['jie'],
  '진': ['jin'], '징': ['jing'], '즁': ['jiong'], '쥬': ['jiu', 'zhu'], '지우': ['jiu'],
  '쥐': ['ju'], '줜': ['juan'], '줴': ['jue', 'zhui'], '쥔': ['jun'],

  // q / c / ch
  '치': ['qi'], '챠': ['qia'], '첸': ['qian'], '치엔': ['qian'],
  '챵': ['qiang'], '치앙': ['qiang'], '챠오': ['qiao'], '쳬': ['qie'], '치에': ['qie'],
  '친': ['qin'], '칭': ['qing'], '츙': ['qiong'], '츄': ['qiu'],
  '취': ['qu', 'chui'], '췐': ['quan'], '췔': ['que'], '취에': ['que'], '췬': ['qun'],

  // x / s / sh
  '시': ['shi', 'xi'], '샤': ['xia', 'sha'], '시아': ['xia'], '셴': ['xian'], '시엔': ['xian'],
  '샹': ['xiang', 'shang'], '샤오': ['xiao', 'shao'], '셰': ['xie', 'shei'], '시에': ['xie'],
  '신': ['xin'], '싱': ['xing'], '슝': ['xiong'], '슈': ['xiu', 'shu'],
  '쉬': ['xu'], '쉔': ['xuan'], '쉐': ['xue', 'shui'], '쉬에': ['xue'], '쉰': ['xun'],

  // z / zh
  '자': ['za', 'zha'], '재': ['zai', 'zhai'], '잔': ['zan', 'zhan'], '장': ['zang', 'zhang'],
  '자오': ['zao', 'zhao'], '저': ['ze', 'zhe'], '제': ['zei'], '전': ['zhen', 'zen'],
  '정': ['zheng', 'zeng'], '즈': ['zhi', 'zi'], '종': ['zhong', 'zong'], '조우': ['zou', 'zhou'],
  '주': ['zu', 'zhu'], '좐': ['zuan', 'zhuan'], '죄': ['zui'], '준': ['zun', 'zhun'], '줘': ['zuo', 'zhuo'],
  '좌': ['zhua'], '좨': ['zhuai'], '좡': ['zhuang'],
  '쟤': ['zhai'], '쟌': ['zhan'], '져': ['zhe'], '젼': ['zhen'], '졍': ['zheng'], '죵': ['zhong'], '죠우': ['zhou'], '쥰': ['zhun'],

  // c / ch
  '차': ['cha', 'ca'], '채': ['chai', 'cai'], '찬': ['chan', 'can'], '창': ['chang', 'cang'],
  '차오': ['chao', 'cao'], '처': ['che', 'ce'], '천': ['chen', 'cen'], '청': ['cheng', 'ceng'],
  '츠': ['chi', 'ci'], '충': ['chong'], '초우': ['chou', 'cou'],
  '추': ['chu', 'cu'], '촨': ['chuan', 'cuan'], '춘': ['chun', 'cun'], '춰': ['chuo', 'cuo'],
  '촹': ['chuang'], '총': ['cong'],

  // s / sh
  '사': ['sa'], '새': ['sai'], '산': ['san'], '상': ['sang'], '사오': ['sao'],
  '서': ['se'], '선': ['sen'], '성': ['seng'],
  '섀': ['shai'], '샨': ['shan'], '셔': ['she'], '션': ['shen'], '셩': ['sheng'],
  '쇼우': ['shou'], '솨': ['shua'], '쇄': ['shuai'], '솬': ['shuan', 'suan'],
  '솽': ['shuang'], '순': ['shun', 'sun'], '숴': ['shuo', 'suo'],
  '스': ['si', 'shi'], '송': ['song'], '소우': ['sou'], '수': ['su'], '쇠': ['sui'], '수이': ['sui'],
};

// Preferred canonical Hangul input per Pinyin syllable (shortest unambiguous Cheonjiin path)
export const PINYIN_TO_PRIMARY_HANGUL: Record<string, string> = (() => {
  const best: Record<string, string> = {};
  for (const [hangul, pinyins] of Object.entries(HANGUL_TO_PINYIN_MAP)) {
    for (const py of pinyins) {
      const existing = best[py];
      if (!existing || hangul.length < existing.length) {
        best[py] = hangul;
      }
    }
  }
  return best;
})();

export const CHAR_TO_9KEY_DIGIT: Record<string, string> = {
  a: '2', b: '2', c: '2',
  d: '3', e: '3', f: '3',
  g: '4', h: '4', i: '4',
  j: '5', k: '5', l: '5',
  m: '6', n: '6', o: '6',
  p: '7', q: '7', r: '7', s: '7',
  t: '8', u: '8', v: '8', ü: '8',
  w: '9', x: '9', y: '9', z: '9',
};

export function pinyinToDigits(py: string): string {
  return Array.from(py.toLowerCase())
    .map((c) => CHAR_TO_9KEY_DIGIT[c] || '')
    .join('');
}

const DIGITS_TO_SYLLABLES = new Map<string, string[]>();
for (const py of ALL_PINYIN_SYLLABLES) {
  const d = pinyinToDigits(py);
  const arr = DIGITS_TO_SYLLABLES.get(d) || [];
  if (!arr.includes(py)) arr.push(py);
  DIGITS_TO_SYLLABLES.set(d, arr);
}

export interface LockedPinyinSegment {
  hangul: string;
  tone: ToneValue;
}

export interface ChineseState {
  output: string;
  line: number;
  tonePolicy: TonePolicy;
  // Cheonjiin side
  c: C.CheonjiinState;
  lockedSegments: LockedPinyinSegment[];
  activeTone: ToneValue;
  // 9-key T9 side
  digits: string;
  locked9KeySyllables: { syllable: string; tone: ToneValue }[];
  active9KeyTone: ToneValue;
}

export function createInitialChineseState(tonePolicy: TonePolicy = 'omit'): ChineseState {
  return {
    output: '',
    line: 0,
    tonePolicy,
    c: C.createInitialCheonjiinState(),
    lockedSegments: [],
    activeTone: 0,
    digits: '',
    locked9KeySyllables: [],
    active9KeyTone: 0,
  };
}

/** Parse a Hangul buffer into all valid Pinyin syllable sequences (capped cleanly) */
export function hangulTokensToPinyinOptions(hangulChunks: LockedPinyinSegment[]): {
  syllables: string[];
  tones: ToneValue[];
}[] {
  const results: { syllables: string[]; tones: ToneValue[] }[] = [];
  const fullHangul = hangulChunks.map((s) => s.hangul).join('');
  if (!fullHangul) return results;

  // Map character offsets to tones
  const charTones: ToneValue[] = [];
  for (const chunk of hangulChunks) {
    for (let i = 0; i < chunk.hangul.length; i++) charTones.push(chunk.tone);
  }

  function dfs(pos: number, syls: string[], tones: ToneValue[]) {
    if (results.length >= 24) return;
    if (pos === fullHangul.length) {
      results.push({ syllables: syls, tones });
      return;
    }
    for (const len of [2, 1]) {
      const sub = fullHangul.slice(pos, pos + len);
      if (sub.length !== len) continue;
      const mapped = HANGUL_TO_PINYIN_MAP[sub];
      if (!mapped) continue;
      const segTone = charTones.slice(pos, pos + len).find((t) => t !== 0) ?? 0;
      for (const py of mapped) {
        dfs(pos + len, [...syls, py], [...tones, segTone]);
      }
    }
  }

  dfs(0, [], []);
  return results;
}

/** Given T9 digits, return possible next/exact syllables for the Syllable Rail */
export function t9SyllableRail(digits: string): string[] {
  if (!digits) return [];
  const matches: string[] = [];
  const seen = new Set<string>();
  // Exact full-digit syllables first, then longest prefixes
  for (let len = digits.length; len >= 1; len--) {
    const sub = digits.slice(0, len);
    const exact = DIGITS_TO_SYLLABLES.get(sub) || [];
    for (const s of exact) {
      if (!seen.has(s)) {
        seen.add(s);
        matches.push(s);
      }
    }
  }
  return matches.slice(0, 10);
}

/** Segment T9 digit stream into candidate Pinyin syllable arrays */
function segmentDigits(digits: string): string[][] {
  const out: string[][] = [];
  if (!digits) return out;

  function dfs(pos: number, acc: string[]) {
    if (out.length >= 20) return;
    if (pos === digits.length) {
      out.push(acc);
      return;
    }
    for (let len = Math.min(6, digits.length - pos); len >= 1; len--) {
      const sub = digits.slice(pos, pos + len);
      const exact = DIGITS_TO_SYLLABLES.get(sub);
      if (exact) {
        for (const s of exact) {
          dfs(pos + len, [...acc, s]);
        }
      }
    }
  }

  dfs(0, []);
  return out;
}

export function getChineseComposingDisplay(state: ChineseState, keyboard: ChineseKeyboard): string {
  if (keyboard === 'cheonjiin') {
    const locked = state.lockedSegments
      .map((s) => (s.tone > 0 ? `${s.hangul}${toneBadge(s.tone)}` : s.hangul))
      .join('');
    const active = C.getFullText(state.c);
    const activeDisplay = active && state.activeTone > 0 ? `${active}${toneBadge(state.activeTone)}` : active;
    return locked + activeDisplay;
  }
  const locked = state.locked9KeySyllables
    .map((s) => (s.tone > 0 ? `${s.syllable}${toneBadge(s.tone)}` : s.syllable))
    .join("'");
  const active = state.digits
    ? `${t9SyllableRail(state.digits)[0] || state.digits}${state.active9KeyTone > 0 ? toneBadge(state.active9KeyTone) : ''}`
    : '';
  return [locked, active].filter(Boolean).join("'");
}

function toneBadge(tone: ToneValue): string {
  if (tone >= 1 && tone <= 4) return String(tone);
  if (tone === 5) return '·';
  return '';
}

export function chineseCandidates(
  state: ChineseState,
  keyboard: ChineseKeyboard,
  mode: ExperimentConditionMode = 'basic'
): string[] {
  const includePrefix = mode !== 'basic';
  if (keyboard === 'cheonjiin') {
    const activeText = C.getFullText(state.c);
    const allChunks: LockedPinyinSegment[] = [
      ...state.lockedSegments,
      ...(activeText ? [{ hangul: activeText, tone: state.activeTone }] : []),
    ];
    if (allChunks.length === 0) return [];
    const interpretations = hangulTokensToPinyinOptions(allChunks);
    const merged: string[] = [];
    const seen = new Set<string>();
    for (const interp of interpretations) {
      const list = lookupChineseCandidates(interp.syllables, interp.tones, state.tonePolicy, includePrefix);
      for (const h of list) {
        if (!seen.has(h)) {
          seen.add(h);
          merged.push(h);
        }
      }
    }
    return merged.slice(0, 18);
  }

  // 9-Key T9
  const lockedSyls = state.locked9KeySyllables.map((s) => s.syllable);
  const lockedTones = state.locked9KeySyllables.map((s) => s.tone);
  const digitSegs = state.digits ? segmentDigits(state.digits) : [[]];
  const merged: string[] = [];
  const seen = new Set<string>();

  for (const seg of digitSegs) {
    const syls = [...lockedSyls, ...seg];
    if (syls.length === 0) continue;
    const tones: ToneValue[] = [
      ...lockedTones,
      ...seg.map((_, idx) => (idx === seg.length - 1 ? state.active9KeyTone : (0 as ToneValue))),
    ];
    const list = lookupChineseCandidates(syls, tones, state.tonePolicy, includePrefix);
    for (const h of list) {
      if (!seen.has(h)) {
        seen.add(h);
        merged.push(h);
      }
    }
  }

  // Fallback prefix syllable matches if exact segmentation is partial
  if (merged.length === 0 && state.digits) {
    const rail = t9SyllableRail(state.digits);
    for (const syl of rail.slice(0, 3)) {
      const syls = [...lockedSyls, syl];
      const tones = [...lockedTones, state.active9KeyTone];
      for (const h of lookupChineseCandidates(syls, tones, state.tonePolicy, true)) {
        if (!seen.has(h)) {
          seen.add(h);
          merged.push(h);
        }
      }
    }
  }
  return merged.slice(0, 18);
}

export function stepChinese(
  state: ChineseState,
  keyboard: ChineseKeyboard,
  action: MultilingualAction,
  mode: ExperimentConditionMode = 'basic'
): ChineseState {
  // Candidate selection
  if (action.kind === 'candidate') {
    const cands = chineseCandidates(state, keyboard, mode);
    if (!cands.includes(action.key)) {
      throw new Error(`중국어 후보에 없는 항목입니다: ${action.key}`);
    }
    return {
      ...state,
      output: state.output + action.key,
      c: C.createInitialCheonjiinState(),
      lockedSegments: [],
      activeTone: 0,
      digits: '',
      locked9KeySyllables: [],
      active9KeyTone: 0,
    };
  }

  if (action.kind === 'lineEnd') {
    const top = chineseCandidates(state, keyboard, mode)[0] ?? '';
    return {
      ...state,
      output: state.output + top + (action.key === '\n' ? '\n' : ''),
      line: state.line + 1,
      c: C.createInitialCheonjiinState(),
      lockedSegments: [],
      activeTone: 0,
      digits: '',
      locked9KeySyllables: [],
      active9KeyTone: 0,
    };
  }

  if (action.kind === 'commit') {
    const top = chineseCandidates(state, keyboard, mode)[0] ?? getChineseComposingDisplay(state, keyboard);
    return {
      ...state,
      output: state.output + top,
      c: C.createInitialCheonjiinState(),
      lockedSegments: [],
      activeTone: 0,
      digits: '',
      locked9KeySyllables: [],
      active9KeyTone: 0,
    };
  }

  if (action.kind === 'symbol') {
    const top = chineseCandidates(state, keyboard, mode)[0] ?? '';
    return {
      ...state,
      output: state.output + top + action.key,
      c: C.createInitialCheonjiinState(),
      lockedSegments: [],
      activeTone: 0,
      digits: '',
      locked9KeySyllables: [],
      active9KeyTone: 0,
    };
  }

  // Cheonjiin-specific transitions
  if (keyboard === 'cheonjiin') {
    if (action.kind === 'toneCycle') {
      const activeHangul = C.getFullText(state.c);
      if (!activeHangul) return state; // Safe no-op when no active syllable
      const nextTone: ToneValue =
        state.activeTone >= 1 && state.activeTone <= 3
          ? ((state.activeTone + 1) as ToneValue)
          : 1; // 0, 4, or 5 -> 1 (strictly 1->2->3->4->1)
      return { ...state, activeTone: nextTone };
    }
    if (action.kind === 'toneNeutral') {
      if (!C.getFullText(state.c)) return state;
      return { ...state, activeTone: 5 };
    }
    if (action.kind === 'toneClear') {
      if (!C.getFullText(state.c)) return state;
      return { ...state, activeTone: 0 };
    }
    if (action.kind === 'consonant' || action.kind === 'vowel') {
      const prevCommittedLen = state.c.committedText.length;
      const nextC =
        action.kind === 'consonant'
          ? C.handleConsonant(state.c, action.key)
          : C.handleVowel(state.c, action.key as 'ㅣ' | 'ㆍ' | 'ㅡ');

      // Always lock auto-committed previous syllable with its own activeTone (even when activeTone === 0)
      // so assigning a tone to the next syllable never retroactively pollutes prior syllables.
      if (nextC.committedText.length > prevCommittedLen) {
        const committedPart = nextC.committedText;
        return {
          ...state,
          c: { ...nextC, committedText: '' },
          lockedSegments: [...state.lockedSegments, { hangul: committedPart, tone: state.activeTone }],
          activeTone: 0,
        };
      }
      return { ...state, c: nextC };
    }
    if (action.kind === 'next' || action.kind === 'space') {
      const activeHangul = C.getFullText(state.c);
      if (activeHangul) {
        return {
          ...state,
          c: C.createInitialCheonjiinState(),
          lockedSegments: [...state.lockedSegments, { hangul: activeHangul, tone: state.activeTone }],
          activeTone: 0,
        };
      }
      if (action.kind === 'space' && state.lockedSegments.length === 0) {
        return { ...state, output: state.output + ' ' };
      }
      return state;
    }
    if (action.kind === 'backspace') {
      const activeHangul = C.getFullText(state.c);
      if (activeHangul) {
        const nextC = C.handleBackspace(state.c);
        const stillHas = C.getFullText(nextC).length > 0;
        return { ...state, c: nextC, activeTone: stillHas ? state.activeTone : 0 };
      }
      if (state.lockedSegments.length > 0) {
        const prev = state.lockedSegments[state.lockedSegments.length - 1];
        const rest = state.lockedSegments.slice(0, -1);
        return {
          ...state,
          lockedSegments: rest,
          c: { ...C.createInitialCheonjiinState(), committedText: prev.hangul.slice(0, -1) },
          activeTone: prev.hangul.length > 1 ? prev.tone : 0,
        };
      }
      if (state.output.length > 0) {
        const arr = Array.from(state.output);
        arr.pop();
        return { ...state, output: arr.join('') };
      }
      return state;
    }
    return state;
  }

  // 9-Key T9 Pinyin transitions
  if (action.kind === 'digit') {
    if (!/^[2-9]$/.test(action.key)) throw new Error(`지원하지 않는 9키 숫자: ${action.key}`);
    return { ...state, digits: state.digits + action.key };
  }
  if (action.kind === 'toneCycle') {
    if (!state.digits && state.locked9KeySyllables.length === 0) return state;
    const nextTone: ToneValue =
      state.active9KeyTone >= 1 && state.active9KeyTone <= 3
        ? ((state.active9KeyTone + 1) as ToneValue)
        : 1;
    return { ...state, active9KeyTone: nextTone };
  }
  if (action.kind === 'toneNeutral') {
    return { ...state, active9KeyTone: 5 };
  }
  if (action.kind === 'toneClear') {
    return { ...state, active9KeyTone: 0 };
  }
  if (action.kind === 'syllable') {
    const syl = action.key;
    const dLen = pinyinToDigits(syl).length;
    const consumed = state.digits.startsWith(pinyinToDigits(syl)) ? dLen : state.digits.length;
    return {
      ...state,
      digits: state.digits.slice(consumed),
      locked9KeySyllables: [...state.locked9KeySyllables, { syllable: syl, tone: state.active9KeyTone }],
      active9KeyTone: 0,
    };
  }
  if (action.kind === 'next' || action.kind === 'space') {
    if (state.digits) {
      const syl = t9SyllableRail(state.digits)[0] || state.digits;
      const dLen = pinyinToDigits(syl).length;
      return {
        ...state,
        digits: state.digits.slice(dLen),
        locked9KeySyllables: [...state.locked9KeySyllables, { syllable: syl, tone: state.active9KeyTone }],
        active9KeyTone: 0,
      };
    }
    if (action.kind === 'space' && state.locked9KeySyllables.length === 0) {
      return { ...state, output: state.output + ' ' };
    }
    return state;
  }
  if (action.kind === 'backspace') {
    if (state.digits.length > 0) {
      return { ...state, digits: state.digits.slice(0, -1), active9KeyTone: state.digits.length === 1 ? 0 : state.active9KeyTone };
    }
    if (state.locked9KeySyllables.length > 0) {
      return { ...state, locked9KeySyllables: state.locked9KeySyllables.slice(0, -1) };
    }
    if (state.output.length > 0) {
      const arr = Array.from(state.output);
      arr.pop();
      return { ...state, output: arr.join('') };
    }
    return state;
  }

  return state;
}

// Compute Cheonjiin keystrokes for any Hangul syllable/string (using exact BFS from hangulCheonjiin)
function cheonjiinHangulKeystrokes(hangul: string): MultilingualAction[] | null {
  const DECOMPOSE_CHO = Array.from('ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ');
  const DECOMPOSE_JUNG = Array.from('ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ');
  const DECOMPOSE_JONG = ['', ...Array.from('ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ')];

  function consonantTaps(jamo: string): MultilingualAction[] | null {
    for (const [groupKey, list] of Object.entries(C.CONSONANT_GROUPS)) {
      const idx = list.indexOf(jamo);
      if (idx >= 0) {
        return Array.from({ length: idx + 1 }, () => ({ kind: 'consonant' as const, key: groupKey }));
      }
    }
    return null;
  }

  function vowelTaps(cho: string, jung: string): MultilingualAction[] | null {
    let start = C.createInitialCheonjiinState();
    const cTaps = consonantTaps(cho);
    if (!cTaps) return null;
    for (const a of cTaps) start = C.handleConsonant(start, a.key);
    const queue: { st: C.CheonjiinState; acts: MultilingualAction[] }[] = [{ st: start, acts: [] }];
    const seen = new Set<string>();
    for (let i = 0; i < queue.length; i++) {
      const q = queue[i];
      if (q.st.currentJung === jung && !q.st.committedText) return q.acts;
      if (q.acts.length >= 6) continue;
      for (const v of ['ㅣ', 'ㆍ', 'ㅡ'] as const) {
        const nxt = C.handleVowel(q.st, v);
        if (nxt.committedText) continue;
        const sig = JSON.stringify(nxt);
        if (!seen.has(sig)) {
          seen.add(sig);
          queue.push({ st: nxt, acts: [...q.acts, { kind: 'vowel', key: v }] });
        }
      }
    }
    return null;
  }

  const all: MultilingualAction[] = [];
  for (let idx = 0; idx < hangul.length; idx++) {
    const ch = hangul[idx];
    const code = ch.charCodeAt(0) - 0xac00;
    if (code < 0 || code > 11171) return null;
    const cho = DECOMPOSE_CHO[Math.floor(code / 588)];
    const jung = DECOMPOSE_JUNG[Math.floor((code % 588) / 28)];
    const jong = DECOMPOSE_JONG[code % 28];

    const cActs = consonantTaps(cho);
    const vActs = vowelTaps(cho, jung);
    const jActs = jong ? consonantTaps(jong) : [];
    if (!cActs || !vActs || !jActs) return null;

    // If previous syllable ended with no jongseong and this syllable's cho group could merge
    // into previous syllable as jongseong when vowel doesn't follow, OR if we use `next` safely:
    // Simulate whether typing without `next` matches!
    const candNoNext = [...all, ...cActs, ...vActs, ...jActs];
    let stTest = C.createInitialCheonjiinState();
    for (const a of candNoNext) {
      stTest = a.kind === 'consonant' ? C.handleConsonant(stTest, a.key) : C.handleVowel(stTest, a.key as 'ㅣ' | 'ㆍ' | 'ㅡ');
    }
    if (C.getFullText(stTest) === hangul.slice(0, idx + 1)) {
      all.push(...cActs, ...vActs, ...jActs);
    } else {
      all.push({ kind: 'next', key: 'space' }, ...cActs, ...vActs, ...jActs);
    }
  }

  let verify = C.createInitialCheonjiinState();
  for (const a of all) {
    if (a.kind === 'next') verify = C.commitCurrentSyllable(verify);
    else if (a.kind === 'consonant') verify = C.handleConsonant(verify, a.key);
    else if (a.kind === 'vowel') verify = C.handleVowel(verify, a.key as 'ㅣ' | 'ㆍ' | 'ㅡ');
  }
  return C.getFullText(verify) === hangul ? all : null;
}

function toneActions(tone: ToneValue): MultilingualAction[] {
  if (tone >= 1 && tone <= 4) {
    return Array.from({ length: tone }, () => ({ kind: 'toneCycle' as const, key: 'toneCycle' }));
  }
  if (tone === 5) return [{ kind: 'toneNeutral', key: 'toneNeutral' }];
  return [];
}

/** Deterministic verified planner for Chinese (Cheonjiin + T1 or 9-Key T9) */
export function planChinese(
  targetText: string,
  keyboard: ChineseKeyboard,
  tonePolicy: TonePolicy = 'omit',
  mode: ExperimentConditionMode = 'basic'
): { actions: MultilingualAction[]; failure: string | null } {
  const actions: MultilingualAction[] = [];
  let state = createInitialChineseState(tonePolicy);
  const lines = targetText.split('\n');

  const sortedDict = CHINESE_DICT_ENTRIES.slice().sort((a, b) => b.hanzi.length - a.hanzi.length || b.freq - a.freq);

  for (let lineIdx = 0; lineIdx < lines.length; lineIdx++) {
    const lineStr = lines[lineIdx];
    for (let pos = 0; pos < lineStr.length;) {
      const ch = lineStr[pos];
      if (ch === ' ') {
        const act: MultilingualAction = { kind: 'space', key: 'space', line: lineIdx };
        state = stepChinese(state, keyboard, act, mode);
        actions.push(act);
        pos++;
        continue;
      }
      if (/^[，。！？、,.!?:;()（）0-9]$/.test(ch)) {
        const act: MultilingualAction = { kind: 'symbol', key: ch, line: lineIdx };
        state = stepChinese(state, keyboard, act, mode);
        actions.push(act);
        pos++;
        continue;
      }

      // Match longest dictionary phrase starting at pos
      const entry = sortedDict.find((item) => lineStr.startsWith(item.hanzi, pos));
      if (!entry) {
        return { actions, failure: `중국어 사전 미등록 문자 (${lineIdx + 1}줄): ${ch}` };
      }

      const phraseActions: MultilingualAction[] = [];
      let workState = state;

      if (keyboard === 'cheonjiin') {
        for (let si = 0; si < entry.syllables.length; si++) {
          const py = entry.syllables[si];
          const hangul = PINYIN_TO_PRIMARY_HANGUL[py];
          if (!hangul) return { actions, failure: `병음 한글 대응 없음: ${py}` };
          const hActs = cheonjiinHangulKeystrokes(hangul);
          if (!hActs) return { actions, failure: `천지인 자모 조합 불가: ${hangul}` };
          for (const ha of hActs) {
            const act = { ...ha, line: lineIdx };
            phraseActions.push(act);
            workState = stepChinese(workState, 'cheonjiin', act, mode);
          }
          if (tonePolicy === 't1_cycle' && entry.tones[si]) {
            for (const ta of toneActions(entry.tones[si])) {
              const act = { ...ta, line: lineIdx };
              phraseActions.push(act);
              workState = stepChinese(workState, 'cheonjiin', act, mode);
            }
          }
          if (mode !== 'basic' && entry.syllables.length >= 2 && si < entry.syllables.length - 1) {
            const earlyCands = chineseCandidates(workState, 'cheonjiin', mode);
            const earlyRank = earlyCands.indexOf(entry.hanzi);
            if (earlyRank >= 0 && earlyRank <= 4) {
              break;
            }
          }
          if (si < entry.syllables.length - 1) {
            const nextAct: MultilingualAction = { kind: 'next', key: 'space', line: lineIdx };
            phraseActions.push(nextAct);
            workState = stepChinese(workState, 'cheonjiin', nextAct, mode);
          }
        }
      } else {
        // 9-Key T9 (with genuine B1 early candidate cutoff across syllable prefixes)
        for (let si = 0; si < entry.syllables.length; si++) {
          const py = entry.syllables[si];
          const digits = pinyinToDigits(py);
          for (const d of digits) {
            const act: MultilingualAction = { kind: 'digit', key: d, line: lineIdx };
            phraseActions.push(act);
            workState = stepChinese(workState, 'chinese_9key', act, mode);
          }
          if (tonePolicy === 't1_cycle' && entry.tones[si]) {
            for (const ta of toneActions(entry.tones[si])) {
              const act = { ...ta, line: lineIdx };
              phraseActions.push(act);
              workState = stepChinese(workState, 'chinese_9key', act, mode);
            }
          }
          if (mode !== 'basic' && entry.syllables.length >= 2 && si < entry.syllables.length - 1) {
            const earlyCands = chineseCandidates(workState, 'chinese_9key', mode);
            const earlyRank = earlyCands.indexOf(entry.hanzi);
            if (earlyRank >= 0 && earlyRank <= 4) {
              break;
            }
          }
          if (si < entry.syllables.length - 1) {
            const rail = t9SyllableRail(workState.digits || digits);
            const needLock = (rail[0] !== py && rail.includes(py)) || (tonePolicy === 't1_cycle' && entry.tones[si] > 0);
            if (needLock) {
              const lockAct: MultilingualAction = { kind: 'syllable', key: py, line: lineIdx };
              phraseActions.push(lockAct);
              workState = stepChinese(workState, 'chinese_9key', lockAct, mode);
              if (mode !== 'basic') {
                const lockedCands = chineseCandidates(workState, 'chinese_9key', mode);
                const lockedRank = lockedCands.indexOf(entry.hanzi);
                if (lockedRank >= 0 && lockedRank <= 4) {
                  break;
                }
              }
            }
          }
        }
      }

      // Verify candidate presence (with explicit syllable disambiguation fallback for 9-Key T9 collision)
      let trialState = workState;
      let cands = chineseCandidates(trialState, keyboard, mode);

      if (!cands.includes(entry.hanzi) && keyboard === 'chinese_9key') {
        const explicitActions: MultilingualAction[] = [];
        let fbState = state;
        for (let si = 0; si < entry.syllables.length; si++) {
          const py = entry.syllables[si];
          for (const d of pinyinToDigits(py)) {
            const act: MultilingualAction = { kind: 'digit', key: d, line: lineIdx };
            explicitActions.push(act);
            fbState = stepChinese(fbState, 'chinese_9key', act, mode);
          }
          if (tonePolicy === 't1_cycle' && entry.tones[si]) {
            for (const ta of toneActions(entry.tones[si])) {
              const act = { ...ta, line: lineIdx };
              explicitActions.push(act);
              fbState = stepChinese(fbState, 'chinese_9key', act, mode);
            }
          }
          if (mode !== 'basic' && entry.syllables.length >= 2 && si < entry.syllables.length - 1) {
            const earlyCands = chineseCandidates(fbState, 'chinese_9key', mode);
            if (earlyCands.indexOf(entry.hanzi) >= 0 && earlyCands.indexOf(entry.hanzi) <= 4) {
              break;
            }
          }
          const lockAct: MultilingualAction = { kind: 'syllable', key: py, line: lineIdx };
          explicitActions.push(lockAct);
          fbState = stepChinese(fbState, 'chinese_9key', lockAct, mode);
        }
        const fbCands = chineseCandidates(fbState, 'chinese_9key', mode);
        if (fbCands.includes(entry.hanzi)) {
          trialState = fbState;
          cands = fbCands;
          phraseActions.splice(0, phraseActions.length, ...explicitActions);
        }
      }

      if (!cands.includes(entry.hanzi)) {
        return { actions, failure: `후보 생성 실패 (${entry.hanzi}): ${cands.join(',')}` };
      }

      const candAction: MultilingualAction = { kind: 'candidate', key: entry.hanzi, line: lineIdx };
      trialState = stepChinese(trialState, keyboard, candAction, mode);

      for (const a of [...phraseActions, candAction]) {
        actions.push({ ...a, line: lineIdx });
      }
      state = trialState;
      pos += entry.hanzi.length;
    }

    const endAct: MultilingualAction = { kind: 'lineEnd', key: lineIdx < lines.length - 1 ? '\n' : '', line: lineIdx };
    state = stepChinese(state, keyboard, endAct, mode);
    actions.push(endAct);
  }

  return state.output === targetText
    ? { actions, failure: null }
    : { actions, failure: `최종 출력 불일치: expected=${targetText}, actual=${state.output}` };
}
