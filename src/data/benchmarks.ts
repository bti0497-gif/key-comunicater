import { BenchmarkItem } from '../types';

export const BENCHMARK_PRESETS: BenchmarkItem[] = [
  {
    id: 'greeting_basic',
    title: 'こんにちは (기본 인사)',
    category: 'daily',
    difficulty: 'Easy',
    japaneseText: 'こんにちは', // 가장 많이 쓰이는 표준 형식
    hiraganaText: 'こんにちは',
    katakanaText: 'コンニチハ',
    kanjiMixedText: '今日は',
    koreanText: '콘니치와',
    description: '가장 대표적인 일상 인사말로 천지인 음차(콘니치와) vs 일어 12키 플릭(こんにちは) 비교',
  },
  {
    id: 'thank_you',
    title: 'ありがとうございます (감사 인사)',
    category: 'daily',
    difficulty: 'Easy',
    japaneseText: 'ありがとうございます', // 가장 많이 쓰이는 표준 형식
    hiraganaText: 'ありがとうございます',
    katakanaText: 'アリガトウゴザイマス',
    kanjiMixedText: '有難う御座います',
    koreanText: '아리가또고자이마스',
    description: '감사 표현: 천지인 음차(아리가또고자이마스) vs 일어 12키 플릭 비교',
  },
  {
    id: 'weather_chat',
    title: '今日は天気がいいですね (날씨 회화)',
    category: 'daily',
    difficulty: 'Medium',
    japaneseText: '今日は天気がとてもいいですね', // 가장 많이 쓰이는 형식 (한자+히라가나 혼합)
    hiraganaText: 'きょうはてんきがとてもいいですね',
    katakanaText: 'キョウハテンキガトテモイイデスネ',
    kanjiMixedText: '今日は天気がとても良いですね',
    koreanText: '쿄-와 텡키가 토테모 이이데스네',
    description: '조사와 수식어가 포함된 일상 대화 텍스트 비교',
  },
  {
    id: 'efficiency_test',
    title: 'スマートフォンの入力効率 (스마트폰 입력)',
    category: 'tech',
    difficulty: 'Medium',
    japaneseText: 'スマートフォンの入力効率を比較します', // 가타카나+한자+히라가나 복합 형식
    hiraganaText: 'すまーとほんのにゅうりょくこうりつをひかくします',
    katakanaText: 'スマートフォンのニュウリョクコウリツヲヒカクシマス',
    kanjiMixedText: 'スマートフォンの入力効率を比較します',
    koreanText: '스마-토혼노 뉴-료쿠코-리츠오 히카쿠시마스',
    description: '외래어(가타카나)와 한자어가 포함된 문장 비교',
  },
  {
    id: 'tongue_twister',
    title: 'すもももももももものうち (연속 타건)',
    category: 'challenge',
    difficulty: 'Hard',
    japaneseText: 'すももも桃も桃のうち', // 가장 많이 쓰이는 한자 혼합 형식
    hiraganaText: 'すもももももももものうち',
    katakanaText: 'スモモモモモモモモノウチ',
    kanjiMixedText: '李も桃も桃のうち',
    koreanText: '스모모모 모모모 모모노 우치',
    description: '동일 카나/음소 반복 타건 시 두 자판의 제어 속도 및 KSPC 극한 비교',
  },
];
