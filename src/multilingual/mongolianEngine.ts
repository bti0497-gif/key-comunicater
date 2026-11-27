// Real stateful Mongolian Cyrillic engines:
// 1) Cheonjiin 12-Key Vowel-Harmony Engine (mn-cheonjiin-vh-v1) covering all 35 letters bijectively
// 2) Standard 35-Key Dense Mobile Mongolian Cyrillic Engine

import type { ExperimentConditionMode, MultilingualAction } from './types';

export type MongolianKeyboard = 'cheonjiin' | 'mongolian_cyrillic';

export const MN_VOWEL_TRANSITIONS: Record<string, Partial<Record<'ㅣ' | 'ㆍ' | 'ㅡ', string>>> = {
  '': { 'ㅣ': 'и', 'ㆍ': 'ㆍ', 'ㅡ': 'ㅡ' },
  'и': { 'ㅣ': 'й', 'ㆍ': 'а' },
  'а': { 'ㆍ': 'я' },
  'ㆍ': { 'ㅣ': 'э', 'ㅡ': 'о', 'ㆍ': 'ㆍㆍ' },
  'ㆍㆍ': { 'ㅣ': 'е', 'ㅡ': 'ё' },
  'о': { 'ㅣ': 'ө' },
  'ㅡ': { 'ㅣ': 'ы', 'ㆍ': 'у' },
  'у': { 'ㆍ': 'ю', 'ㅣ': 'ү' },
};

export const MN_VOWEL_TO_CHEONJIIN: Record<string, ('ㅣ' | 'ㆍ' | 'ㅡ')[]> = {
  и: ['ㅣ'],
  й: ['ㅣ', 'ㅣ'],
  а: ['ㅣ', 'ㆍ'],
  я: ['ㅣ', 'ㆍ', 'ㆍ'],
  э: ['ㆍ', 'ㅣ'],
  о: ['ㆍ', 'ㅡ'],
  е: ['ㆍ', 'ㆍ', 'ㅣ'],
  ё: ['ㆍ', 'ㆍ', 'ㅡ'],
  ө: ['ㆍ', 'ㅡ', 'ㅣ'],
  ы: ['ㅡ', 'ㅣ'],
  у: ['ㅡ', 'ㆍ'],
  ю: ['ㅡ', 'ㆍ', 'ㆍ'],
  ү: ['ㅡ', 'ㆍ', 'ㅣ'],
};

export const MN_CONSONANT_GROUPS: Record<string, string[]> = {
  'ㄱㅋ': ['г', 'х', 'к'],
  'ㄴㄹ': ['н', 'л', 'р'],
  'ㄷㅌ': ['д', 'т'],
  'ㅂㅍ': ['б', 'в', 'п', 'ф'],
  'ㅅㅎ': ['с', 'ш', 'щ'],
  'ㅈㅊ': ['ж', 'з', 'ц', 'ч'],
  'ㅇㅁ': ['м', 'ь', 'ъ'],
};

export const MN_WORD_DICT: string[] = [
  'Сайн', 'байна', 'уу', 'Өнөөдөр', 'цаг', 'агаар', 'ямар', 'вэ', 'Тал', 'нутгийн',
  'нар', 'мандах', 'үед', 'өглөөний', 'сэрүүн', 'салхи', 'сэвэлзэн', 'үлээж', 'байв',
  'Уур', 'амьсгалын', 'өөрчлөлт', 'нь', 'Төв', 'Азийн', 'бэлчээрийн', 'экосистемд',
  'шууд', 'нөлөөлж', 'Өглөөний', 'мэнд', 'Та', 'юу', 'хийж', 'Миний', 'нэр', 'Баярлалаа',
  'Уучлаарай', 'Тийм', 'Үгүй', 'одоо', 'маргааш', 'өчигдөр', 'гэр', 'ажил', 'сургууль',
  'монгол', 'хэл', 'бичиг', 'соёл', 'түүх', 'судалгаа', 'шинжилгээ', 'өгүүлэл', 'туршилт',
  'гар', 'утас', 'товчлуур', 'хурд', 'хэмжилт', 'үсэг', 'эгшиг', 'гийгүүлэгч', 'зохицол',
  'өгүүлбэр', 'утга', 'хэрэглээ', 'мэдээлэл', 'технологи', 'хиймэл', 'оюун', 'ухаан',
  'боловсруулалт', 'систем', 'загвар', 'үр', 'дүн', 'харьцуулалт', 'сайхан', 'баяр',
  'найз', 'гэрэл', 'тэнгэр', 'газар', 'хүн', 'сэтгэл', 'амжилт', 'хөгжил', 'сургалт',
  'Монгол', 'олон', 'зуун', 'жилийн', 'баялаг', 'уламжлалтай', 'билээ', 'Цэлмэг', 'хөх',
  'тэнгэрийн', 'дор', 'уудам', 'амар', 'амгалан', 'харагдана', 'Хиймэл', 'байгалийн',
  'хэлний', 'боловсруулалтын', 'хурдацтай', 'хөгжиж', 'Гар', 'утасны', 'товчлуурын',
  'зохион', 'байгуулалт', 'нарийвчлалд', 'нөлөөлдөг', 'уулзъя', 'дээр',
];

