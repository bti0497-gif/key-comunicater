import * as C from '../utils/hangulCheonjiin';
import * as J from '../utils/japaneseFlick';
import {standardInput, type RuleSetId} from '../language-rules/japanese';
import { HANGUL_TO_KANA_MAP, decomposeHangulChar, hangulInputToHiragana, LONE_CONSONANT_KANA_MAP, splitTrailingHangul } from '../utils/hangulToKana';
import {CODA_PILOT_ID,decodeCodaText,codaPreview,standardCodaTokens} from '../language-rules/japanese-coda';
import {PHONETIC_PILOT_ID,orthographyForReading} from '../language-rules/japanese-orthography';
import {orthographyBoundary,pendingOrthography,revisableAmbiguity,type OrthographyState} from './orthography-state';
export {pendingOrthography} from './orthography-state';

export type Keyboard = 'cheonjiin' | 'japanese';
export type Mode = 'basic' | 'prediction' | 'abbreviation';
export type Action = { kind: 'consonant' | 'vowel' | 'flick' | 'modifier' | 'next' | 'space' | 'symbol' | 'candidate' | 'backspace' | 'commit' | 'lineEnd'; key: string; direction?: J.FlickDirection; line?: number };
export const VERSIONS = { engine: '1.0.3', mapping: 'existing-table-1', dictionary: 'built-in-1', planner: 'verified-heuristic-4' };
export const CODA_VERSIONS={engine:'1.1.0',mapping:'hangul-coda-1',dictionary:'built-in-1',planner:'verified-coda-1'};
export const PHONETIC_VERSIONS={engine:'1.2.0',mapping:'hangul-coda-1',dictionary:'built-in-1',planner:'declared-phonetic-1',orthography:'ja-topic-wa-1'};
export const versionsForRuleSet=(id?:RuleSetId)=>id===PHONETIC_PILOT_ID?PHONETIC_VERSIONS:id===CODA_PILOT_ID?CODA_VERSIONS:VERSIONS;
const codaRule=(id?:RuleSetId)=>id===CODA_PILOT_ID||id===PHONETIC_PILOT_ID;
export const SYMBOLS = Array.from('、。！？!?.,:;「」（）()0123456789ー〜');
export const DEFAULT_MODEL = { version: 'assumed-action-1', tapMs: 160, flickExtraMs: 80, candidateSearchMs: 240, candidateRankMs: 80, commitMs: 160, assumption: '프로토타입 가정값. 인간 속도 측정값 아님.', distancePolicy: '미산출: 물리 좌표계 미보정', characterPolicy: 'Unicode code points; spaces, punctuation and LF included', seed: null };
export type Model = typeof DEFAULT_MODEL;
export interface InputState { ruleSetId?:typeof CODA_PILOT_ID|typeof PHONETIC_PILOT_ID;orthography?:OrthographyState; c: C.CheonjiinState; j: J.JapaneseState; output: string; line: number; }
export const initialInput = (id?:RuleSetId): InputState => ({ c: C.createInitialCheonjiinState(), j: J.createInitialJapaneseState(), output: '', line: 0,...(codaRule(id)?{ruleSetId:id as InputState['ruleSetId']}:{}) ,...(id===PHONETIC_PILOT_ID?{orthography:{version:'ja-topic-wa-1',segments:[]}}:{})});
export const hangulPreview=(s:InputState,text:string)=>codaRule(s.ruleSetId)?codaPreview(text):hangulInputToHiragana(text);
export const activeReading = (s: InputState, keyboard: Keyboard) => keyboard === 'cheonjiin' ? (codaRule(s.ruleSetId)?decodeCodaText(splitTrailingHangul(C.getFullText(s.c)).hangul).reading:hangulInputToHiragana(splitTrailingHangul(C.getFullText(s.c)).hangul)) : s.j.composingText;
export const displayText = (s: InputState, keyboard: Keyboard) => s.output + (keyboard === 'cheonjiin' ? hangulPreview(s,C.getFullText(s.c)) : J.getFullJapaneseText(s.j));
export type PhysicalInput = { control: Exclude<Action['kind'],'next'|'lineEnd'> | 'enter' | 'finish'; key?: string; direction?: J.FlickDirection };
/** Explicit physical roles: confirm stays on this line; Enter adds LF;
 * send finishes without LF. Space/next depends only on composition state. */
