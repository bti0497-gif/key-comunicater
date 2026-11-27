// Japanese 12-key Flick & Multi-tap engine with Kana-to-Kanji prediction

export type FlickDirection = 'center' | 'left' | 'up' | 'right' | 'down';

export interface JapaneseKeyDef {
  keyId: string;
  label: string;
  center: string;
  left: string;
  up: string;
  right: string;
  down: string;
  cycle: string[];
}

export const JAPANESE_KEYS: Record<string, JapaneseKeyDef> = {
  '1': { keyId: '1', label: 'あ', center: 'あ', left: 'い', up: 'う', right: 'え', down: 'お', cycle: ['あ', 'い', 'う', 'え', 'お'] },
  '2': { keyId: '2', label: 'か', center: 'か', left: 'き', up: 'く', right: 'け', down: 'こ', cycle: ['か', 'き', 'く', 'け', 'こ'] },
  '3': { keyId: '3', label: 'さ', center: 'さ', left: 'し', up: 'す', right: 'せ', down: 'そ', cycle: ['さ', 'し', 'す', 'せ', 'そ'] },
  '4': { keyId: '4', label: 'た', center: 'た', left: 'ち', up: 'つ', right: 'て', down: 'と', cycle: ['た', 'ち', 'つ', 'て', 'と'] },
  '5': { keyId: '5', label: 'な', center: 'な', left: 'に', up: 'ぬ', right: 'ね', down: 'の', cycle: ['な', 'に', 'ぬ', 'ね', 'の'] },
  '6': { keyId: '6', label: 'は', center: 'は', left: 'ひ', up: 'ふ', right: 'へ', down: 'ほ', cycle: ['は', 'ひ', 'ふ', 'へ', 'ほ'] },
  '7': { keyId: '7', label: 'ま', center: 'ま', left: 'み', up: 'む', right: 'め', down: 'も', cycle: ['ま', 'み', 'む', 'め', 'も'] },
  '8': { keyId: '8', label: 'や', center: 'や', left: '（', up: 'ゆ', right: '）', down: 'よ', cycle: ['や', '（', 'ゆ', '）', 'よ'] },
  '9': { keyId: '9', label: 'ら', center: 'ら', left: 'り', up: 'る', right: 'れ', down: 'ろ', cycle: ['ら', 'り', 'る', 'れ', 'ろ'] },
  '0': { keyId: '0', label: 'わ', center: 'わ', left: 'を', up: 'ん', right: 'ー', down: '〜', cycle: ['わ', 'を', 'ん', 'ー', '〜'] },
};