export const MN_35_ALL_LETTERS: string[] = [
  'а', 'б', 'в', 'г', 'д', 'е', 'ё', 'ж', 'з', 'и', 'й', 'к', 'л', 'м', 'н',
  'о', 'ө', 'п', 'р', 'с', 'т', 'у', 'ү', 'ф', 'х', 'ц', 'ч', 'ш', 'щ', 'ъ',
  'ы', 'ь', 'э', 'ю', 'я',
];

export interface MongolianState {
  output: string;
  line: number;
  shift: boolean;
  // Cheonjiin active composition
  composingKind: 'none' | 'consonant' | 'vowel';
  composingChar: string; // e.g., 'г', 'а', 'ㆍ', 'ㆍㆍ', 'ㅡ'
  composingUpper: boolean;
  lastGroup: string | null;
  cycleIndex: number;
}

export function createInitialMongolianState(): MongolianState {
  return {
    output: '',
    line: 0,
    shift: false,
    composingKind: 'none',
    composingChar: '',
    composingUpper: false,
    lastGroup: null,
    cycleIndex: 0,
  };
}

function formatComposing(state: MongolianState): string {
  if (!state.composingChar) return '';
  if (state.composingChar === 'ㆍ' || state.composingChar === 'ㆍㆍ' || state.composingChar === 'ㅡ') {
    return state.composingChar;
  }
  return state.composingUpper ? state.composingChar.toUpperCase() : state.composingChar;
}

function commitComposing(state: MongolianState): MongolianState {
  const ch = formatComposing(state);
  const valid = ch && ch !== 'ㆍ' && ch !== 'ㆍㆍ' && ch !== 'ㅡ' ? ch : '';
  return {
    ...state,
    output: state.output + valid,
    composingKind: 'none',
    composingChar: '',
    composingUpper: false,
    lastGroup: null,
    cycleIndex: 0,
  };
}

export function getMongolianDisplayText(state: MongolianState): { committed: string; composing: string } {
  return {
    committed: state.output,
    composing: formatComposing(state),
  };
}

export function mongolianCandidates(
  state: MongolianState,
  mode: ExperimentConditionMode = 'basic'
): string[] {
  if (mode === 'basic') return [];
  const full = state.output + formatComposing(state);
  const match = full.match(/([А-ЯЁӨҮа-яёөү]+)$/);
  if (!match) return [];
  const prefix = match[1];
  const lowerPrefix = prefix.toLowerCase();
  const res = MN_WORD_DICT.filter(
    (w) => w.toLowerCase().startsWith(lowerPrefix) && w.length > prefix.length
  );
  // Preserve case of first letter if user typed capitalized prefix
  const isCap = prefix[0] === prefix[0].toUpperCase();
  return res
    .slice(0, 8)
    .map((w) => (isCap ? w[0].toUpperCase() + w.slice(1) : w.toLowerCase()));
}