export function physicalFromAction(a:Action):PhysicalInput {
  if (a.kind === 'lineEnd') return {control:a.key === '\n' ? 'enter' : 'finish'};
  if (a.kind === 'next' || a.kind === 'space') return {control:'space'};
  if (a.kind === 'commit' || a.kind === 'modifier' || a.kind === 'backspace') return {control:a.kind};
  return a.kind === 'flick' ? {control:'flick',key:a.key,direction:a.direction} : {control:a.kind,key:a.key};
}
export function actionFromPhysical(s:InputState,keyboard:Keyboard,input:PhysicalInput):Action {
  const {control,key,direction}=input;
  if (control === 'enter' || control === 'finish') return {kind:'lineEnd',key:control === 'enter' ? '\n' : ''};
  if (control === 'space') {
    const composing = keyboard === 'cheonjiin' ? s.c.currentCho !== null || s.c.currentJung !== null || s.c.currentJong !== null : !!s.j.composingText;
    return {kind:composing ? 'next' : 'space',key:'space'};
  }
  if (control === 'commit' || control === 'modifier' || control === 'backspace') return {kind:control,key:control};
  if (!key) throw new Error('입력 키가 없습니다.');
  return control === 'flick' ? {kind:control,key,direction} : {kind:control,key};
}
export function replayKey(a:Action):string {
  const input=physicalFromAction(a);
  return input.key || input.control;
}
const inverse = Object.entries(HANGUL_TO_KANA_MAP).filter(([h]) => !!decomposeHangulChar(h)).sort((a, b) => b[1].hiragana.length - a[1].hiragana.length);
function abbreviation(reading: string): string {
  let pattern = '';
  for (let i = 0; i < reading.length;) {
    const pair = inverse.find(([, k]) => reading.startsWith(k.hiragana, i));
    if (!pair) return '';
    pattern += decomposeHangulChar(pair[0])!.cho;
    i += pair[1].hiragana.length;
  }
  return pattern;
}
export function candidates(s: InputState, keyboard: Keyboard, mode: Mode): string[] {
  const phonetic=keyboard==='cheonjiin'&&s.ruleSetId===PHONETIC_PILOT_ID;
  const revision=phonetic?revisableAmbiguity(s):undefined;
  if(revision)return orthographyForReading(revision.reading).alternatives;
  const raw = keyboard === 'cheonjiin' ? splitTrailingHangul(C.getFullText(s.c)).hangul : s.j.composingText;
  if (!raw) return [];
  if(keyboard==='cheonjiin'&&codaRule(s.ruleSetId)&&!decodeCodaText(raw).complete)return [];
  const reading = activeReading(s, keyboard);
  const exact = J.KANA_KANJI_DICT[reading] || [];
  const result = [reading,...(phonetic?(pendingOrthography(s)?.alternatives??[]):[]), J.hiraganaToKatakana(reading), ...exact];
  if (mode !== 'basic') for (const [r, values] of Object.entries(J.KANA_KANJI_DICT)) {
    if (r.startsWith(reading)) result.push(...values);
    if (mode === 'abbreviation' && keyboard === 'cheonjiin' && /^[ㄱ-ㅎ]+$/.test(raw) && abbreviation(r).startsWith(raw)) result.push(...values);
  }
  return [...new Set(result)].filter(Boolean);
}
/** The only semantic transition path used by both manual UI and automatic playback. */
export function transition(s: InputState, keyboard: Keyboard, a: Action, mode: Mode): InputState {
  if (!['consonant','vowel','flick','modifier','next','space','symbol','candidate','backspace','commit','lineEnd'].includes(a.kind)) throw new Error('알 수 없는 동작입니다.');
  if (a.kind === 'consonant' && (keyboard !== 'cheonjiin' || !C.CONSONANT_GROUPS[a.key])) throw new Error('지원하지 않는 자음 키입니다.');
  if (a.kind === 'vowel' && (keyboard !== 'cheonjiin' || !['ㅣ','ㆍ','ㅡ'].includes(a.key))) throw new Error('지원하지 않는 모음 키입니다.');
  if (a.kind === 'flick' && (keyboard !== 'japanese' || !J.JAPANESE_KEYS[a.key] || !['center','left','up','right','down'].includes(a.direction || ''))) throw new Error('지원하지 않는 플릭입니다.');
  if (a.kind === 'modifier' && keyboard !== 'japanese') throw new Error('지원하지 않는 변환 키입니다.');
  if (a.kind === 'lineEnd' && a.key !== '' && a.key !== '\n') throw new Error('줄 확정은 LF 또는 마지막 줄 확정만 허용합니다.');
  let { c, j, output, line } = s;
  if(s.ruleSetId===PHONETIC_PILOT_ID){
    if(mode!=='basic')throw new Error('pilot-4는 B0 기본 입력만 지원합니다.');
    if(a.kind==='symbol'&&!SYMBOLS.includes(a.key))throw new Error(`미지원 기호: ${a.key}`);
    if(keyboard==='cheonjiin'&&a.kind==='next'&&!decodeCodaText(C.getFullText(c)).complete)throw new Error('pilot-4: 미완성/미지원 발음 조합입니다.');
    if(keyboard==='cheonjiin'){const result=orthographyBoundary(s,a,candidates(s,keyboard,mode));if(result)return result;}
  }
  if(keyboard==='cheonjiin'&&s.ruleSetId===CODA_PILOT_ID&&['candidate','next','space','commit','lineEnd','symbol'].includes(a.kind)&&!decodeCodaText(C.getFullText(c),true).complete)throw new Error('pilot-3: 미완성/미지원 받침·본음입니다. 삭제·수정한 뒤 다음/확정하세요.');
  if (a.kind === 'candidate') {
    if (!candidates(s, keyboard, mode).includes(a.key)) throw new Error(`제공되지 않은 후보: ${a.key}`);
    if (keyboard === 'cheonjiin') c = C.applyCandidateToCheonjiinState(c, a.key);
    else j = J.handleSelectCandidate(j, a.key);
  } else if (a.kind === 'lineEnd') {
    output = displayText(s, keyboard) + a.key;
    c = C.createInitialCheonjiinState(); j = J.createInitialJapaneseState(); line++;
  } else if (a.kind === 'commit') {
    output = displayText(s, keyboard);
    c = C.createInitialCheonjiinState(); j = J.createInitialJapaneseState();
  } else if (keyboard === 'cheonjiin') {
    if (a.kind === 'consonant') c = C.handleConsonant(c, a.key);
    else if (a.kind === 'vowel') c = C.handleVowel(c, a.key as 'ㅣ' | 'ㆍ' | 'ㅡ');
    else if (a.kind === 'next') c = C.commitCurrentSyllable(c);
    else if (a.kind === 'space') c = C.handleSpace(c);
    else if (a.kind === 'backspace') c = C.handleBackspace(c);
    else if (a.kind === 'symbol') {
      if (!SYMBOLS.includes(a.key)) throw new Error(`미지원 기호: ${a.key}`);
      c = C.commitCurrentSyllable(c); c = { ...c, committedText: c.committedText + a.key };
    }
  } else {
    if (a.kind === 'flick') j = { ...J.handleFlickInput(j, a.key, a.direction!), lastTapTime: 0 };
    else if (a.kind === 'modifier') j = J.handleModifier(j);
    else if (a.kind === 'next') j = J.handleJapaneseEnter(j);
    else if (a.kind === 'space') j = J.handleJapaneseSpace(j);
    else if (a.kind === 'backspace') j = J.handleJapaneseBackspace(j);
    else if (a.kind === 'symbol') {
      if (!SYMBOLS.includes(a.key)) throw new Error(`미지원 기호: ${a.key}`);
      j = J.handleJapaneseEnter(j); j = { ...j, committedText: j.committedText + a.key };
    }
  }
  return { c, j, output, line,...(s.ruleSetId?{ruleSetId:s.ruleSetId}:{}),...(s.orthography?{orthography:s.orthography}:{}) };
}

