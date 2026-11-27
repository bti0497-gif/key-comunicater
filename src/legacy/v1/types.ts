export type LanguageCode = 'japanese' | 'chinese' | 'mongolian';
export type CorpusGenre = 'daily' | 'prose' | 'academic';
export type KeyboardType = 'cheonjiin' | 'japanese' | 'chinese_9key' | 'mongolian_cyrillic';

export interface KeystrokeLog {
  timestamp: number;
  key: string;
  charProduced: string;
  isBackspace?: boolean;
  coords?: { x: number; y: number };
}

export interface TypingMetrics {
  startTime: number | null;
  endTime: number | null;
  elapsedSeconds: number;
  totalKeystrokes: number;
  backspaces: number;
  charCount: number;
  targetLength: number;
  accuracy: number; // 0 to 100
  cpm: number; // characters per minute
  wpm: number; // words per minute
  kspc: number; // keystrokes per character
  fingerDistanceMm: number; // estimated thumb travel distance
  isCompleted: boolean;
  keystrokeLogs: KeystrokeLog[];
  candidateSelections?: number;
}

export interface CandidateOption {
  text: string;
  badge?: string; // '가장 많이 쓰임', '히라가나', '가타카나', '한자혼합', '음차'
  isPrimary?: boolean;
}

export interface BenchmarkItem {
  id: string;
  title: string;
  category: 'daily' | 'business' | 'tech' | 'challenge' | 'custom';
  koreanText: string;
  japaneseText: string; // 가장 많이 쓰이는 표준 형식
  hiraganaText?: string; // 순수 히라가나
  katakanaText?: string; // 순수 가타카나
  kanjiMixedText?: string; // 한자·카나 혼합형
  difficulty: 'Easy' | 'Medium' | 'Hard';
  description?: string;
}

export interface MultilingualCorpusItem {
  id: string;
  language: LanguageCode;
  genre: CorpusGenre;
  title: string;
  sourceText: string;
  cheonjiinPhoneticText?: string;
  description?: string;
  isCustom?: boolean;
}

export interface SimulatedKeyAction {
  key: string;
  actionType: 'press' | 'flick' | 'candidate_select' | 'space' | 'enter' | 'modifier';
  direction?: 'center' | 'up' | 'left' | 'down' | 'right';
  charProduced: string;
  coords?: { x: number; y: number };
  durationMs?: number;
}

export interface ExperimentDataPoint {
  id: string;
  timestamp: number;
  language: LanguageCode;
  genre: CorpusGenre;
  corpusTitle: string;
  keyboardType: 'cheonjiin' | 'native';
  keyboardName: string;
  charCount: number;
  totalKeystrokes: number;
  kspc: number;
  elapsedSeconds: number;
  cpm: number;
  wpm: number;
  fingerDistanceMm: number;
  candidateSelections: number;
}

export interface ComparisonReport {
  benchmark: BenchmarkItem;
  cheonjiinMetrics: TypingMetrics;
  japaneseMetrics: TypingMetrics;
  winner: {
    speed: 'cheonjiin' | 'japanese' | 'tie';
    efficiency: 'cheonjiin' | 'japanese' | 'tie';
    accuracy: 'cheonjiin' | 'japanese' | 'tie';
    ergonomics: 'cheonjiin' | 'japanese' | 'tie';
  };
  analysisNotes: string[];
}