export function stepMongolian(
  state: MongolianState,
  keyboard: MongolianKeyboard,
  action: MultilingualAction,
  mode: ExperimentConditionMode = 'basic'
): MongolianState {
  if (action.kind === 'shift') {
    return { ...state, shift: !state.shift };
  }

  if (action.kind === 'candidate') {
    const cands = mongolianCandidates(state, mode);
    if (!cands.includes(action.key)) {
      throw new Error(`몽골어 추천 후보에 없는 단어입니다: ${action.key}`);
    }
    const committedState = commitComposing(state);
    const stripped = committedState.output.replace(/([А-ЯЁӨҮа-яёөү]+)$/, '');
    return {
      ...committedState,
      output: stripped + action.key,
    };
  }

  if (action.kind === 'lineEnd') {
    const committed = commitComposing(state);
    return {
      ...committed,
      output: committed.output + (action.key === '\n' ? '\n' : ''),
      line: committed.line + 1,
      shift: false,
    };
  }

  if (action.kind === 'commit') {
    return commitComposing(state);
  }

  if (action.kind === 'symbol') {
    const committed = commitComposing(state);
    return {
      ...committed,
      output: committed.output + action.key,
      shift: false,
    };
  }

  if (action.kind === 'next') {
    return state.composingChar ? commitComposing(state) : state;
  }

  if (action.kind === 'space') {
    const committed = state.composingChar ? commitComposing(state) : state;
    return { ...committed, output: committed.output + ' ', shift: false };
  }

  if (action.kind === 'backspace') {
    if (state.composingChar) {
      return {
        ...state,
        composingKind: 'none',
        composingChar: '',
        composingUpper: false,
        lastGroup: null,
        cycleIndex: 0,
      };
    }
    if (state.output.length > 0) {
      const arr = Array.from(state.output);
      arr.pop();
      return { ...state, output: arr.join('') };
    }
    return state;
  }

  if (keyboard === 'mongolian_cyrillic') {
    if (action.kind !== 'char') throw new Error(`지원하지 않는 몽골어 35키 동작: ${action.kind}`);
    const ch = state.shift ? action.key.toUpperCase() : action.key.toLowerCase();
    return {
      ...state,
      output: state.output + ch,
      shift: false,
    };
  }

  // Cheonjiin Vowel-Harmony transitions
  if (action.kind === 'consonant') {
    const group = MN_CONSONANT_GROUPS[action.key];
    if (!group) throw new Error(`지원하지 않는 몽골어 자음 키: ${action.key}`);

    if (state.composingKind === 'consonant' && state.lastGroup === action.key) {
      const nextIdx = (state.cycleIndex + 1) % group.length;
      return {
        ...state,
        composingChar: group[nextIdx],
        cycleIndex: nextIdx,
      };
    }

    const base = commitComposing(state);
    const upper = base.shift;
    return {
      ...base,
      shift: false,
      composingKind: 'consonant',
      composingChar: group[0],
      composingUpper: upper,
      lastGroup: action.key,
      cycleIndex: 0,
    };
  }

  if (action.kind === 'vowel') {
    const vKey = action.key as 'ㅣ' | 'ㆍ' | 'ㅡ';
    if (state.composingKind === 'vowel') {
      const next = MN_VOWEL_TRANSITIONS[state.composingChar]?.[vKey];
      if (next) {
        return { ...state, composingChar: next };
      }
      // Completed vowel followed by new vowel without space -> commit previous vowel, start new
      const base = commitComposing(state);
      const upper = base.shift;
      return {
        ...base,
        shift: false,
        composingKind: 'vowel',
        composingChar: MN_VOWEL_TRANSITIONS[''][vKey],
        composingUpper: upper,
      };
    }

    const base = commitComposing(state);
    const upper = base.shift;
    return {
      ...base,
      shift: false,
      composingKind: 'vowel',
      composingChar: MN_VOWEL_TRANSITIONS[''][vKey],
      composingUpper: upper,
    };
  }

  return state;
}