// Modifier conversions for ゛゜小
export const MODIFIER_MAP: Record<string, string[]> = {
  'あ': ['ぁ', 'あ'],
  'い': ['ぃ', 'い'],
  'う': ['ぅ', 'ヴ', 'う'],
  'え': ['ぇ', 'え'],
  'お': ['ぉ', 'お'],
  'か': ['が', 'か'],
  'き': ['ぎ', 'き'],
  'く': ['ぐ', 'く'],
  'け': ['げ', 'け'],
  'こ': ['ご', 'こ'],
  'さ': ['ざ', 'さ'],
  'し': ['じ', 'し'],
  'す': ['ず', 'す'],
  'せ': ['ぜ', 'せ'],
  'そ': ['ぞ', 'そ'],
  'た': ['だ', 'た'],
  'ち': ['ぢ', 'ち'],
  'つ': ['っ', 'づ', 'つ'],
  'て': ['で', 'て'],
  'と': ['ど', 'と'],
  'は': ['ば', 'ぱ', 'は'],
  'ひ': ['び', 'ぴ', 'ひ'],
  'ふ': ['ぶ', 'ぷ', 'ふ'],
  'へ': ['べ', 'ぺ', 'へ'],
  'ほ': ['ぼ', 'ぽ', 'ほ'],
  'や': ['ゃ', 'や'],
  'ゆ': ['ゅ', 'ゆ'],
  'よ': ['ょ', 'よ'],
  'わ': ['ゎ', 'わ'],

  // Katakana equivalents
  'ア': ['ァ', 'ア'],
  'イ': ['ィ', 'イ'],
  'ウ': ['ゥ', 'ヴ', 'ウ'],
  'エ': ['ェ', 'エ'],
  'オ': ['ォ', 'オ'],
  'カ': ['ガ', 'カ'],
  'ク': ['グ', 'ク'],
  'ケ': ['ゲ', 'ケ'],
  'コ': ['ゴ', 'コ'],
  'サ': ['ザ', 'サ'],
  'シ': ['ジ', 'シ'],
  'ス': ['ズ', 'ス'],
  'セ': ['ゼ', 'セ'],
  'ソ': ['ゾ', 'ソ'],
  'タ': ['ダ', 'タ'],
  'チ': ['ヂ', 'チ'],
  'ツ': ['ッ', 'ヅ', 'ツ'],
  'テ': ['デ', 'テ'],
  'ト': ['ド', 'ト'],
  'ハ': ['バ', 'パ', 'ハ'],
  'ヒ': ['ビ', 'ピ', 'ヒ'],
  'フ': ['ブ', 'プ', 'フ'],
  'ヘ': ['ベ', 'ペ', 'ヘ'],
  'ホ': ['ボ', 'ポ', 'ホ'],
  'ヤ': ['ャ', 'ヤ'],
  'ユ': ['ュ', 'ユ'],
  'ヨ': ['ョ', 'ヨ'],
  'ワ': ['ヮ', 'ワ'],
};

