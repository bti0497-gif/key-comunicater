// Comprehensive Hangul Syllable to Japanese Katakana & Hiragana Transliteration Engine

export interface KanaPair {
  katakana: string;
  hiragana: string;
}

// Direct syllable mapping: Korean phonetic transcription -> [Katakana, Hiragana]
export const HANGUL_TO_KANA_MAP: Record<string, KanaPair> = {
  // あ행 (A-line)
  '아': { katakana: 'ア', hiragana: 'あ' },
  '이': { katakana: 'イ', hiragana: 'い' },
  '우': { katakana: 'ウ', hiragana: 'う' },
  '에': { katakana: 'エ', hiragana: 'え' },
  '오': { katakana: 'オ', hiragana: 'お' },

  // か행 (Ka-line)
  '카': { katakana: 'カ', hiragana: 'か' },
  '가': { katakana: 'ガ', hiragana: 'が' },
  '키': { katakana: 'キ', hiragana: 'き' },
  '기': { katakana: 'ギ', hiragana: 'ぎ' },
  '쿠': { katakana: 'ク', hiragana: 'く' },
  '구': { katakana: 'グ', hiragana: 'ぐ' },
  '케': { katakana: 'ケ', hiragana: 'け' },
  '게': { katakana: 'ゲ', hiragana: 'げ' },
  '코': { katakana: 'コ', hiragana: 'こ' },
  '고': { katakana: 'ゴ', hiragana: 'ご' }, // 고 is voiced (탁음/경음) -> ご

  // さ행 (Sa-line)
  '사': { katakana: 'サ', hiragana: 'さ' },
  '자': { katakana: 'ザ', hiragana: 'ざ' },
  '시': { katakana: 'シ', hiragana: 'し' },
  '지': { katakana: 'ジ', hiragana: 'じ' },
  '스': { katakana: 'ス', hiragana: 'す' },
  '수': { katakana: 'ス', hiragana: 'す' },
  '즈': { katakana: 'ズ', hiragana: 'ず' },
  '세': { katakana: 'セ', hiragana: 'せ' },
  '제': { katakana: 'ゼ', hiragana: 'ぜ' },
  '소': { katakana: 'ソ', hiragana: 'そ' },
  '조': { katakana: 'ゾ', hiragana: 'ぞ' },

  // た행 (Ta-line)
  '타': { katakana: 'タ', hiragana: 'た' },
  '다': { katakana: 'ダ', hiragana: 'だ' },
  '치': { katakana: 'チ', hiragana: 'ち' },
  '찌': { katakana: 'チ', hiragana: 'ち' },
  '디': { katakana: 'ヂ', hiragana: 'ぢ' },
  '츠': { katakana: 'ツ', hiragana: 'つ' },
  '쯔': { katakana: 'ツ', hiragana: 'つ' },
  '투': { katakana: 'ツ', hiragana: 'つ' },
  '두': { katakana: 'ヅ', hiragana: 'づ' },
  '테': { katakana: 'テ', hiragana: 'て' },
  '데': { katakana: 'デ', hiragana: 'で' },
  '토': { katakana: 'ト', hiragana: 'と' },
  '도': { katakana: 'ド', hiragana: 'ど' },

  // な행 (Na-line)
  '나': { katakana: 'ナ', hiragana: 'な' },
  '니': { katakana: 'ニ', hiragana: 'に' },
  '누': { katakana: 'ヌ', hiragana: 'ぬ' },
  '네': { katakana: 'ネ', hiragana: 'ね' },
  '노': { katakana: 'ノ', hiragana: 'の' },

  // は행 (Ha-line)
  '하': { katakana: 'ハ', hiragana: 'は' },
  '바': { katakana: 'バ', hiragana: 'ば' },
  '파': { katakana: 'パ', hiragana: 'ぱ' },
  '히': { katakana: 'ヒ', hiragana: 'ひ' },
  '비': { katakana: 'ビ', hiragana: 'び' },
  '피': { katakana: 'ピ', hiragana: 'ぴ' },
  '후': { katakana: 'フ', hiragana: 'ふ' },
  '부': { katakana: 'ブ', hiragana: 'ぶ' },
  '푸': { katakana: 'プ', hiragana: 'ぷ' },
  '헤': { katakana: 'ヘ', hiragana: 'へ' },
  '베': { katakana: 'ベ', hiragana: 'べ' },
  '페': { katakana: 'ペ', hiragana: 'ぺ' },
  '호': { katakana: 'ホ', hiragana: 'ほ' },
  '보': { katakana: 'ボ', hiragana: 'ぼ' },
  '포': { katakana: 'ポ', hiragana: 'ぽ' },

  // ま행 (Ma-line)
  '마': { katakana: 'マ', hiragana: 'ま' },
  '미': { katakana: 'ミ', hiragana: 'み' },
  '무': { katakana: 'ム', hiragana: 'む' },
  '메': { katakana: 'メ', hiragana: 'め' },
  '모': { katakana: 'モ', hiragana: 'も' },

  // や행 (Ya-line)
  '야': { katakana: 'ヤ', hiragana: 'や' },
  '유': { katakana: 'ユ', hiragana: 'ゆ' },
  '요': { katakana: 'ヨ', hiragana: 'よ' },

  // ら행 (Ra-line)
  '라': { katakana: 'ラ', hiragana: 'ら' },
  '리': { katakana: 'リ', hiragana: 'り' },
  '루': { katakana: 'ル', hiragana: 'る' },
  '레': { katakana: 'レ', hiragana: 'れ' },
  '로': { katakana: 'ロ', hiragana: 'ろ' },

  // わ행 & ん (Wa-line & N)
  '와': { katakana: 'ワ', hiragana: 'わ' },
  '워': { katakana: 'ヲ', hiragana: 'を' },
  '응': { katakana: 'ン', hiragana: 'ん' },

  // 요음 (Yoon)
  '캬': { katakana: 'キャ', hiragana: 'きゃ' },
  '큐': { katakana: 'キュ', hiragana: 'きゅ' },
  '쿄': { katakana: 'キョ', hiragana: 'きょ' },
  '샤': { katakana: 'シャ', hiragana: 'しゃ' },
  '슈': { katakana: 'シュ', hiragana: 'しゅ' },
  '쇼': { katakana: 'ショ', hiragana: 'しょ' },
  '챠': { katakana: 'チャ', hiragana: 'ちゃ' },
  '차': { katakana: 'チャ', hiragana: 'ちゃ' },
  '츄': { katakana: 'チュ', hiragana: 'ちゅ' },
  '추': { katakana: 'チュ', hiragana: 'ちゅ' },
  '쵸': { katakana: 'チョ', hiragana: 'ちょ' },
  '초': { katakana: 'チョ', hiragana: 'ちょ' },
  '냐': { katakana: 'ニャ', hiragana: 'にゃ' },
  '뉴': { katakana: 'ニュ', hiragana: 'にゅ' },
  '뇨': { katakana: 'ニョ', hiragana: 'にょ' },
  '햐': { katakana: 'ヒャ', hiragana: 'ひゃ' },
  '휴': { katakana: 'ヒュ', hiragana: 'ひゅ' },
  '효': { katakana: 'ヒョ', hiragana: 'ひょ' },
  '먀': { katakana: 'ミャ', hiragana: 'みゃ' },
  '뮤': { katakana: 'ミュ', hiragana: 'みゅ' },
  '묘': { katakana: 'ミョ', hiragana: 'みょ' },
  '랴': { katakana: 'リャ', hiragana: 'りゃ' },
  '류': { katakana: 'リュ', hiragana: 'りゅ' },
  '료': { katakana: 'リョ', hiragana: 'りょ' },
  '갸': { katakana: 'ギャ', hiragana: 'ぎゃ' },
  '규': { katakana: 'ギュ', hiragana: 'ぎゅ' },
  '교': { katakana: 'ギョ', hiragana: 'ぎょ' },
  '쟈': { katakana: 'ジャ', hiragana: 'じゃ' },
  '쥬': { katakana: 'ジュ', hiragana: 'じゅ' },
  '죠': { katakana: 'ジョ', hiragana: 'じょ' },
  '뱌': { katakana: 'ビャ', hiragana: 'びゃ' },
  '뷰': { katakana: 'ビュ', hiragana: 'びゅ' },
  '뵤': { katakana: 'ビョ', hiragana: 'びょ' },
  '퍄': { katakana: 'ピャ', hiragana: 'ぴゃ' },
  '퓨': { katakana: 'ピュ', hiragana: 'ぴゅ' },
  '표': { katakana: 'ピョ', hiragana: 'ぴょ' },

  // 쌍자음 및 경음 표기 대응
  '또': { katakana: 'ト', hiragana: 'と' },
  '까': { katakana: 'カ', hiragana: 'か' },
  '따': { katakana: 'タ', hiragana: 'た' },
  '빠': { katakana: 'パ', hiragana: 'ぱ' },
  '싸': { katakana: 'サ', hiragana: 'さ' },
  '짜': { katakana: 'チャ', hiragana: 'ちゃ' },
  '폰': { katakana: 'フォン', hiragana: 'ふぉん' },
  '혼': { katakana: 'ホン', hiragana: 'ほん' },
  '텡': { katakana: 'テン', hiragana: 'てん' },
  '뎅': { katakana: 'デン', hiragana: 'でん' },

  // 장음 기호
  '-': { katakana: 'ー', hiragana: 'ー' },
  'ー': { katakana: 'ー', hiragana: 'ー' },

  // ㅡ (eu) eager U-vowel mapping (Cheonjiin shortcut: Consonant + ㅡ -> Japanese U-row)
  '크': { katakana: 'ク', hiragana: 'く' },
  '그': { katakana: 'グ', hiragana: 'ぐ' },
  '트': { katakana: 'ツ', hiragana: 'つ' },
  '드': { katakana: 'ヅ', hiragana: 'づ' },
  '프': { katakana: 'プ', hiragana: 'ぷ' },
  '브': { katakana: 'ブ', hiragana: 'ぶ' },
  '느': { katakana: 'ヌ', hiragana: 'ぬ' },
  '르': { katakana: 'ル', hiragana: 'る' },
  '므': { katakana: 'ム', hiragana: 'む' },
  '흐': { katakana: 'フ', hiragana: 'ふ' },
  '으': { katakana: 'ウ', hiragana: 'う' },

  // ㅓ (eo) eager E-vowel mapping (Cheonjiin shortcut: Consonant + ㆍ + ㅣ -> Japanese E-row)
  '커': { katakana: 'ケ', hiragana: 'け' },
  '거': { katakana: 'ゲ', hiragana: 'げ' },
  '터': { katakana: 'テ', hiragana: 'て' },
  '더': { katakana: 'デ', hiragana: 'で' },
  '퍼': { katakana: 'ペ', hiragana: 'ぺ' },
  '버': { katakana: 'ベ', hiragana: 'べ' },
  '서': { katakana: 'セ', hiragana: 'せ' },
  '저': { katakana: 'ゼ', hiragana: 'ぜ' },
  '너': { katakana: 'ネ', hiragana: 'ね' },
  '러': { katakana: 'レ', hiragana: 'れ' },
  '머': { katakana: 'メ', hiragana: 'め' },
  '허': { katakana: 'ヘ', hiragana: 'へ' },
  '어': { katakana: 'エ', hiragana: 'え' },

  // ㅐ (ae) -> E-vowel mapping
  '캐': { katakana: 'ケ', hiragana: 'け' },
  '개': { katakana: 'ゲ', hiragana: 'げ' },
  '태': { katakana: 'テ', hiragana: 'て' },
  '대': { katakana: 'デ', hiragana: 'で' },
  '패': { katakana: 'ペ', hiragana: 'ぺ' },
  '배': { katakana: 'ベ', hiragana: 'べ' },
  '새': { katakana: 'セ', hiragana: 'せ' },
  '재': { katakana: 'ゼ', hiragana: 'ぜ' },
  '내': { katakana: 'ネ', hiragana: 'ね' },
  '래': { katakana: 'レ', hiragana: 'れ' },
  '매': { katakana: 'メ', hiragana: 'め' },
  '해': { katakana: 'ヘ', hiragana: 'へ' },
  '애': { katakana: 'エ', hiragana: 'え' },
};

