import * as C from '../utils/hangulCheonjiin';
import * as J from '../utils/japaneseFlick';
import {decodeCodaText} from '../language-rules/japanese-coda';
import {SYMBOLS} from '../experiment/engine';
import {lookupExtendedJapaneseByChoseong,lookupExtendedJapaneseCandidates} from './japaneseExtendedDict';
import type {ErgonomicActionEvent} from '../ergonomics/layoutMetrics';
import type {ExperimentConditionMode} from './types';

export type JapaneseKeyboard = 'cheonjiin' | 'japanese';

// This machine receives physical keys, directions and zero-based candidate slots only.
export class JapaneseBenchmarkReplay {
  private hangul = C.createInitialCheonjiinState();
  private kana = J.createInitialJapaneseState();
  output = '';
  finished = false;
  constructor(readonly keyboard: JapaneseKeyboard, readonly mode: ExperimentConditionMode) {}

  reading(): string | null {
    if (this.keyboard === 'japanese') return this.kana.composingText;
    const result = decodeCodaText(C.getFullText(this.hangul), true);
    return result.complete ? result.reading : null;
  }
  candidates(): string[] {
    const raw = C.getFullText(this.hangul);
    if (this.mode === 'abbreviation' && /^[ㄱ-ㅎ]{2,}$/.test(raw)) return lookupExtendedJapaneseByChoseong([...raw]);
    return lookupExtendedJapaneseCandidates(this.reading() ?? '', this.mode !== 'basic');
  }
  private commit(text: string | null) {
    if (text === null) throw Error('Incomplete reading');
    this.output += text;
    this.hangul = C.createInitialCheonjiinState();
    this.kana = J.createInitialJapaneseState();
  }
  step(a: ErgonomicActionEvent) {
    if (this.finished) throw Error('Input after finish');
    const c = this.keyboard === 'cheonjiin';
    if (c && a.kind === 'consonant' && Object.hasOwn(C.CONSONANT_GROUPS,a.key)) this.hangul = C.handleConsonant(this.hangul,a.key);
    else if (c && a.kind === 'vowel' && (a.key === 'ㅡ' || a.key === 'ㅣ' || a.key === 'ㆍ')) this.hangul = C.handleVowel(this.hangul,a.key);
    else if (c && a.kind === 'next') this.hangul = C.commitCurrentSyllable(this.hangul);
    else if (!c && a.kind === 'flick' && Object.hasOwn(J.JAPANESE_KEYS,a.key) && a.direction && ['center','left','up','right','down'].includes(a.direction))
      this.kana = J.handleFlickInput(this.kana,a.key,a.direction);
    else if (!c && a.kind === 'modifier') this.kana = J.handleModifier(this.kana);
    else if (a.kind === 'symbol' && SYMBOLS.includes(a.key) && !(this.keyboard === 'japanese' && a.key === 'ー')) {
      if (c) {
        this.hangul = C.commitCurrentSyllable(this.hangul);
        this.hangul.committedText += a.key;
      } else this.kana = {...this.kana,composingText:this.kana.composingText+a.key};
    } else if (a.kind === 'candidate') {
      const selected = this.candidates()[a.rank ?? -1];
      if (!selected || a.key !== 'candidate') throw Error('Unavailable candidate slot');
      this.commit(selected);
    } else if (['commit','lineEnd','space','finish'].includes(a.kind)) {
      this.commit(this.reading());
      if (a.kind === 'lineEnd') this.output += '\n';
      if (a.kind === 'space') this.output += ' ';
      this.finished = a.kind === 'finish';
    } else throw Error('Unsupported physical key: '+a.kind+'/'+a.key);
  }
}
