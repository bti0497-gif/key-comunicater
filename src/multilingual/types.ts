// Shared types for Multilingual (Japanese, Chinese, Mongolian) & PC 2-Set engines

export type MultilingualLanguage = 'japanese' | 'chinese' | 'mongolian';
export type ViewMode = 'chat' | 'document';
export type ExperimentConditionMode = 'basic' | 'prediction' | 'abbreviation';

// Chinese Tone representation: 0 = unspecified, 1..4 = Mandarin tones 1-4, 5 = neutral tone
export type ToneValue = 0 | 1 | 2 | 3 | 4 | 5;
export type TonePolicy = 'omit' | 't1_cycle';

export interface MultilingualAction {
  kind:
    | 'consonant'
    | 'vowel'
    | 'digit'
    | 'char'
    | 'shift'
    | 'toneCycle'
    | 'toneNeutral'
    | 'toneClear'
    | 'syllable'
    | 'candidate'
    | 'next'
    | 'space'
    | 'symbol'
    | 'backspace'
    | 'commit'
    | 'lineEnd';
  key: string;
  line?: number;
}

export interface MultilingualCorpusScript {
  id: string;
  language: MultilingualLanguage;
  genre: 'daily' | 'prose' | 'academic';
  viewMode: ViewMode;
  title: string;
  text: string;
  description: string;
  // Optional syllable-by-syllable pinyin reading hint for deterministic planning
  pinyinSegments?: { pinyin: string; tone: ToneValue; target: string }[];
}