// Check if a Hangul syllable has a 받침 (jongseong) and decompose into Base + Jongseong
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

export function decomposeHangulChar(char: string): { cho: string; jung: string; jong: string; base: string } | null {
  const code = char.charCodeAt(0) - 0xac00;
  if (code < 0 || code > 11171) return null;
  const choIdx = Math.floor(code / (21 * 28));
  const jungIdx = Math.floor((code % (21 * 28)) / 28);
  const jongIdx = code % 28;

  const cho = CHOSEONG[choIdx];
  const jung = JUNGSEONG[jungIdx];
  const jong = JONGSEONG[jongIdx];

  const baseCode = 0xac00 + (choIdx * 21 + jungIdx) * 28;
  const base = String.fromCharCode(baseCode);

  return { cho, jung, jong, base };
}

// Convert a single Hangul syllable to Katakana & Hiragana
export function convertHangulCharToKana(char: string): KanaPair {
  // 1. Direct match
  if (HANGUL_TO_KANA_MAP[char]) {
    return HANGUL_TO_KANA_MAP[char];
  }

  // 2. Check decomposed jongseong (받침)
  const decomposed = decomposeHangulChar(char);
  if (decomposed) {
    const { jong, base } = decomposed;
    const baseKana = HANGUL_TO_KANA_MAP[base];

    if (baseKana) {
      // 'ㄴ' or 'ㅇ' or 'ㅁ' 받침 -> ン / ん
      if (jong === 'ㄴ' || jong === 'ㅇ' || jong === 'ㅁ') {
        return {
          katakana: baseKana.katakana + 'ン',
          hiragana: baseKana.hiragana + 'ん',
        };
      }
      // 'ㅅ' or 'ㄱ' or 'ㅂ' 받침 -> ッ / っ (촉음 Sokuon)
      if (jong === 'ㅅ' || jong === 'ㄱ' || jong === 'ㅂ' || jong === 'ㄷ') {
        return {
          katakana: baseKana.katakana + 'ッ',
          hiragana: baseKana.hiragana + 'っ',
        };
      }
      // 'ㄹ' 받침 -> ル / る
      if (jong === 'ㄹ') {
        return {
          katakana: baseKana.katakana + 'ル',
          hiragana: baseKana.hiragana + 'る',
        };
      }
    }
  }

  // Fallback: If no mapping, return the char as-is
  return { katakana: char, hiragana: char };
}

