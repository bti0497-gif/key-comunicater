// Mongolian Cyrillic and Cheonjiin Vowel-Harmony Automata Engine

export interface MongolianLetterInfo {
  char: string;
  isVowel: boolean;
  harmony?: 'masculine' | 'feminine' | 'neutral'; // 양성, 음성, 중성
  cheonjiinKeys: string[];
}

// 35 Letters of Modern Mongolian Cyrillic
export const MONGOLIAN_CYRILLIC_ALPHABET = [
  'А', 'Б', 'В', 'Г', 'Д', 'Е', 'Ё', 'Ж', 'З', 'И', 'Й', 'К', 'Л', 'М', 'Н',
  'О', 'Ө', 'П', 'Р', 'С', 'Т', 'У', 'Ү', 'Ф', 'Х', 'Ц', 'Ч', 'Ш', 'Щ', 'Ъ',
  'Ы', 'Ь', 'Э', 'Ю', 'Я'
];

// Vowel Harmony Classification (훈민정음 천지인 모음조화 대응)
// Masculine (Yang - 천 ㆍ): А, О, У, Я, Ё, Ю
// Feminine (Yin - 지 ㅡ): Э, Ө, Ү, Е
// Neutral (In - 인 ㅣ): И, Й, Ы
export const MONGOLIAN_VOWEL_HARMONY: Record<string, { type: 'masculine' | 'feminine' | 'neutral'; cheonjiinStroke: number; keys: string }> = {
  // Masculine
  'а': { type: 'masculine', cheonjiinStroke: 2, keys: 'ㅣㆍ' },
  'о': { type: 'masculine', cheonjiinStroke: 2, keys: 'ㅡㆍ' },
  'у': { type: 'masculine', cheonjiinStroke: 2, keys: 'ㆍㅡ' },
  'я': { type: 'masculine', cheonjiinStroke: 3, keys: 'ㅣㆍㆍ' },
  'ё': { type: 'masculine', cheonjiinStroke: 3, keys: 'ㅡㆍㆍ' },
  'ю': { type: 'masculine', cheonjiinStroke: 3, keys: 'ㆍㆍㅡ' },

  // Feminine
  'э': { type: 'feminine', cheonjiinStroke: 2, keys: 'ㆍㅣ' },
  'ө': { type: 'feminine', cheonjiinStroke: 3, keys: 'ㆍㅡㆍ' },
  'ү': { type: 'feminine', cheonjiinStroke: 3, keys: 'ㆍㆍㅡ' },
  'е': { type: 'feminine', cheonjiinStroke: 3, keys: 'ㆍㆍㅣ' },

  // Neutral
  'и': { type: 'neutral', cheonjiinStroke: 1, keys: 'ㅣ' },
  'й': { type: 'neutral', cheonjiinStroke: 2, keys: 'ㅣㅣ' },
  'ы': { type: 'neutral', cheonjiinStroke: 2, keys: 'ㅡㅣ' },
};

// Cheonjiin Consonant Groups for Mongolian (7 keys)
export const MONGOLIAN_CONSONANT_GROUPS: Record<string, string[]> = {
  'БВ': ['б', 'в', 'п', 'ф'],
  'ГХ': ['г', 'х', 'к'],
  'ДТ': ['д', 'т'],
  'ЖЗ': ['ж', 'з', 'ц', 'ч'],
  'СШ': ['с', 'ш', 'щ'],
  'МН': ['м', 'н', 'л', 'р'],
  '기타': ['ь', 'ъ'],
};

// Calculate Keystrokes on standard 35-key mobile Mongolian keyboard
// Note: Standard Mongolian keyboard is so dense that shifting or double tapping is required for less frequent letters
export function calculateStandardMongolianStrokes(text: string): {
  totalKeystrokes: number;
  charCount: number;
  fingerDistanceMm: number;
} {
  const chars = text.split('');
  let totalKeystrokes = 0;
  let distance = 0;

  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i].toLowerCase();
    if (ch === ' ') {
      totalKeystrokes += 1;
      distance += 8;
    } else if (MONGOLIAN_CYRILLIC_ALPHABET.map(c => c.toLowerCase()).includes(ch)) {
      // Infrequent letters (Щ, Ъ, Ь, Ф) require Shift or multi-tap (+1 stroke)
      if (['щ', 'ъ', 'ь', 'ф'].includes(ch)) {
        totalKeystrokes += 2;
        distance += 22;
      } else {
        totalKeystrokes += 1;
        distance += 16;
      }
    } else {
      totalKeystrokes += 1;
      distance += 10;
    }
  }

  return {
    totalKeystrokes,
    charCount: text.length,
    fingerDistanceMm: distance,
  };
}

// Calculate Keystrokes on Cheonjiin-Mongolian 12-key keyboard
export function calculateCheonjiinMongolianStrokes(text: string): {
  totalKeystrokes: number;
  charCount: number;
  fingerDistanceMm: number;
} {
  const chars = text.split('');
  let totalKeystrokes = 0;
  let distance = 0;

  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i].toLowerCase();
    if (ch === ' ') {
      totalKeystrokes += 1;
      distance += 6;
    } else if (MONGOLIAN_VOWEL_HARMONY[ch]) {
      // Vowel stroke
      const strokeCount = MONGOLIAN_VOWEL_HARMONY[ch].cheonjiinStroke;
      totalKeystrokes += strokeCount;
      distance += strokeCount * 8; // tighter 12-key layout has much shorter travel distance (~8mm)
    } else {
      // Consonant: find which group and position (1 to 4 taps)
      let taps = 1.8; // average toggle tap count
      for (const [groupKey, members] of Object.entries(MONGOLIAN_CONSONANT_GROUPS)) {
        const idx = members.indexOf(ch);
        if (idx !== -1) {
          taps = idx + 1;
          break;
        }
      }
      totalKeystrokes += taps;
      distance += taps * 7;
    }
  }

  return {
    totalKeystrokes: Math.round(totalKeystrokes),
    charCount: text.length,
    fingerDistanceMm: Math.round(distance),
  };
}
