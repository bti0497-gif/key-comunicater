// Standard Multilingual Corpus Presets across 3 Genres (Daily, Prose, Academic)

import { MultilingualCorpusItem } from '../types';

export const MULTILINGUAL_CORPUS_PRESETS: MultilingualCorpusItem[] = [
  // ================= 🇯🇵 JAPANESE =================
  {
    id: 'ja_daily_01',
    language: 'japanese',
    genre: 'daily',
    title: '일상 대화: 날씨와 안부 (Daily Chat)',
    sourceText: 'こんにちは、今日のお天気はどうですか？',
    description: '가장 흔한 일상 인사와 날씨 대화로 기본 가나 및 상용 한자(今日, 天気) 변환 테스트',
  },
  {
    id: 'ja_prose_01',
    language: 'japanese',
    genre: 'prose',
    title: '문학 산문: 나는 고양이로소이다 발췌 (Prose Literature)',
    sourceText: '吾輩は猫である。名前はまだ無い。どこで生れたかとんと見当がつかぬ。',
    description: '나쓰메 소세키의 대표 산문. 서술형 문체와 조사의 유려한 흐름 측정',
  },
  {
    id: 'ja_academic_01',
    language: 'japanese',
    genre: 'academic',
    title: '학술 논문: 인공지능과 모바일 입력 연구 (Academic Abstract)',
    sourceText: '人工知能と自然言語処理技術の発展により、モバイル入力効率が飛躍的に向上した。',
    description: '고난도 한자 숙어(自然言語処理技術, 飛躍的, 向上) 변환 타수와 속도 집중 계측',
  },

  // ================= 🇨🇳 CHINESE =================
  {
    id: 'zh_daily_01',
    language: 'chinese',
    genre: 'daily',
    title: '일상 회화: 인사와 식사 약속 (Daily Conversation)',
    sourceText: '你好，今天的天气真好，我们一起去吃饭吧。',
    description: '일상 구어체 성모/운모 조합 및 기초 한자 9키 병음 입력 효율 비교',
  },
  {
    id: 'zh_prose_01',
    language: 'chinese',
    genre: 'prose',
    title: '문학 산문: 시간의 흐름과 인생 (Literary Prose)',
    sourceText: '时间是一条奔流不息的河流，我们在岁月的长河中漫步前行。',
    description: '서정적 문학 어휘와 성조 결합에 따른 한자 변환 정확도 측정',
  },
  {
    id: 'zh_academic_01',
    language: 'chinese',
    genre: 'academic',
    title: '과학 논문: 딥러닝 모델의 언어 생성 연구 (Science Paper Abstract)',
    sourceText: '基于深度学习的大规模语言模型在跨语言文本生成中展现出强大的泛化能力。',
    description: '전문 학술 용어(深度学习, 大规模, 泛化能力)의 병음 다의성 해소 타수 정량 분석',
  },

  // ================= 🇲🇳 MONGOLIAN =================
  {
    id: 'mn_daily_01',
    language: 'mongolian',
    genre: 'daily',
    title: '일상 대화: 아침 인사와 날씨 (Daily Greeting)',
    sourceText: 'Сайн байна уу? Өнөөдөр цаг агаар ямар байна вэ?',
    description: '기초 회화 문장을 통한 몽골어 키릴 자판 vs 천지인 모음조화 기본 타수 비교',
  },
  {
    id: 'mn_prose_01',
    language: 'mongolian',
    genre: 'prose',
    title: '문학 산문: 초원의 아침 풍경 (Steppe Morning Prose)',
    sourceText: 'Тал нутгийн нар мандах үед өглөөний сэрүүн салхи сэвэлзэн үлээж байв.',
    description: '풍부한 수식어와 몽골어 고유 모음(Ө, Ү, Э) 연속 조합 타건 피로도 검증',
  },
  {
    id: 'mn_academic_01',
    language: 'mongolian',
    genre: 'academic',
    title: '생태학 논문: 중앙아시아 기후 변화 연구 (Ecology Research)',
    sourceText: 'Уур амьсгалын өөрчлөлт нь Төв Азийн бэлчээрийн экосистемд шууд нөлөөлж байна.',
    description: '외래어 표기(экосистем) 및 장음/모음조화 규칙의 천지인 12키 압축 효과 계측',
  },
];

// Helper: Parse user-provided custom text or .txt file
export function createCustomCorpusItem(
  title: string,
  sourceText: string,
  language: 'japanese' | 'chinese' | 'mongolian',
  genre: 'daily' | 'prose' | 'academic'
): MultilingualCorpusItem {
  return {
    id: `custom_${Date.now()}`,
    language,
    genre,
    title: title || '사용자 커스텀 대본',
    sourceText: sourceText.trim(),
    description: `사용자 직접 입력 대본 (글자 수: ${sourceText.trim().length}자)`,
    isCustom: true,
  };
}

// Calculate text statistics (e.g. Hanzi ratio, length)
export function analyzeCorpusStats(text: string) {
  const totalChars = text.length;
  const noSpaceLength = text.replace(/\s+/g, '').length;
  
  // Hanzi / Kanji regex: [\u4e00-\u9fa5]
  const hanziMatches = text.match(/[\u4e00-\u9fa5]/g) || [];
  const hanziCount = hanziMatches.length;
  const hanziRatio = noSpaceLength > 0 ? Math.round((hanziCount / noSpaceLength) * 100) : 0;

  return {
    totalChars,
    noSpaceLength,
    hanziCount,
    hanziRatio,
  };
}