// Convert full Hangul text to Japanese Katakana
export function hangulToKatakana(text: string): string {
  if (!text) return '';
  let result = '';
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    result += convertHangulCharToKana(ch).katakana;
  }
  return result;
}

// Convert full Hangul text to Japanese Hiragana
export function hangulToHiragana(text: string): string {
  if (!text) return '';
  let result = '';
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    result += convertHangulCharToKana(ch).hiragana;
  }
  return result;
}

// Lone Consonant Kana mapping (Cheonjiin direct phonetic mapping)
// 1st tap (ㄱ) -> が (voiced/경음), 2nd tap (ㅋ) -> か (unvoiced/청음)
export const LONE_CONSONANT_KANA_MAP: Record<string, { hiragana: string; katakana: string }> = {
  'ㄱ': { hiragana: 'が', katakana: 'ガ' },
  'ㅋ': { hiragana: 'か', katakana: 'カ' },
  'ㄲ': { hiragana: 'っ', katakana: 'ッ' },
  'ㄴ': { hiragana: 'な', katakana: 'ナ' },
  'ㄹ': { hiragana: 'ら', katakana: 'ラ' },
  'ㄷ': { hiragana: 'だ', katakana: 'ダ' },
  'ㅌ': { hiragana: 'た', katakana: 'タ' },
  'ㄸ': { hiragana: 'っ', katakana: 'ッ' },
  'ㅂ': { hiragana: 'ば', katakana: 'バ' },
  'ㅍ': { hiragana: 'ぱ', katakana: 'パ' },
  'ㅃ': { hiragana: 'っ', katakana: 'ッ' },
  'ㅅ': { hiragana: 'さ', katakana: 'サ' },
  'ㅎ': { hiragana: 'は', katakana: 'ハ' },
  'ㅆ': { hiragana: 'っ', katakana: 'ッ' },
  'ㅈ': { hiragana: 'ざ', katakana: 'ザ' },
  'ㅊ': { hiragana: 'ちゃ', katakana: 'チャ' },
  'ㅉ': { hiragana: 'っ', katakana: 'ッ' },
  'ㅇ': { hiragana: 'あ', katakana: 'ア' },
  'ㅁ': { hiragana: 'ま', katakana: 'マ' },
};

