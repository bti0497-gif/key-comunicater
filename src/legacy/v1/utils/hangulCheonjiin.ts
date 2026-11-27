// Hangul composition and Cheonjiin engine

const CHOSEONG = [
  'ㄱ', 'ㄲ', 'ㄴ', 'ㄷ', 'ㄸ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅃ', 'ㅅ',
  'ㅆ', 'ㅇ', 'ㅈ', 'ㅉ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'
];

const JUNGSEONG = [
  'ㅏ', 'ㅐ', 'ㅑ', 'ㅒ', 'ㅓ', 'ㅔ', 'ㅕ', 'ㅖ', 'ㅗ', 'ㅘ',
  'ㅙ', 'ㅚ', 'ㅛ', 'ㅜ', 'ㅝ', 'ㅞ', 'ㅟ', 'ㅠ', 'ㅡ', 'ㅢ', 'ㅣ'
];

const JONGSEONG = [
  '', 'ㄱ', 'ㄲ', 'ㄳ', 'ㄴ', 'ㄵ', 'ㄶ', 'ㄷ', 'ㄹ', 'ㄺ',
  'ㄻ', 'ㄼ', 'ㄽ', 'ㄾ', 'ㄿ', 'ㅀ', 'ㅁ', 'ㅂ', 'ㅄ', 'ㅅ',
  'ㅆ', 'ㅇ', 'ㅈ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'
];

// Complex jongseong decomposition map: [compound] -> [first_jongseong, second_choseong]
const COMPLEX_JONG_SPLIT: Record<string, [string, string]> = {
  'ㄳ': ['ㄱ', 'ㅅ'],
  'ㄵ': ['ㄴ', 'ㅈ'],
  'ㄶ': ['ㄴ', 'ㅎ'],
  'ㄺ': ['ㄹ', 'ㄱ'],
  'ㄻ': ['ㄹ', 'ㅁ'],
  'ㄼ': ['ㄹ', 'ㅂ'],
  'ㄽ': ['ㄹ', 'ㅅ'],
  'ㄾ': ['ㄹ', 'ㅌ'],
  'ㄿ': ['ㄹ', 'ㅍ'],
  'ㅀ': ['ㄹ', 'ㅎ'],
  'ㅄ': ['ㅂ', 'ㅅ'],
};

// Jongseong composition map: first + second -> compound jongseong
const JONG_COMBINE: Record<string, string> = {
  'ㄱㅅ': 'ㄳ',
  'ㄴㅈ': 'ㄵ',
  'ㄴㅎ': 'ㄶ',
  'ㄹㄱ': 'ㄺ',
  'ㄹㅁ': 'ㄻ',
  'ㄹㅂ': 'ㄼ',
  'ㄹㅅ': 'ㄽ',
  'ㄹㅌ': 'ㄾ',
  'ㄹㅍ': 'ㄿ',
  'ㄹㅎ': 'ㅀ',
  'ㅂㅅ': 'ㅄ',
};

export const CONSONANT_GROUPS: Record<string, string[]> = {
  'ㄱㅋ': ['ㄱ', 'ㅋ', 'ㄲ'],
  'ㄴㄹ': ['ㄴ', 'ㄹ'],
  'ㄷㅌ': ['ㄷ', 'ㅌ', 'ㄸ'],
  'ㅂㅍ': ['ㅂ', 'ㅍ', 'ㅃ'],
  'ㅅㅎ': ['ㅅ', 'ㅎ', 'ㅆ'],
  'ㅈㅊ': ['ㅈ', 'ㅊ', 'ㅉ'],
  'ㅇㅁ': ['ㅇ', 'ㅁ'],
};

// Map key to group name
export const KEY_TO_GROUP: Record<string, string> = {
  'ㄱㅋ': 'ㄱㅋ',
  'ㄴㄹ': 'ㄴㄹ',
  'ㄷㅌ': 'ㄷㅌ',
  'ㅂㅍ': 'ㅂㅍ',
  'ㅅㅎ': 'ㅅㅎ',
  'ㅈㅊ': 'ㅈㅊ',
  'ㅇㅁ': 'ㅇㅁ',
};

