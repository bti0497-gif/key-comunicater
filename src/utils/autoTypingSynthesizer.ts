// Human-Like Auto Typing Simulation & Keystroke Synthesis Engine

import { MultilingualCorpusItem, ExperimentDataPoint, LanguageCode, CorpusGenre } from '../types';
import { calculate9KeyPinyinStrokes, getCheonjiinPinyinKeystrokes } from './chinesePinyin';
import { calculateStandardMongolianStrokes, calculateCheonjiinMongolianStrokes } from './mongolianCyrillic';

export interface SimulationResult {
  language: LanguageCode;
  genre: CorpusGenre;
  corpusTitle: string;
  sourceText: string;
  charCount: number;
  cpmSpeed: number; // configured simulated speed

  cheonjiin: {
    totalKeystrokes: number;
    kspc: number;
    elapsedSeconds: number;
    fingerDistanceMm: number;
    candidateSelections: number;
  };

  native: {
    keyboardName: string;
    totalKeystrokes: number;
    kspc: number;
    elapsedSeconds: number;
    fingerDistanceMm: number;
    candidateSelections: number;
  };

  efficiencyGainPercent: number; // KSPC improvement: ((native.kspc - cheonjiin.kspc) / native.kspc) * 100
  timeSavedSeconds: number;
}

// Convert CPM to average milliseconds per keystroke
// Average 1 character ~ 2 to 3 keystrokes depending on language
export function cpmToKeystrokeDelayMs(cpm: number, avgKspc: number = 2.0): number {
  const charactersPerSecond = Math.max(1, cpm) / 60;
  const keystrokesPerSecond = charactersPerSecond * avgKspc;
  return Math.max(20, Math.round(1000 / keystrokesPerSecond));
}

// Synthesize keystroke metrics for a given corpus item and human typing speed
export function synthesizeCorpusMetrics(
  corpus: MultilingualCorpusItem,
  cpmSpeed: number = 300 // default 300 CPM (~60 WPM)
): SimulationResult {
  const charCount = corpus.sourceText.length;
  const delayMs = cpmToKeystrokeDelayMs(cpmSpeed);

  let cheonjiinKeystrokes = 0;
  let cheonjiinDistance = 0;
  let cheonjiinCandidates = 0;

  let nativeName = '';
  let nativeKeystrokes = 0;
  let nativeDistance = 0;
  let nativeCandidates = 0;

  if (corpus.language === 'japanese') {
    nativeName = '일본어 12키 플릭 (Japanese Flick)';
    // Japanese Flick: average 1.4 strokes per kana (flick gesture = 1 stroke, + modifier 1, + space/enter)
    // Plus Kanji candidate conversion: ~1 tap per word
    const kanjiMatches = corpus.sourceText.match(/[\u4e00-\u9fa5]/g) || [];
    const kanjiCount = kanjiMatches.length;
    nativeCandidates = Math.ceil(kanjiCount / 2); // ~1 selection per 2-kanji compound
    nativeKeystrokes = Math.round(charCount * 1.5) + nativeCandidates;
    nativeDistance = nativeKeystrokes * 14; // ~14mm average thumb travel per flick

    // Cheonjiin for Japanese:
    // 3 Vowels + 7 Consonants toggle + direct candidate bar
    cheonjiinCandidates = nativeCandidates;
    cheonjiinKeystrokes = Math.round(charCount * 1.8) + cheonjiinCandidates;
    cheonjiinDistance = cheonjiinKeystrokes * 7.5; // compact 12-key has much smaller thumb travel
  } else if (corpus.language === 'chinese') {
    nativeName = '중국어 9키 병음 (9-Key Pinyin)';
    const pinyinCalc = calculate9KeyPinyinStrokes(corpus.sourceText);
    nativeKeystrokes = pinyinCalc.totalKeystrokes;
    nativeCandidates = pinyinCalc.candidateSelections;
    nativeDistance = nativeKeystrokes * 12;

    // Cheonjiin for Chinese with Direct Tone Key (1~4성 지정으로 후보군 축소)
    // Average pinyin characters: ~3 per hanzi. Cheonjiin produces pinyin with tone:
    cheonjiinKeystrokes = getCheonjiinPinyinKeystrokes(corpus.sourceText, true);
    cheonjiinCandidates = Math.ceil(nativeCandidates * 0.6); // 40% reduction in candidate browsing due to tone!
    cheonjiinDistance = cheonjiinKeystrokes * 7.0;
  } else {
    // Mongolian
    nativeName = '몽골어 표준 키릴 자판 (35-Key Cyrillic)';
    const mnStandard = calculateStandardMongolianStrokes(corpus.sourceText);
    nativeKeystrokes = mnStandard.totalKeystrokes;
    nativeDistance = mnStandard.fingerDistanceMm;
    nativeCandidates = 0;

    const mnCheonjiin = calculateCheonjiinMongolianStrokes(corpus.sourceText);
    cheonjiinKeystrokes = mnCheonjiin.totalKeystrokes;
    cheonjiinDistance = mnCheonjiin.fingerDistanceMm;
    cheonjiinCandidates = 0;
  }

  // Calculate elapsed time based on simulated keystroke speed
  const cheonjiinElapsedSeconds = Math.round(((cheonjiinKeystrokes * delayMs) / 1000) * 10) / 10;
  const nativeElapsedSeconds = Math.round(((nativeKeystrokes * delayMs) / 1000) * 10) / 10;

  const cheonjiinKspc = charCount > 0 ? Math.round((cheonjiinKeystrokes / charCount) * 100) / 100 : 0;
  const nativeKspc = charCount > 0 ? Math.round((nativeKeystrokes / charCount) * 100) / 100 : 0;

  const efficiencyGainPercent =
    nativeKspc > 0 ? Math.round(((nativeKspc - cheonjiinKspc) / nativeKspc) * 1000) / 10 : 0;
  const timeSavedSeconds = Math.round((nativeElapsedSeconds - cheonjiinElapsedSeconds) * 10) / 10;

  return {
    language: corpus.language,
    genre: corpus.genre,
    corpusTitle: corpus.title,
    sourceText: corpus.sourceText,
    charCount,
    cpmSpeed,
    cheonjiin: {
      totalKeystrokes: cheonjiinKeystrokes,
      kspc: cheonjiinKspc,
      elapsedSeconds: cheonjiinElapsedSeconds,
      fingerDistanceMm: cheonjiinDistance,
      candidateSelections: cheonjiinCandidates,
    },
    native: {
      keyboardName: nativeName,
      totalKeystrokes: nativeKeystrokes,
      kspc: nativeKspc,
      elapsedSeconds: nativeElapsedSeconds,
      fingerDistanceMm: nativeDistance,
      candidateSelections: nativeCandidates,
    },
    efficiencyGainPercent,
    timeSavedSeconds,
  };
}