// Consonant + Dot intermediate prediction mapping (heaven dot leads to O / E / YO vowels)
export const DOT_INTERMEDIATE_MAP: Record<string, { o: string; e: string; yo: string }> = {
  'ㄱ': { o: 'ご', e: 'げ', yo: 'ぎょ' },
  'ㅋ': { o: 'こ', e: 'け', yo: 'きょ' },
  'ㄴ': { o: 'の', e: 'ね', yo: 'にょ' },
  'ㄷ': { o: 'ど', e: 'で', yo: 'ぢょ' },
  'ㅌ': { o: 'と', e: 'て', yo: 'ちょ' },
  'ㅂ': { o: 'ぼ', e: 'べ', yo: 'びょ' },
  'ㅍ': { o: 'ぽ', e: 'ぺ', yo: 'ぴょ' },
  'ㅅ': { o: 'そ', e: 'せ', yo: 'しょ' },
  'ㅎ': { o: 'ほ', e: 'へ', yo: 'ひょ' },
  'ㅈ': { o: 'ぞ', e: 'ぜ', yo: 'じょ' },
  'ㅊ': { o: 'ちょ', e: 'ちぇ', yo: 'ちょ' },
  'ㅇ': { o: 'お', e: 'え', yo: 'よ' },
  'ㅁ': { o: 'も', e: 'め', yo: 'みょ' },
  'ㄹ': { o: 'ろ', e: 'れ', yo: 'りょ' },
};

