// Chinese 9-key Pinyin and Cheonjiin-Pinyin engine for academic benchmarking

export interface ChineseCandidate {
  hanzi: string;
  pinyin: string;
  rank: number; // 0-based position in candidate list
}

// 9-Key Pinyin Keypad mapping
export const PINYIN_9KEY_MAP: Record<string, string> = {
  '2': 'abc',
  '3': 'def',
  '4': 'ghi',
  '5': 'jkl',
  '6': 'mno',
  '7': 'pqrs',
  '8': 'tuv',
  '9': 'wxyz',
};

export const CHAR_TO_9KEY: Record<string, string> = {
  a: '2', b: '2', c: '2',
  d: '3', e: '3', f: '3',
  g: '4', h: '4', i: '4',
  j: '5', k: '5', l: '5',
  m: '6', n: '6', o: '6',
  p: '7', q: '7', r: '7', s: '7',
  t: '8', u: '8', v: '8',
  w: '9', x: '9', y: '9', z: '9',
};

// Common Chinese dictionary: [Hanzi] -> { pinyin, 9keySeq, candidatesRank }
export const CHINESE_DICTIONARY: Record<string, { pinyin: string; candidates: string[] }> = {
  // Daily
  '你好': { pinyin: 'ni hao', candidates: ['你好', '拟好', '倪浩'] },
  '谢谢': { pinyin: 'xie xie', candidates: ['谢谢', '写写', '卸卸'] },
  '再见': { pinyin: 'zai jian', candidates: ['再见', '在建', '载件'] },
  '对不起': { pinyin: 'dui bu qi', candidates: ['对不起', '堆不起', '兑步七'] },
  '今天天气真好': { pinyin: 'jin tian tian qi zhen hao', candidates: ['今天天气真好', '今天天齐真好'] },
  '你吃过饭了吗': { pinyin: 'ni chi guo fan le ma', candidates: ['你吃过饭了吗', '你吃过反了吗'] },
  
  // Prose / Literature
  '时间是一条奔流不息的河流': { 
    pinyin: 'shi jian shi yi tiao ben liu bu xi de he liu', 
    candidates: ['时间是一条奔流不息的河流', '世间是一条奔流不息的河流'] 
  },
  '月光洒在寂静的湖面上': { 
    pinyin: 'yue guang sa zai ji jing de hu mian shang', 
    candidates: ['月光洒在寂静的湖面上', '月光萨在寂静的湖面上'] 
  },
  '人生如同一场漫长的旅行': { 
    pinyin: 'ren sheng ru tong yi chang man chang de lv xing', 
    candidates: ['人生如同一场漫长的旅行', '人生如同依常慢长的旅行'] 
  },

  // Academic / Science / Technical
  '人工智能与移动计算的发展': { 
    pinyin: 'ren gong zhi neng yu yi dong ji suan de fa zhan', 
    candidates: ['人工智能与移动计算的发展', '人工职能与移动计算的发展'] 
  },
  '量子计算机的运算效率研究': { 
    pinyin: 'liang zi ji suan ji de yun suan xiao lv yan jiu', 
    candidates: ['量子计算机的运算效率研究', '亮子计算机的运算效率研究'] 
  },
  '自然语言处理模型的实验分析': { 
    pinyin: 'zi ran yu yan chu li mo xing de shi yan fen xi', 
    candidates: ['自然语言处理模型的实验分析', '自然语言处理模性的试验分析'] 
  },
};

// Convert pinyin text (e.g. "ni hao") to standard 9-key numbers (e.g. "64 426")
export function pinyinTo9KeySequence(pinyin: string): string {
  return pinyin
    .toLowerCase()
    .split('')
    .map((ch) => CHAR_TO_9KEY[ch] || ch)
    .join('');
}

// Cheonjiin mapping for Chinese Pinyin
// Vowels: a (ㅏ=ㅣㆍ), o (ㅗ=ㅡㆍ), e (ㅓ=ㆍㅣ), i (ㅣ), u (ㅜ=ㆍㅡ), ü (ㅠ=ㆍㆍㅡ)
// Consonants: 7 keys toggle:
// ㄱㅋ -> g, k, h
// ㄴㄹ -> n, l, r
// ㄷㅌ -> d, t
// ㅂㅍ -> b, p, f, m
// ㅅㅎ -> s, sh, x, h
// ㅈㅊ -> z, zh, j, c, ch, q
// ㅇㅁ -> w, y
export function getCheonjiinPinyinKeystrokes(pinyin: string, withTone: boolean = true): number {
  let strokes = 0;
  const cleanPinyin = pinyin.toLowerCase();

  for (let i = 0; i < cleanPinyin.length; i++) {
    const ch = cleanPinyin[i];
    if (ch === ' ') {
      strokes += 1; // space
    } else if (['a', 'o', 'e', 'u'].includes(ch)) {
      strokes += 2; // compound vowel (2 keys in cheonjiin)
    } else if (ch === 'i') {
      strokes += 1; // 'ㅣ' single key
    } else if (ch === 'v' || ch === 'ü') {
      strokes += 3; // 'ㆍㆍㅡ'
    } else {
      // Consonants in cheonjiin: average 1.6 key taps (due to multi-tap toggle)
      strokes += 2;
    }
  }

  // If with tone: +1 key for tone selection
  if (withTone) {
    const syllableCount = pinyin.trim().split(/\s+/).length;
    strokes += syllableCount * 1;
  }

  return strokes;
}

// Calculate 9-Key Pinyin keystrokes for Chinese Hanzi text
export function calculate9KeyPinyinStrokes(hanziText: string): {
  totalKeystrokes: number;
  pinyin: string;
  candidateSelections: number;
} {
  let matched = CHINESE_DICTIONARY[hanziText];
  if (!matched) {
    // Fallback: estimate pinyin (approx 3.2 pinyin letters per Chinese character + 1 candidate tap + space)
    const charCount = hanziText.replace(/\s+/g, '').length;
    const estPinyinStrokes = Math.round(charCount * 3.2);
    const candidateTaps = charCount; // 1 tap per word/phrase candidate
    return {
      totalKeystrokes: estPinyinStrokes + candidateTaps,
      pinyin: 'estimated',
      candidateSelections: candidateTaps,
    };
  }

  const pinyinSeq = pinyinTo9KeySequence(matched.pinyin);
  // Key presses for digits (excluding spaces) + candidate selection tap (1 per phrase)
  const numberPresses = pinyinSeq.replace(/\s+/g, '').length;
  const candidateTap = 1; // Selecting top candidate
  const spacePresses = (matched.pinyin.match(/\s/g) || []).length;

  return {
    totalKeystrokes: numberPresses + candidateTap + spacePresses,
    pinyin: matched.pinyin,
    candidateSelections: candidateTap,
  };
}