// Vowel transformation rules: [current_vowel_state + input_cheonjiin_key] -> new_vowel_state
// Special internal tokens: 'ㆍ', 'ㆍㆍ'
const VOWEL_COMBINATIONS: Record<string, string> = {
  // From empty/initial
  'ㅣ': 'ㅣ',
  'ㆍ': 'ㆍ',
  'ㅡ': 'ㅡ',

  // From ㅣ
  'ㅣ+ㆍ': 'ㅏ',
  'ㅏ+ㆍ': 'ㅑ',
  'ㅣ+ㅡ': 'ㅣㅡ', // fallthrough

  // From ㆍ
  'ㆍ+ㅣ': 'ㅓ',
  'ㆍ+ㆍ': 'ㆍㆍ',
  'ㆍㆍ+ㅣ': 'ㅕ',
  'ㆍ+ㅡ': 'ㅗ', // 하늘(ㆍ) + 땅(ㅡ) = ㅗ
  'ㆍㆍ+ㅡ': 'ㅛ', // 하늘둘(ㆍㆍ) + 땅(ㅡ) = ㅛ

  // From ㅡ
  'ㅡ+ㆍ': 'ㅜ', // 땅(ㅡ) + 하늘(ㆍ) = ㅜ
  'ㅡ+ㆍㆍ': 'ㅠ', // 땅(ㅡ) + 하늘둘(ㆍㆍ) = ㅠ
  'ㅜ+ㆍ': 'ㅠ', // ㅜ 상태에서 ㆍ 추가 = ㅠ
  'ㅡ+ㅣ': 'ㅢ',

  // From ㅗ
  'ㅗ+ㆍ': 'ㅛ', // ㅗ 상태에서 ㆍ 추가 = ㅛ
  'ㅗ+ㅣ': 'ㅚ',
  'ㅚ+ㆍ': 'ㅘ', // ㅗ + ㅏ 완성
  'ㅘ+ㅣ': 'ㅙ', // ㅘ + ㅣ 완성

  // From ㅜ
  'ㅜ+ㅣ': 'ㅟ',
  'ㅟ+ㆍ': 'ㅝ', // ㅜ + ㅓ 완성
  'ㅠ+ㅣ': 'ㅝ', // 보조: ㅠ 후 ㅣ 누른 경우
  'ㅝ+ㅣ': 'ㅞ', // ㅝ + ㅣ 완성

  // Compound with ㅣ
  'ㅏ+ㅣ': 'ㅐ',
  'ㅑ+ㅣ': 'ㅒ',
  'ㅓ+ㅣ': 'ㅔ',
  'ㅕ+ㅣ': 'ㅖ',
  'ㅢ+ㆍ': 'ㅢㆍ',
};

export interface CheonjiinState {
  committedText: string;
  currentCho: string | null;
  currentJung: string | null; // can be regular vowel or 'ㆍ' or 'ㆍㆍ'
  currentJong: string | null;
  lastConsonantGroup: string | null;
  consonantCycleIndex: number;
}

export function createInitialCheonjiinState(): CheonjiinState {
  return {
    committedText: '',
    currentCho: null,
    currentJung: null,
    currentJong: null,
    lastConsonantGroup: null,
    consonantCycleIndex: 0,
  };
}

export function composeHangul(cho: string, jung: string, jong: string = ''): string {
  const choIdx = CHOSEONG.indexOf(cho);
  const jungIdx = JUNGSEONG.indexOf(jung);
  const jongIdx = jong ? JONGSEONG.indexOf(jong) : 0;

  if (choIdx === -1 || jungIdx === -1 || jongIdx === -1) {
    return (cho || '') + (jung || '') + (jong || '');
  }

  const unicode = 0xAC00 + (choIdx * 21 + jungIdx) * 28 + jongIdx;
  return String.fromCharCode(unicode);
}

export function getComposingChar(state: CheonjiinState): string {
  const { currentCho, currentJung, currentJong } = state;
  if (!currentCho && !currentJung && !currentJong) return '';

  // Only vowel (or dot)
  if (!currentCho && currentJung) {
    return currentJung;
  }

  // Only consonant
  if (currentCho && !currentJung) {
    return currentCho;
  }

  // Cho + Jung (or dot)
  if (currentCho && currentJung) {
    if (currentJung === 'ㆍ' || currentJung === 'ㆍㆍ') {
      return currentCho + currentJung;
    }
    return composeHangul(currentCho, currentJung, currentJong || '');
  }

  return '';
}