// Convert Hangul input (including incomplete jamos) to Hiragana for live speech bubble display
export function hangulInputToHiragana(text: string): string {
  if (!text) return '';
  let result = '';
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];

    // Check consonant + dot intermediate state (e.g., ㅋㆍ -> こ / ㅋㆍㆍ -> きょ)
    if (LONE_CONSONANT_KANA_MAP[ch] !== undefined && text[i + 1] === 'ㆍ') {
      const isDoubleDot = text[i + 2] === 'ㆍ';
      if (DOT_INTERMEDIATE_MAP[ch]) {
        result += isDoubleDot ? DOT_INTERMEDIATE_MAP[ch].yo : DOT_INTERMEDIATE_MAP[ch].o;
        i += isDoubleDot ? 2 : 1; // consume actual dot characters
        continue;
      }
    }

    // Check lone consonant
    if (LONE_CONSONANT_KANA_MAP[ch] !== undefined) {
      result += LONE_CONSONANT_KANA_MAP[ch].hiragana;
      continue;
    }
    // Dots or lone vowels
    if (ch === 'ㆍ' || ch === 'ㆍㆍ') {
      continue;
    }
    if (ch === 'ㅣ') {
      result += 'い';
      continue;
    }
    if (ch === 'ㅡ') {
      result += 'う';
      continue;
    }
    // Full Hangul syllable (가-힣)
    const code = ch.charCodeAt(0) - 0xac00;
    if (code >= 0 && code <= 11171) {
      result += convertHangulCharToKana(ch).hiragana;
    } else {
      // Already Hiragana, Kanji, Katakana, Latin, space, etc.
      result += ch;
    }
  }
  return result;
}

// Lone Jamo phonetic representation mapping
export const LONE_JAMO_MAP: Record<string, string> = {
  'ㄱ': 'k',
  'ㄲ': 'kk',
  'ㄴ': 'n',
  'ㄷ': 't',
  'ㄸ': 'tt',
  'ㄹ': 'r',
  'ㅁ': 'm',
  'ㅂ': 'p',
  'ㅃ': 'pp',
  'ㅅ': 's',
  'ㅆ': 'ss',
  'ㅇ': '',
  'ㅈ': 'ch',
  'ㅉ': 'tch',
  'ㅊ': 'ch',
  'ㅋ': 'k',
  'ㅌ': 't',
  'ㅍ': 'p',
  'ㅎ': 'h',
  'ㆍ': '·',
  'ㆍㆍ': '··',
  'ㅣ': 'i',
  'ㅡ': 'u',
};

// Convert Hangul input (including incomplete jamos) to Katakana for live bubble display
export function hangulInputToKatakana(text: string): string {
  if (!text) return '';
  let result = '';
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    // If it's a lone jamo
    if (LONE_JAMO_MAP[ch] !== undefined) {
      result += LONE_JAMO_MAP[ch];
      continue;
    }
    // If it's a full Hangul syllable (가-힣)
    const code = ch.charCodeAt(0) - 0xac00;
    if (code >= 0 && code <= 11171) {
      result += convertHangulCharToKana(ch).katakana;
    } else {
      // Non-Hangul (Japanese Kanji, Kana, Latin, punctuation, spaces)
      result += ch;
    }
  }
  return result;
}

// Split text into already committed/converted prefix and active trailing Hangul segment
export function splitTrailingHangul(text: string): { prefix: string; hangul: string } {
  if (!text) return { prefix: '', hangul: '' };
  const match = text.match(/([가-힣ㄱ-ㅎㅏ-ㅣㆍ]+)$/);
  if (!match) {
    return { prefix: text, hangul: '' };
  }
  const hangul = match[1];
  const prefix = text.slice(0, text.length - hangul.length);
  return { prefix, hangul };
}