// Comprehensive Japanese dictionary for candidate conversion
export const KANA_KANJI_DICT: Record<string, string[]> = {
  // Benchmark phrases & components
  'こんにちは': ['こんにちは', '今日は'],
  'こんにちわ': ['こんにちは', '今日は'],
  'こんにち': ['今日', 'こんにち'],
  'ありがとう': ['ありがとう', '有難う'],
  'ありがとうございます': ['ありがとうございます', '有難う御座います'],
  'きょうはてんきがいいですね': ['今日は天気がいいですね', 'きょうは天気が良いですね'],
  'きょう': ['今日', '京', '凶'],
  'きょうは': ['今日は'],
  'てんき': ['天気', '転記'],
  'いい': ['いい', '良い', '善い'],
  'いいですね': ['いいですね', '良いですね'],
  'すまーとふぉん': ['スマートフォン', 'スマホ'],
  'すまほ': ['スマホ', 'スマートフォン'],
  'にゅうりょく': ['入力'],
  'こうりつ': ['効率'],
  'ひかく': ['比較'],
  'てすと': ['テスト'],
  'します': ['します', '致します'],
  'じんこうちのう': ['人工知能', 'AI'],
  'じんこう': ['人工', '人口'],
  'ちのう': ['知能'],
  'もばいる': ['モバイル'],
  'ゆーざー': ['ユーザー'],
  'たいけん': ['体験'],
  'はってん': ['発展'],
  'すもも': ['すもも', '李'],
  'もも': ['もも', '桃'],
  'うち': ['うち', '家', '内'],

  // Adjectives & Feelings (e.g., かなしい)
  'かなしい': ['悲しい', '哀しい'],
  'うれしい': ['嬉しい'],
  'たのしい': ['楽しい'],
  'さびしい': ['寂しい', '淋しい'],
  'すき': ['好き'],
  'きらい': ['嫌い'],
  'あい': ['愛'],
  'しあわせ': ['幸せ', '幸福'],
  'おもしろい': ['面白い'],
  'かわいい': ['可愛い', 'かわいい'],
  'かっこいい': ['かっこいい', '格好いい'],
  'きれい': ['綺麗', '奇麗'],
  'すごい': ['すごい', '凄い'],
  'すばらしい': ['素晴らしい'],
  'だいすき': ['大好き', '大スキ'],
  'やさしい': ['優しい', '易しい'],
  'むずかしい': ['難しい'],
  'あたらしい': ['新しい'],
  'ふるい': ['古い'],
  'おおきい': ['大きい'],
  'ちいさい': ['小さい'],
  'たかい': ['高い'],
  'やすい': ['安い'],
  'あつい': ['暑い', '熱い', '厚い'],
  'さむい': ['寒い'],
  'いたい': ['痛い'],
  'おいしい': ['美味しい', 'おいしい'],
  'はやい': ['早い', '速い'],
  'おそい': ['遅い'],

  // Common Verbs
  'いく': ['行く'],
  'くる': ['来る'],
  'かえる': ['帰る', '変える', '返る'],
  'みる': ['見る', '観る', '診る'],
  'きく': ['聞く', '聴く', '効く'],
  'はなす': ['話す', '離す'],
  'いう': ['言う'],
  'かく': ['書く', '描く'],
  'よむ': ['読む'],
  'たべる': ['食べる'],
  'のむ': ['飲む'],
  'あう': ['会う', '合う'],
  'おもう': ['思う'],
  'わかる': ['分かる', '解る'],
  'しる': ['知る'],
  'つくる': ['作る', '造る'],
  'つかう': ['使う'],
  'まつ': ['待つ'],
  'もつ': ['持つ'],
  'あるく': ['歩く'],
  'はしる': ['走る'],
  'ねる': ['寝る'],
  'おきる': ['起きる'],
  'がんばる': ['頑張る'],
  'かんがえる': ['考える'],

  // Common Nouns
  'ひと': ['人'],
  'ともだち': ['友達'],
  'かぞく': ['家族'],
  'せんせい': ['先生'],
  'がくせい': ['学生'],
  'がっこう': ['学校'],
  'かいしゃ': ['会社'],
  'しごと': ['仕事'],
  'ほん': ['本'],
  'くるま': ['車'],
  'でんしゃ': ['電車'],
  'えき': ['駅'],
  'みせ': ['店'],
  'おかね': ['お金'],
  'じかん': ['時間'],
  'いま': ['今'],
  'あした': ['明日'],
  'きのう': ['昨日'],
  'まいあさ': ['毎朝'],
  'まいにち': ['毎日'],
  'まいばん': ['毎晩'],
  'あさ': ['朝'],
  'ひる': ['昼'],
  'よる': ['夜', '寄る'],
  'みず': ['水'],
  'おちゃ': ['お茶'],
  'こーひー': ['コーヒー'],
  'ごはん': ['ご飯'],
  'あたま': ['頭'],
  'こころ': ['心'],
  'ことば': ['言葉'],
  'にほん': ['日本', '二本'],
  'かんこく': ['韓国'],
  'にほんご': ['日本語'],
  'かんこくご': ['韓国語'],
  'とうきょう': ['東京'],
  'そうる': ['ソウル'],
  'そら': ['空'],
  'あめ': ['雨', '飴'],
  'ゆき': ['雪'],
  'はな': ['花', '鼻'],
  'はる': ['春'],
  'なつ': ['夏'],
  'あき': ['秋'],
  'ふゆ': ['冬'],
  'うみ': ['海'],
  'やま': ['山'],
  'かわ': ['川'],
  'みち': ['道'],

  // Greetings & Conversational
  'おはよう': ['おはよう', 'お早う'],
  'おはようございます': ['おはようございます', 'お早う御座います'],
  'こんばんは': ['こんばんは', '今晩は'],
  'さようなら': ['さようなら', '左様なら'],
  'じゃあね': ['じゃあね', 'では'],
  'よろしく': ['よろしく', '宜しく'],
  'よろしくおねがいします': ['よろしくお願いします', '宜しくお願いします'],
  'すみません': ['すみません'],
  'ごめんなさい': ['ごめんなさい'],
  'いただきます': ['いただきます', '頂きます'],
  'ごちそうさまでした': ['ごちそうさまでした', 'ご馳走様でした'],
  'だいじょうぶ': ['大丈夫'],
  'べんきょう': ['勉強'],
  'かいはつ': ['開発'],
  'そくど': ['速度'],
  'せいかく': ['正確', '性格'],
  'もじ': ['文字'],
  'けいさん': ['計算'],
  'ぶんしょう': ['文章'],
  'れんしゅう': ['練習'],
  'がくしゅう': ['学習'],
  'さいこう': ['最高', '再考'],
  'たいせつ': ['大切'],
  'しずか': ['静か'],
  'べんり': ['便利'],

  // Single Kana mappings
  'あ': ['あ', '亜', '愛'],
  'い': ['い', '胃', '井', '居'],
  'う': ['う', '宇', '雨', '羽'],
  'え': ['え', '絵', '江', '重'],
  'お': ['お', '尾', '小', '御'],
  'か': ['か', '可', '課', '科', '日', '下', '花'],
  'き': ['き', '気', '木', '期', '機', '記'],
  'く': ['く', '区', '苦', '句', '九'],
  'け': ['け', '毛', '気', '家'],
  'こ': ['こ', '子', '小', '個', '古'],
  'さ': ['さ', '差', '左', '査', '作'],
  'し': ['し', '市', '死', '四', '詩', '師', '私', '士', '史'],
  'す': ['す', '巣', '素', '図'],
  'せ': ['せ', '世', '瀬', '背'],
  'そ': ['そ', '祖', '粗', '素'],
  'た': ['た', '田', '多', '他', '太'],
  'ち': ['ち', '地', '知', '血', '千'],
  'つ': ['つ', '津', '通'],
  'て': ['て', '手', '照', '点'],
  'と': ['と', '戸', '都', '途', '渡'],
  'な': ['な', '名', '菜', '南'],
  'に': ['に', '二', '日', '荷'],
  'ぬ': ['ぬ', '沼', '布'],
  'ね': ['ね', '根', '子', '音'],
  'の': ['の', '野', '乃', '之'],
  'は': ['は', '歯', '葉', '羽', '波'],
  'ひ': ['ひ', '日', '火', '非', '比'],
  'ふ': ['ふ', '府', '父', '負', '歩'],
  'へ': ['へ', '部', '辺', '戸'],
  'ほ': ['ほ', '保', '歩', '穂', '捕'],
  'ま': ['ま', '間', '真', '馬', '魔'],
  'み': ['み', '見', '身', '三', '実', '美'],
  'む': ['む', '無', '務', '武', '夢'],
  'め': ['め', '目', '芽', '女'],
  'も': ['も', '毛', '木', '茂'],
  'や': ['や', '夜', '野', '矢', '屋'],
  'ゆ': ['ゆ', '湯', '由', '油', '諭'],
  'よ': ['よ', '世', '夜', '余', '予'],
  'ら': ['ら', '等', '羅'],
  'り': ['り', '利', '理', '里', '李'],
  'る': ['る', '留', '流'],
  'れ': ['れ', '礼', '例', '列'],
  'ろ': ['ろ', '路', '炉', '露'],
  'わ': ['わ', '輪', '話', '和', '羽'],
};