export function getFullText(state: CheonjiinState): string {
  return state.committedText + getComposingChar(state);
}

export function commitCurrentSyllable(state: CheonjiinState): CheonjiinState {
  const composing = getComposingChar(state);
  return {
    committedText: state.committedText + composing,
    currentCho: null,
    currentJung: null,
    currentJong: null,
    lastConsonantGroup: null,
    consonantCycleIndex: 0,
  };
}

// Handle Consonant Button Press (e.g., 'ㄱㅋ', 'ㄴㄹ', etc.)
export function handleConsonant(state: CheonjiinState, groupKey: string): CheonjiinState {
  const list = CONSONANT_GROUPS[groupKey] || [groupKey];
  const newState = { ...state };

  // Case 1: Empty state -> set choseong
  if (!newState.currentCho && !newState.currentJung) {
    return {
      ...newState,
      currentCho: list[0],
      currentJung: null,
      currentJong: null,
      lastConsonantGroup: groupKey,
      consonantCycleIndex: 0,
    };
  }

  // Case 2: Only choseong present
  if (newState.currentCho && !newState.currentJung) {
    // If same group pressed consecutively -> cycle choseong
    if (newState.lastConsonantGroup === groupKey) {
      const nextIdx = (newState.consonantCycleIndex + 1) % list.length;
      return {
        ...newState,
        currentCho: list[nextIdx],
        consonantCycleIndex: nextIdx,
      };
    } else {
      // Different consonant pressed -> commit previous choseong, start new
      const committed = newState.committedText + newState.currentCho;
      return {
        ...newState,
        committedText: committed,
        currentCho: list[0],
        currentJung: null,
        currentJong: null,
        lastConsonantGroup: groupKey,
        consonantCycleIndex: 0,
      };
    }
  }

  // Case 3: Choseong + Jungseong present (Vowel is formed), No Jongseong yet
  if (newState.currentCho && newState.currentJung && !newState.currentJong) {
    // If currentJung is dot, commit choseong + dot and start new consonant
    if (newState.currentJung === 'ㆍ' || newState.currentJung === 'ㆍㆍ') {
      return {
        ...commitCurrentSyllable(newState),
        currentCho: list[0],
        lastConsonantGroup: groupKey,
        consonantCycleIndex: 0,
      };
    }

    // Set as Jongseong
    const candidateJong = list[0];
    if (JONGSEONG.includes(candidateJong)) {
      return {
        ...newState,
        currentJong: candidateJong,
        lastConsonantGroup: groupKey,
        consonantCycleIndex: 0,
      };
    } else {
      // Not valid jongseong (e.g. ㄸ, ㅃ, ㅉ) -> commit and start new choseong
      return {
        ...commitCurrentSyllable(newState),
        currentCho: list[0],
        lastConsonantGroup: groupKey,
        consonantCycleIndex: 0,
      };
    }
  }

  // Case 4: Choseong + Jungseong + Jongseong present
  if (newState.currentCho && newState.currentJung && newState.currentJong) {
    // If same group pressed again -> cycle jongseong if possible
    if (newState.lastConsonantGroup === groupKey) {
      const nextIdx = (newState.consonantCycleIndex + 1) % list.length;
      const nextJong = list[nextIdx];
      if (JONGSEONG.includes(nextJong)) {
        return {
          ...newState,
          currentJong: nextJong,
          consonantCycleIndex: nextIdx,
        };
      }
    }

    // Try compound jongseong (e.g. ㄱ + ㅅ -> ㄳ)
    const combinedKey = newState.currentJong + list[0];
    if (JONG_COMBINE[combinedKey]) {
      return {
        ...newState,
        currentJong: JONG_COMBINE[combinedKey],
        lastConsonantGroup: groupKey,
        consonantCycleIndex: 0,
      };
    }

    // Otherwise commit current syllable and start new choseong
    return {
      ...commitCurrentSyllable(newState),
      currentCho: list[0],
      lastConsonantGroup: groupKey,
      consonantCycleIndex: 0,
    };
  }

  return newState;
}