function consonantActions(cho: string): Action[] | null {
  for (const [key, group] of Object.entries(C.CONSONANT_GROUPS)) {
    const index = group.indexOf(cho);
    if (index >= 0) return Array.from({ length: index + 1 }, () => ({ kind: 'consonant', key }));
  }
  return null;
}
export function hangulActions(h: string): Action[] | null {
  const d = decomposeHangulChar(h);
  if (!d) return consonantActions(h);
  const start = consonantActions(d.cho);
  if (!start) return null;
  let state = C.createInitialCheonjiinState();
  for (const a of start) state = C.handleConsonant(state, a.key);
  const queue: { state: C.CheonjiinState; actions: Action[] }[] = [{ state, actions: [] }];
  const visited = new Set<string>();
  for (let index = 0; index < queue.length; index++) {
    const q = queue[index];
    if (q.state.currentJung === d.jung && !q.state.committedText) {
      const tail = d.jong ? consonantActions(d.jong) : [];
      if (!tail) return null;
      const actions = [...start, ...q.actions, ...tail];
      let checked = C.createInitialCheonjiinState();
      for (const a of actions) checked = a.kind === 'consonant' ? C.handleConsonant(checked, a.key) : C.handleVowel(checked, a.key as 'ㅣ' | 'ㆍ' | 'ㅡ');
      return C.getFullText(checked) === h ? actions : null;
    }
    if (q.actions.length >= 6) continue;
    for (const key of ['ㅣ', 'ㆍ', 'ㅡ'] as const) {
      const n = C.handleVowel(q.state, key);
      if (n.committedText) continue;
      const signature = JSON.stringify(n);
      if (!visited.has(signature)) { visited.add(signature); queue.push({ state: n, actions: [...q.actions, { kind: 'vowel', key }] }); }
    }
  }
  return null;
}
const kanaCache = new Map<string, Action[] | null>();
export function kanaActions(kana: string, keyboard: Keyboard): Action[] | null {
  const cacheKey = keyboard + kana;
  if (kanaCache.has(cacheKey)) return kanaCache.get(cacheKey)?.map(a => ({ ...a })) ?? null;
  let best: Action[] | null = null;
  if (keyboard === 'cheonjiin') {
    // Preserve the existing mapping. Full syllables are used for baseline, lone っ is explicit.
    const entries = [...inverse, ...Object.entries(LONE_CONSONANT_KANA_MAP).filter(([, pair]) => pair.hiragana === 'っ')];
    // The converter also supports final-consonant syllables absent from the
    // explicit table (e.g. 칸 -> かん). Consider only exact converter outputs.
    for (const [h,pair] of inverse) {
      const d = decomposeHangulChar(h)!;
      if (d.jong || !kana.startsWith(pair.hiragana)) continue;
      for (let jong = 1; jong < 28; jong++) {
        const compound = String.fromCharCode(h.charCodeAt(0)+jong);
        if (hangulInputToHiragana(compound) === kana) entries.push([compound,{...pair,hiragana:kana}]);
      }
    }
    for (const [h, pair] of entries) if (pair.hiragana === kana) {
      const actions = hangulActions(h);
      if (actions && (!best || actions.length < best.length)) best = [...actions, { kind: 'next', key: 'space' }];
    }
  } else {
    for (const key of Object.values(J.JAPANESE_KEYS)) for (const direction of ['center', 'left', 'up', 'right', 'down'] as const) {
      let s = J.handleFlickInput(J.createInitialJapaneseState(), key.keyId, direction);
      const actions: Action[] = [{ kind: 'flick', key: key.keyId, direction }];
      for (let step = 0; step < 4; step++) {
        if (s.composingText === kana && (!best || actions.length < best.length)) best = [...actions];
        s = J.handleModifier(s); actions.push({ kind: 'modifier', key: 'modifier' });
      }
    }
  }
  kanaCache.set(cacheKey, best ? Object.freeze(best.map(a => Object.freeze({ ...a }))) as unknown as Action[] : null);
  return best?.map(a => ({ ...a })) ?? null;
}
function readingActions(reading: string, keyboard: Keyboard,ruleSetId?:RuleSetId): Action[] | null {
  if(codaRule(ruleSetId)&&keyboard==='cheonjiin'){
    const tokens=standardCodaTokens(reading);if(!tokens)return null;
    const paths=tokens.map(token=>hangulActions(token));if(paths.some(p=>p===null))return null;
    return paths.flatMap(path=>[...path!,{kind:'next',key:'space'} as Action]);
  }
  const result: Action[] = [];
  for (let i = 0; i < reading.length;) {
    let found = false;
    for (const length of [3, 2, 1]) {
      const token = reading.slice(i, i + length);
      if (token.length !== length) continue;
      const standard = ruleSetId && keyboard === 'cheonjiin' ? standardInput(token,ruleSetId) : null;
      const path = standard ? standard === 'ー' ? [{kind:'symbol',key:'ー'} as Action] : hangulActions(standard) : null;
      const actions = ruleSetId && keyboard === 'cheonjiin' ? path && (standard === 'ー' ? path : [...path,{kind:'next',key:'space'} as Action]) : kanaActions(token, keyboard);
      if (actions) { result.push(...actions); i += length; found = true; break; }
    }
    if (!found) return null;
  }
  return result;
}
export interface Plan { actions: Action[]; failure: null | { line: number; offset: number; text: string; reason: string }; }
export function experimentContext(text:string) {
  return {
    physicalKeyPolicy:'확정=같은 줄 유지; Enter=LF 줄바꿈; 전송=LF 없는 입력 완료; 공백/다음=현재 조합 상태에 따라 해석',
    plannerPolicy:'검증된 휴리스틱: 긴 사전 구간 우선, 같은 구간의 최소 동작 수; 전체 최소 타수/시간 보장 없음',
    keyboardReference:'프로젝트 자체 일본어 12키 플릭 배열; 특정 제품/OS/IME 버전 재현 아님',
    symbolPolicy:'공통 실험용 직접 기호 팔레트: 1탭, 실제 IME 모드 전환·스크롤 비용 미반영',
    dictionaryPolicy:'built-in-1 고정 순서; 접두사 추천, 천지인 초성 접두사; 실측 빈도·문맥 모델 없음',
    dictionaryMatches:[...new Set(Object.values(J.KANA_KANJI_DICT).flat().filter(value=>value && text.includes(value)))],
  };
}
/** Segment only through available independent dictionary entries or keyboard-supported kana. */
export function planText(text: string, keyboard: Keyboard, mode: Mode,ruleSetId?:RuleSetId,readingHint?:string): Plan {
  if(ruleSetId===PHONETIC_PILOT_ID&&keyboard==='cheonjiin')return planPhonetic(text,mode,readingHint);
  // Declared phonetic reading is a Cheonjiin condition. The comparison keyboard
  // keeps typing Japanese spelling, with no /wa/ correction or cost change.
  if(ruleSetId===PHONETIC_PILOT_ID&&keyboard==='japanese')readingHint=undefined;
  const actions: Action[] = [];
  if (!text.length) return {actions,failure:null};
  let state = initialInput(ruleSetId);
  const lines = text.split('\n');
  const readingLines=readingHint?.split('\n');
  if(readingLines && readingLines.length!==lines.length)return {actions,failure:{line:0,offset:0,text:'',reason:'명시한 읽기와 원문의 줄 수가 다름'}};
  for (let line = 0; line < lines.length; line++) {
    const target = lines[line];
    let readingOffset=0;
    for (let offset = 0; offset < target.length;) {
      const choices: { target: string; reading: string }[] = [];
      for (const [reading, values] of Object.entries(J.KANA_KANJI_DICT)) for (const value of values) if (target.startsWith(value, offset)) choices.push({ target: value, reading });
      for (const length of ruleSetId===CODA_PILOT_ID&&keyboard==='cheonjiin'?[3,2,1]:[2,1]) {
        const token = target.slice(offset, offset + length);
        if((ruleSetId==='ja-min-pilot-2'||ruleSetId===CODA_PILOT_ID) && /^[ぁぃぅぇぉゃゅょゎ]$/.test(target[offset+length] || ''))continue;
        if(ruleSetId===CODA_PILOT_ID&&keyboard==='cheonjiin'&&/^[んっ]$/.test(target[offset+length]||''))continue;
        if (token.length === length && /^[\u3041-\u3096\u30a1-\u30f6ー]+$/.test(token)) choices.push({ target: token, reading: J.katakanaToHiragana(token) });
      }
      choices.sort((a, b) => b.target.length - a.target.length);
      let selected: Action[] | null = null;
      let count = 0;
      let consumedReading='';
      for (const choice of choices) {
        if(readingLines && !readingLines[line].startsWith(choice.reading,readingOffset))continue;
        let path = readingActions(choice.reading, keyboard,ruleSetId);
        if (!path) continue;
        const alternatives: Action[][] = [path];
        if (mode !== 'basic') {
          for (let n = 1; n < choice.reading.length; n++) { const prefix = readingActions(choice.reading.slice(0, n), keyboard,ruleSetId); if (prefix) alternatives.push(prefix); }
          if (mode === 'abbreviation' && keyboard === 'cheonjiin') {
            const pattern = abbreviation(choice.reading);
            for (let n = 1; n <= pattern.length; n++) {
              const abbreviated: Action[] = [];
              for (const cho of pattern.slice(0, n)) { const keys = consonantActions(cho); if (!keys) break; abbreviated.push(...keys, { kind: 'next', key: 'space' }); }
              alternatives.push(abbreviated);
            }
          }
        }
        let verified: Action[] | null = null;
        for (const alternative of alternatives) {
          const expected = displayText(state, keyboard) + choice.target;
          // Keep raw kana composing when it already generates the target. Conversion
          // may need a boundary to keep earlier unconverted kana out of the candidate.
          for (const boundary of [[], [{kind:'commit',key:'commit'} as Action]]) {
            let simulated = state;
            const path = [...boundary,...alternative];
            for (const a of path) simulated = transition(simulated, keyboard, a, mode);
            const trials: Action[][] = [];
            if (displayText(simulated,keyboard) === expected) trials.push(path);
            if (candidates(simulated,keyboard,mode).includes(choice.target)) trials.push([...path,{kind:'candidate',key:choice.target}]);
            for (const trial of trials) {
              let result = state;
              for (const a of trial) result = transition(result,keyboard,a,mode);
              if (displayText(result,keyboard) === expected && (!verified || trial.length < verified.length)) verified = trial;
            }
          }
        }
        if (verified) { selected = verified; count = choice.target.length; consumedReading=choice.reading; break; }
      }
      if (!selected && SYMBOLS.includes(target[offset])) { selected = [{ kind: 'symbol', key: target[offset] }]; count = 1; }
      if (!selected && target[offset] === ' ') {
        const space: Action = {kind:'space',key:'space'};
        selected = displayText(transition(state,keyboard,space,mode),keyboard) === displayText(state,keyboard) + ' ' ? [space] : [{kind:'commit',key:'commit'},space];
        count = 1;
      }
      if (!selected) return { actions, failure: { line, offset, text: Array.from(target.slice(offset))[0], reason: '독립 사전 또는 실제 자판으로 생성할 경로 없음' } };
      if(!consumedReading)consumedReading=target.slice(offset,offset+count);
      if(readingLines && !readingLines[line].startsWith(consumedReading,readingOffset))return {actions,failure:{line,offset,text:target.slice(offset,offset+count),reason:'명시한 읽기와 생성 경로가 다름'}};
      for (const template of selected) { const a = Object.freeze({ ...template, line }); state = transition(state, keyboard, a, mode); actions.push(a); }
      offset += count;
      readingOffset+=consumedReading.length;
    }
    if(readingLines && readingOffset!==readingLines[line].length)return {actions,failure:{line,offset:target.length,text:readingLines[line].slice(readingOffset),reason:'명시한 읽기에 사용되지 않은 입력이 남음'}};
    const end: Action = Object.freeze({ kind: 'lineEnd', key: line < lines.length - 1 ? '\n' : '', line });
    state = transition(state, keyboard, end, mode); actions.push(end);
  }
  return { actions, failure: null };
}
function planPhonetic(target:string,mode:Mode,reading?:string):Plan {
  const actions:Action[]=[];
  const fail=(reason:string,line=0,text=''):Plan=>({actions,failure:{line,offset:0,text,reason}});
  if(!target&&!reading)return {actions,failure:null};
  if(mode!=='basic'||reading===undefined)return fail('pilot-4 자동 계획은 B0와 별도 지정 발음 읽기가 필요합니다. 직접 입력은 대본과 무관합니다.');
  if(reading.split('\n').length!==target.split('\n').length)return fail('지정 발음과 목표의 줄 수가 다릅니다.');
  let state=initialInput(PHONETIC_PILOT_ID);
  const add=(a:Action)=>{const action={...a,line:state.line};state=transition(state,'cheonjiin',action,mode);actions.push(action);};
  const lines=reading.split('\n');
  for(const [line,value]of lines.entries()){
    let pending='';
    const flush=()=>{if(!pending)return true;const path=readingActions(pending,'cheonjiin',PHONETIC_PILOT_ID);if(!path)return false;for(const a of path)add(a);pending='';return true;};
    for(const ch of value){
      if(ch===' '||SYMBOLS.includes(ch)){
        if(!flush())return fail('지원하지 않는 발음 읽기',line,pending);
        add(ch===' '?{kind:'space',key:'space'}:{kind:'symbol',key:ch});
      }else pending+=ch;
    }
    if(!flush())return fail('지원하지 않는 발음 읽기',line,pending);
    add({kind:'lineEnd',key:line<lines.length-1?'\n':''});
  }
  // Goal checks success only. It is never an input to orthographyForReading.
  return displayText(state,'cheonjiin')===target?{actions,failure:null}:fail('발음 경로의 실제 표기가 목표와 다릅니다. 자동 정답 보정 없음');
}
export interface Log { sequence: number; line: number; action: Action; physical: PhysicalInput; startMs: number; endMs: number; before: InputState; after: InputState; candidates: string[]; rank: number | null; positionMm: null; distanceMm: null; costs: { tap: number; flick: number; search: number }; }
export interface Track { readingHint?:string;ruleSetId?:RuleSetId; keyboard: Keyboard; state: InputState; plan: Plan; cursor: number; logs: Log[]; modelMs: number; completed: boolean; failure: Plan['failure']; actualCompletionMs: number | null; }
export function createTrack(text: string, keyboard: Keyboard, mode: Mode,ruleSetId?:RuleSetId,readingHint?:string): Track { return { ...(ruleSetId ? {ruleSetId} : {}),...(readingHint!==undefined ? {readingHint} : {}),keyboard, state: initialInput(ruleSetId), plan: planText(text, keyboard, mode,ruleSetId,readingHint), cursor: 0, logs: [], modelMs: 0, completed: false, failure: null, actualCompletionMs: null }; }
export function cost(s: InputState, keyboard: Keyboard, a: Action, mode: Mode, model: Model) {
  const rank = a.kind === 'candidate' ? candidates(s, keyboard, mode).indexOf(a.key) : null;
  return { tap: a.kind === 'lineEnd' || a.kind === 'commit' ? model.commitMs : model.tapMs, flick: a.kind === 'flick' && a.direction !== 'center' ? model.flickExtraMs : 0, search: a.kind === 'candidate' ? model.candidateSearchMs + Math.max(0, rank!) * model.candidateRankMs : 0 };
}
export function execute(t: Track, a: Action, mode: Mode, model: Model): Track {
  if (a.line !== undefined && a.line !== t.state.line) throw new Error('동작과 입력 상태의 줄 번호가 다릅니다.');
  const physical=physicalFromAction(a);
  const resolved=actionFromPhysical(t.state,t.keyboard,physical);
  if (resolved.kind !== a.kind || resolved.key !== a.key || resolved.direction !== a.direction) throw new Error('동작이 실제 키 해석과 다릅니다.');
  const action = Object.freeze({ ...a, line: t.state.line });
  const options = candidates(t.state, t.keyboard, mode);
  const costs = cost(t.state, t.keyboard, a, mode, model);
  const after = transition(t.state, t.keyboard, a, mode);
  const endMs = t.modelMs + costs.tap + costs.flick + costs.search;
  const snapshot = (s: InputState): InputState => Object.freeze({ ...s, c: Object.freeze({ ...s.c }), j: Object.freeze({ ...s.j }) });
  const log: Log = Object.freeze({ sequence: t.logs.length, line: t.state.line, action, physical:Object.freeze({...physical}), startMs: t.modelMs, endMs, before: snapshot(t.state), after: snapshot(after), candidates: Object.freeze([...options]) as unknown as string[], rank: a.kind === 'candidate' ? options.indexOf(a.key) : null, positionMm: null, distanceMm: null, costs: Object.freeze({ ...costs }) });
  return { ...t, state: after, modelMs: endMs, logs: [...t.logs, log] };
}
export function executePhysical(t:Track,input:PhysicalInput,mode:Mode,model:Model):Track {
  return execute(t,actionFromPhysical(t.state,t.keyboard,input),mode,model);
}
/** Advance each track against the same model clock; no per-line barriers. */
export function advance(t: Track, elapsedModelMs: number, elapsedActualMs: number, mode: Mode, model: Model): Track {
  if (t.completed || t.failure) return t;
  let next = t;
  while (next.cursor < next.plan.actions.length) {
    const a = next.plan.actions[next.cursor];
    const c = cost(next.state, next.keyboard, a, mode, model);
    if (next.modelMs + c.tap + c.flick + c.search > elapsedModelMs) break;
    next = { ...execute(next, a, mode, model), cursor: next.cursor + 1 };
  }
  if (next.cursor === next.plan.actions.length) next = { ...next, completed: !next.plan.failure, failure: next.plan.failure, actualCompletionMs: elapsedActualMs };
  return next;
}
export function summarize(t: Track, target: string) {
  const generated = displayText(t.state, t.keyboard);
  const chars = Array.from(generated).length;
  const counts: Record<string, number> = {};
  for (const log of t.logs) counts[log.action.kind] = (counts[log.action.kind] || 0) + 1;
  const source = Array.from(target), actual = Array.from(generated);
  const mismatch = source.findIndex((char, i) => actual[i] !== char);
  return { generated, exactMatch: generated === target, difference: generated === target ? null : { firstCodePoint: mismatch < 0 ? source.length : mismatch, expected: source[mismatch < 0 ? source.length : mismatch] ?? null, actual: actual[mismatch < 0 ? source.length : mismatch] ?? null }, chars, actions: t.logs.length, counts, kspc: chars ? t.logs.length / chars : null, modelMs: t.modelMs, cpm: t.modelMs ? chars * 60000 / t.modelMs : null, distanceMm: null, actualCompletionMs: t.actualCompletionMs, failure: t.failure };
}