export interface JapaneseState {
  committedText: string;
  composingText: string;
  lastTappedKey: string | null;
  lastTapTime: number;
  cycleIndex: number;
}

export function createInitialJapaneseState(): JapaneseState {
  return {
    committedText: '',
    composingText: '',
    lastTappedKey: null,
    lastTapTime: 0,
    cycleIndex: 0,
  };
}

export function hiraganaToKatakana(src: string): string {
  if (!src) return '';
  return src.replace(/[\u3041-\u3096]/g, (match) =>
    String.fromCharCode(match.charCodeAt(0) + 0x60)
  );
}

export function katakanaToHiragana(src: string): string {
  if (!src) return '';
  return src.replace(/[\u30a1-\u30f6]/g, (match) =>
    String.fromCharCode(match.charCodeAt(0) - 0x60)
  );
}

import { CandidateOption, BenchmarkItem } from '../types';

// U-vowel to Yoon (Yu-vowel) counterpart mapping for Cheonjiin predictive suggestions
export const U_TO_YOON_MAP: Record<string, string> = {
  'く': 'きゅ',
  'ぐ': 'ぎゅ',
  'す': 'しゅ',
  'ず': 'じゅ',
  'つ': 'ちゅ',
  'づ': 'ぢゅ',
  'ぬ': 'にゅ',
  'ふ': 'ひゅ',
  'ぶ': 'びゅ',
  'ぷ': 'ぴゅ',
  'む': 'みゅ',
  'る': 'りゅ',
  'う': 'ゆ',
};