// Handle Vowel Button Press ('ㅣ', 'ㆍ', 'ㅡ')
export function handleVowel(state: CheonjiinState, vowelKey: 'ㅣ' | 'ㆍ' | 'ㅡ'): CheonjiinState {
  const newState = { ...state };
  newState.lastConsonantGroup = null;
  newState.consonantCycleIndex = 0;

  // Case 1: Syllable currently has a Jongseong (받침) -> Split syllable!
  if (newState.currentCho && newState.currentJung && newState.currentJong) {
    const curJong = newState.currentJong;

    // If compound jongseong (e.g. ㄳ), split into first jongseong + new choseong
    if (COMPLEX_JONG_SPLIT[curJong]) {
      const [firstJong, secondCho] = COMPLEX_JONG_SPLIT[curJong];
      const prevSyllable = composeHangul(newState.currentCho, newState.currentJung, firstJong);
      return {
        committedText: newState.committedText + prevSyllable,
        currentCho: secondCho,
        currentJung: vowelKey,
        currentJong: null,
        lastConsonantGroup: null,
        consonantCycleIndex: 0,
      };
    } else {
      // Single jongseong moves to become choseong of next syllable
      const prevSyllable = composeHangul(newState.currentCho, newState.currentJung, '');
      return {
        committedText: newState.committedText + prevSyllable,
        currentCho: curJong,
        currentJung: vowelKey,
        currentJong: null,
        lastConsonantGroup: null,
        consonantCycleIndex: 0,
      };
    }
  }

  // Case 2: Only choseong present -> assign initial vowel
  if (newState.currentCho && !newState.currentJung) {
    return {
      ...newState,
      currentJung: vowelKey,
    };
  }

  // Case 3: Choseong + Jungseong already present -> try to combine vowels
  if (newState.currentCho && newState.currentJung) {
    const curJung = newState.currentJung;
    const combinedKey = `${curJung}+${vowelKey}`;
    if (VOWEL_COMBINATIONS[combinedKey]) {
      return {
        ...newState,
        currentJung: VOWEL_COMBINATIONS[combinedKey],
      };
    } else {
      // Cannot combine further -> commit current and start vowel-only or commit
      return {
        ...commitCurrentSyllable(newState),
        currentJung: vowelKey,
      };
    }
  }

  // Case 4: No choseong, but currently composing standalone vowel
  if (!newState.currentCho && newState.currentJung) {
    const curJung = newState.currentJung;
    const combinedKey = `${curJung}+${vowelKey}`;
    if (VOWEL_COMBINATIONS[combinedKey]) {
      return {
        ...newState,
        currentJung: VOWEL_COMBINATIONS[combinedKey],
      };
    } else {
      return {
        committedText: newState.committedText + curJung,
        currentCho: null,
        currentJung: vowelKey,
        currentJong: null,
        lastConsonantGroup: null,
        consonantCycleIndex: 0,
      };
    }
  }

  // Case 5: Empty state -> start standalone vowel
  return {
    ...newState,
    currentJung: vowelKey,
  };
}

// Handle Backspace (deconstruct current composing state or delete from committed)
export function handleBackspace(state: CheonjiinState): CheonjiinState {
  // If Jongseong present
  if (state.currentJong) {
    if (COMPLEX_JONG_SPLIT[state.currentJong]) {
      const [firstJong] = COMPLEX_JONG_SPLIT[state.currentJong];
      return {
        ...state,
        currentJong: firstJong,
        lastConsonantGroup: null,
      };
    }
    return {
      ...state,
      currentJong: null,
      lastConsonantGroup: null,
    };
  }

  // If Jungseong present
  if (state.currentJung) {
    // If compound vowel, revert to previous or null
    // Simple revert map
    const VOWEL_REVERT: Record<string, string> = {
      'ㅑ': 'ㅏ',
      'ㅏ': 'ㅣ',
      'ㅓ': 'ㆍ',
      'ㅕ': 'ㆍㆍ',
      'ㆍㆍ': 'ㆍ',
      'ㅗ': 'ㆍ',
      'ㅛ': 'ㆍㆍ',
      'ㅜ': 'ㅡ',
      'ㅠ': 'ㅜ',
      'ㅢ': 'ㅡ',
      'ㅐ': 'ㅏ',
      'ㅒ': 'ㅑ',
      'ㅔ': 'ㅓ',
      'ㅖ': 'ㅕ',
      'ㅚ': 'ㅗ',
      'ㅘ': 'ㅚ',
      'ㅙ': 'ㅘ',
      'ㅟ': 'ㅜ',
      'ㅝ': 'ㅟ',
      'ㅞ': 'ㅝ',
    };
    if (VOWEL_REVERT[state.currentJung]) {
      return {
        ...state,
        currentJung: VOWEL_REVERT[state.currentJung],
      };
    }
    return {
      ...state,
      currentJung: null,
    };
  }

  // If Choseong present
  if (state.currentCho) {
    return {
      ...state,
      currentCho: null,
      lastConsonantGroup: null,
      consonantCycleIndex: 0,
    };
  }

  // Otherwise delete last character from committedText
  if (state.committedText.length > 0) {
    return {
      ...state,
      committedText: state.committedText.slice(0, -1),
    };
  }

  return state;
}