/** Deterministic verified planner for Mongolian (Cheonjiin Vowel Harmony vs 35-Key Cyrillic) */
export function planMongolian(
  targetText: string,
  keyboard: MongolianKeyboard,
  mode: ExperimentConditionMode = 'basic'
): { actions: MultilingualAction[]; failure: string | null } {
  const actions: MultilingualAction[] = [];
  let state = createInitialMongolianState();
  const lines = targetText.split('\n');

  const sortedWords = MN_WORD_DICT.slice().sort((a, b) => b.length - a.length);

  for (let lineIdx = 0; lineIdx < lines.length; lineIdx++) {
    const lineStr = lines[lineIdx];
    for (let pos = 0; pos < lineStr.length;) {
      const ch = lineStr[pos];

      if (ch === ' ') {
        const act: MultilingualAction = { kind: 'space', key: 'space', line: lineIdx };
        state = stepMongolian(state, keyboard, act, mode);
        actions.push(act);
        pos++;
        continue;
      }

      if (/^[.,!?;:()"\-0-9]$/.test(ch)) {
        const act: MultilingualAction = { kind: 'symbol', key: ch, line: lineIdx };
        state = stepMongolian(state, keyboard, act, mode);
        actions.push(act);
        pos++;
        continue;
      }

      // Optional B1 Word Prediction
      if (mode !== 'basic') {
        const wordMatch = sortedWords.find((w) => lineStr.startsWith(w, pos));
        if (wordMatch && wordMatch.length >= 4) {
          let trial = state;
          const prefixActs: MultilingualAction[] = [];
          let hit = false;
          for (let k = 0; k < wordMatch.length - 1; k++) {
            const cActs = letterActions(wordMatch[k], keyboard, trial, lineIdx);
            if (!cActs) break;
            for (const a of cActs) {
              trial = stepMongolian(trial, keyboard, a, mode);
              prefixActs.push(a);
            }
            const cands = mongolianCandidates(trial, mode);
            if (cands.includes(wordMatch)) {
              const pick: MultilingualAction = { kind: 'candidate', key: wordMatch, line: lineIdx };
              trial = stepMongolian(trial, keyboard, pick, mode);
              prefixActs.push(pick);
              hit = true;
              break;
            }
          }
          if (hit) {
            actions.push(...prefixActs);
            state = trial;
            pos += wordMatch.length;
            continue;
          }
        }
      }

      const cActs = letterActions(ch, keyboard, state, lineIdx);
      if (!cActs) {
        return { actions, failure: `몽골어 지원 불가 문자 (${lineIdx + 1}줄): ${ch}` };
      }
      for (const a of cActs) {
        state = stepMongolian(state, keyboard, a, mode);
        actions.push(a);
      }
      pos++;
    }

    const endAct: MultilingualAction = { kind: 'lineEnd', key: lineIdx < lines.length - 1 ? '\n' : '', line: lineIdx };
    state = stepMongolian(state, keyboard, endAct, mode);
    actions.push(endAct);
  }

  return state.output === targetText
    ? { actions, failure: null }
    : { actions, failure: `최종 출력 불일치: expected=${targetText}, actual=${state.output}` };
}

function letterActions(
  ch: string,
  keyboard: MongolianKeyboard,
  currentState: MongolianState,
  lineIdx: number
): MultilingualAction[] | null {
  const lower = ch.toLowerCase();
  const isUpper = ch !== lower && ch.toUpperCase() === ch;
  if (!MN_35_ALL_LETTERS.includes(lower)) return null;

  const acts: MultilingualAction[] = [];

  if (keyboard === 'mongolian_cyrillic') {
    if (isUpper && !currentState.shift) acts.push({ kind: 'shift', key: 'shift', line: lineIdx });
    acts.push({ kind: 'char', key: lower, line: lineIdx });
    return acts;
  }

  // Cheonjiin
  const vowelKeys = MN_VOWEL_TO_CHEONJIIN[lower];
  if (vowelKeys) {
    // If currently composing a vowel, press `next` to commit previous vowel cleanly
    if (currentState.composingKind === 'vowel') {
      acts.push({ kind: 'next', key: 'space', line: lineIdx });
    }
    if (isUpper) acts.push({ kind: 'shift', key: 'shift', line: lineIdx });
    for (const vk of vowelKeys) {
      acts.push({ kind: 'vowel', key: vk, line: lineIdx });
    }
    return acts;
  }

  for (const [groupKey, members] of Object.entries(MN_CONSONANT_GROUPS)) {
    const idx = members.indexOf(lower);
    if (idx >= 0) {
      // If same consonant group is currently composing, separate with `next`
      if (currentState.composingKind === 'consonant' && currentState.lastGroup === groupKey) {
        acts.push({ kind: 'next', key: 'space', line: lineIdx });
      }
      if (isUpper) acts.push({ kind: 'shift', key: 'shift', line: lineIdx });
      for (let t = 0; t <= idx; t++) {
        acts.push({ kind: 'consonant', key: groupKey, line: lineIdx });
      }
      return acts;
    }
  }

  return null;
}