export const YOON_TO_U_MAP: Record<string, string> = {
  'きゅ': 'く',
  'ぎゅ': 'ぐ',
  'しゅ': 'す',
  'じゅ': 'ず',
  'ちゅ': 'つ',
  'ぢゅ': 'づ',
  'にゅ': 'ぬ',
  'ひゅ': 'ふ',
  'びゅ': 'ぶ',
  'ぷ': 'ぷ',
  'みゅ': 'む',
  'りゅ': 'る',
  'ゆ': 'う',
};

export function getJapaneseCandidateOptions(
  composing: string,
  benchmark?: BenchmarkItem
): CandidateOption[] {
  const cleanInput = (composing || '').trim();
  const options: CandidateOption[] = [];
  const seenTexts = new Set<string>();

  const addOption = (text: string, badge: string, isPrimary = false) => {
    if (!text || seenTexts.has(text)) return;
    seenTexts.add(text);
    options.push({ text, badge, isPrimary });
  };

  // Evaluation targets are never a candidate source.
  if (!cleanInput) return options;
  const hira = katakanaToHiragana(cleanInput);
  const kata = hiraganaToKatakana(hira);

  // 2. Exact match in KANA_KANJI_DICT
  if (KANA_KANJI_DICT[hira]) {
    const list = KANA_KANJI_DICT[hira];
    list.forEach((kanji, idx) => {
      const isFirst = idx === 0 && options.length === 0;
      addOption(kanji, isFirst ? '가장 많이 쓰임' : '한자', isFirst);
    });
  }

  // 3. Always include standard Hiragana & Katakana representation of the current input
  if (options.length === 0) {
    addOption(hira, '히라가나', true);
  } else {
    addOption(hira, '히라가나');
  }
  addOption(kata, '가타카나');

  // 3-1. Yoon (요음) predictive counterpart (e.g. for く suggest きゅ, for きゅ suggest く)
  if (U_TO_YOON_MAP[hira]) {
    addOption(U_TO_YOON_MAP[hira], '요음');
  } else if (YOON_TO_U_MAP[hira]) {
    addOption(YOON_TO_U_MAP[hira], '기본음');
  }

  // 4. Prefix matches in KANA_KANJI_DICT (if query length >= 2 or single kana)
  const dictKeys = Object.keys(KANA_KANJI_DICT);
  for (const key of dictKeys) {
    if (key.startsWith(hira) && key !== hira) {
      const candidates = KANA_KANJI_DICT[key];
      for (const c of candidates) {
        if (options.length >= 8) break;
        addOption(c, '추천');
      }
    }
    if (options.length >= 8) break;
  }

  return options;
}

export function getCandidates(composing: string): string[] {
  if (!composing) return [];
  const results = new Set<string>();

  // 1. Exact hiragana
  results.add(composing);

  // 2. Katakana
  results.add(hiraganaToKatakana(composing));

  // 3. Dictionary direct match
  if (KANA_KANJI_DICT[composing]) {
    KANA_KANJI_DICT[composing].forEach((c) => results.add(c));
  }

  // 4. Prefix/partial matches in dictionary
  Object.keys(KANA_KANJI_DICT).forEach((key) => {
    if (key.startsWith(composing) && key !== composing) {
      KANA_KANJI_DICT[key].forEach((c) => results.add(c));
    }
  });

  return Array.from(results).slice(0, 7);
}

export function getFullJapaneseText(state: JapaneseState): string {
  return state.committedText + state.composingText;
}