// Reset consonant cycle state after delay (allows typing same consonant group without cycling)
export function resetConsonantCycle(state: CheonjiinState): CheonjiinState {
  return {
    ...state,
    lastConsonantGroup: null,
    consonantCycleIndex: 0,
  };
}

// Handle Space / Next Syllable
export function handleSpace(state: CheonjiinState): CheonjiinState {
  const isComposing =
    state.currentCho !== null || state.currentJung !== null || state.currentJong !== null;
  const committed = commitCurrentSyllable(state);

  // 음절 조합 중(자음/모음/받침 중) '띄어쓰기 / 다음'을 누르면 음절을 확정하고 다음 글자 입력 준비 (공백 없이 음절 이동)
  if (isComposing) {
    return committed;
  }

  // 이미 조합 중인 글자가 없을 때 누르면 공백(띄어쓰기) 추가
  return {
    ...committed,
    committedText: committed.committedText + ' ',
  };
}

import { CandidateOption, BenchmarkItem } from '../types';
import { hangulInputToHiragana, splitTrailingHangul, DOT_INTERMEDIATE_MAP } from './hangulToKana';
import { getJapaneseCandidateOptions } from './japaneseFlick';

// Dynamic candidates generator for Cheonjiin candidate bar
export function getKoreanCandidates(
  currentText: string,
  composingText: string,
  benchmark?: BenchmarkItem
): CandidateOption[] {
  const full = (currentText + composingText).trim();
  if (!full) {
    return getJapaneseCandidateOptions('', benchmark);
  }

  // Extract active trailing Hangul segment (e.g., '카나시이' or '카나시')
  const { hangul } = splitTrailingHangul(full);
  const query = hangul || full;

  // Handle dot-intermediate state (e.g., 'ㅋㆍ' or 'ㅋㆍㆍ')
  if (query.endsWith('ㆍ') || query.endsWith('ㆍㆍ')) {
    const lastChar = query.replace(/[ㆍ]/g, '').slice(-1);
    if (DOT_INTERMEDIATE_MAP[lastChar]) {
      const map = DOT_INTERMEDIATE_MAP[lastChar];
      const dotOptions: CandidateOption[] = [
        { text: map.o, badge: 'ㅡ 입력 시', isPrimary: true },
        { text: map.e, badge: 'ㅣ 입력 시' },
        { text: map.yo, badge: 'ㆍ 입력 시' },
      ];
      return dotOptions;
    }
  }

  // Convert Hangul phonetic sound to Hiragana using full phonetic engine
  const hira = hangulInputToHiragana(query);

  // Generate Japanese candidate options using the unified Japanese engine
  const candidates = getJapaneseCandidateOptions(hira, benchmark);

  // Add Korean phonetic pronunciation at the end if not present
  if (hangul && !candidates.some((c) => c.text === hangul)) {
    candidates.push({
      text: hangul,
      badge: '한글음차',
    });
  }

  return candidates;
}

// Apply candidate selection to Cheonjiin state
export function applyCandidateToCheonjiinState(
  state: CheonjiinState,
  candidate: string
): CheonjiinState {
  const { prefix } = splitTrailingHangul(state.committedText);
  return {
    committedText: prefix + candidate,
    currentCho: null,
    currentJung: null,
    currentJong: null,
    lastConsonantGroup: null,
    consonantCycleIndex: 0,
  };
}