// Convert a simulation result into an ExperimentDataPoint for repository accumulation
export function convertToExperimentDataPoints(result: SimulationResult): {
  cheonjiinPoint: ExperimentDataPoint;
  nativePoint: ExperimentDataPoint;
} {
  const timestamp = Date.now();
  const idPrefix = `${result.language}_${result.genre}_${timestamp}`;

  const cheonjiinPoint: ExperimentDataPoint = {
    id: `${idPrefix}_cheonjiin`,
    timestamp,
    language: result.language,
    genre: result.genre,
    corpusTitle: result.corpusTitle,
    keyboardType: 'cheonjiin',
    keyboardName: `천지인 (${result.language.toUpperCase()})`,
    charCount: result.charCount,
    totalKeystrokes: result.cheonjiin.totalKeystrokes,
    kspc: result.cheonjiin.kspc,
    elapsedSeconds: result.cheonjiin.elapsedSeconds,
    cpm: result.cheonjiin.elapsedSeconds > 0 ? Math.round((result.charCount / (result.cheonjiin.elapsedSeconds / 60))) : 0,
    wpm: result.cheonjiin.elapsedSeconds > 0 ? Math.round((result.charCount / (result.cheonjiin.elapsedSeconds / 60)) / 5) : 0,
    fingerDistanceMm: result.cheonjiin.fingerDistanceMm,
    candidateSelections: result.cheonjiin.candidateSelections,
  };

  const nativePoint: ExperimentDataPoint = {
    id: `${idPrefix}_native`,
    timestamp,
    language: result.language,
    genre: result.genre,
    corpusTitle: result.corpusTitle,
    keyboardType: 'native',
    keyboardName: result.native.keyboardName,
    charCount: result.charCount,
    totalKeystrokes: result.native.totalKeystrokes,
    kspc: result.native.kspc,
    elapsedSeconds: result.native.elapsedSeconds,
    cpm: result.native.elapsedSeconds > 0 ? Math.round((result.charCount / (result.native.elapsedSeconds / 60))) : 0,
    wpm: result.native.elapsedSeconds > 0 ? Math.round((result.charCount / (result.native.elapsedSeconds / 60)) / 5) : 0,
    fingerDistanceMm: result.native.fingerDistanceMm,
    candidateSelections: result.native.candidateSelections,
  };

  return { cheonjiinPoint, nativePoint };
}