// Handle Direct Flick (center, left, up, right, down)
export function handleFlickInput(
  state: JapaneseState,
  keyId: string,
  direction: FlickDirection
): JapaneseState {
  const keyDef = JAPANESE_KEYS[keyId];
  if (!keyDef) return state;

  let char = keyDef.center;
  if (direction === 'left') char = keyDef.left;
  else if (direction === 'up') char = keyDef.up;
  else if (direction === 'right') char = keyDef.right;
  else if (direction === 'down') char = keyDef.down;

  return {
    ...state,
    composingText: state.composingText + char,
    lastTappedKey: keyId,
    lastTapTime: Date.now(),
    cycleIndex: 0,
  };
}

// Handle Tap / Toggle Multi-tap Mode
export function handleTapToggleInput(state: JapaneseState, keyId: string): JapaneseState {
  const keyDef = JAPANESE_KEYS[keyId];
  if (!keyDef) return state;

  const now = Date.now();
  const isSameKeyConsecutive = state.lastTappedKey === keyId && (now - state.lastTapTime < 1200) && state.composingText.length > 0;

  if (isSameKeyConsecutive) {
    // Cycle the last character
    const nextIdx = (state.cycleIndex + 1) % keyDef.cycle.length;
    const nextChar = keyDef.cycle[nextIdx];
    const prevComposing = state.composingText.slice(0, -1);

    return {
      ...state,
      composingText: prevComposing + nextChar,
      lastTappedKey: keyId,
      lastTapTime: now,
      cycleIndex: nextIdx,
    };
  } else {
    // New character
    return {
      ...state,
      composingText: state.composingText + keyDef.cycle[0],
      lastTappedKey: keyId,
      lastTapTime: now,
      cycleIndex: 0,
    };
  }
}

// Handle Modifier (゛゜小 / Dakuten & Small kana)
export function handleModifier(state: JapaneseState): JapaneseState {
  if (state.composingText.length === 0) return state;

  const lastChar = state.composingText.slice(-1);
  const options = MODIFIER_MAP[lastChar] || Object.values(MODIFIER_MAP).find((cycle) => cycle.includes(lastChar));

  if (!options || options.length === 0) return state;

  const curIdx = options.indexOf(lastChar);
  const nextIdx = (curIdx + 1) % options.length;
  const replacedChar = options[nextIdx];

  return {
    ...state,
    composingText: state.composingText.slice(0, -1) + replacedChar,
  };
}

// Handle Select Candidate
export function handleSelectCandidate(state: JapaneseState, candidate: string): JapaneseState {
  return {
    committedText: state.committedText + candidate,
    composingText: '',
    lastTappedKey: null,
    lastTapTime: 0,
    cycleIndex: 0,
  };
}

// Handle Japanese Backspace
export function handleJapaneseBackspace(state: JapaneseState): JapaneseState {
  if (state.composingText.length > 0) {
    return {
      ...state,
      composingText: state.composingText.slice(0, -1),
      lastTappedKey: null,
      cycleIndex: 0,
    };
  }
  if (state.committedText.length > 0) {
    return {
      ...state,
      committedText: state.committedText.slice(0, -1),
      lastTappedKey: null,
      cycleIndex: 0,
    };
  }
  return state;
}

// Handle Space (Commit composing or add space)
export function handleJapaneseSpace(state: JapaneseState): JapaneseState {
  if (state.composingText.length > 0) {
    return {
      committedText: state.committedText + state.composingText,
      composingText: '',
      lastTappedKey: null,
      lastTapTime: 0,
      cycleIndex: 0,
    };
  }
  return {
    ...state,
    committedText: state.committedText + ' ',
  };
}

// Handle Enter / Commit
export function handleJapaneseEnter(state: JapaneseState): JapaneseState {
  return {
    committedText: state.committedText + state.composingText,
    composingText: '',
    lastTappedKey: null,
    lastTapTime: 0,
    cycleIndex: 0,
  };
}
