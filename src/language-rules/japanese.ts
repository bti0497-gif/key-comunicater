import draft from './japanese-draft-1.json';
import pilot from './japanese-pilot-1.json';
import pilot2 from './japanese-pilot-2.json';
import hashes from './rule-hashes.json';
import pilot3 from './japanese-pilot-3.json';
import pilot4 from './japanese-pilot-4.json';
import {PHONETIC_PILOT_ID} from './japanese-orthography';
import {CODA_PILOT_ID,decodeCodaText,standardCodaTokens} from './japanese-coda';

export const RULESETS = {'ja-min-draft-1':draft,'ja-min-pilot-1':pilot,'ja-min-pilot-2':pilot2,'ja-min-pilot-3':pilot3,'ja-min-pilot-4':pilot4} as const;
const freeze=(value:unknown)=>{if(value && typeof value==='object'){Object.values(value).forEach(freeze);Object.freeze(value);}};
freeze(RULESETS);
export type RuleSetId=keyof typeof RULESETS;
export const PILOT_ID:RuleSetId='ja-min-pilot-2';
export const knownRuleSet=(id:string):id is RuleSetId=>Object.hasOwn(RULESETS,id);
export function ruleRows(id:RuleSetId) { return RULESETS[id].rows; }
export function decodeTokens(tokens:string[],id:RuleSetId) {
  if(id===CODA_PILOT_ID||id===PHONETIC_PILOT_ID){const decoded=tokens.map(token=>decodeCodaText(token));return {reading:decoded.map(d=>d.reading).join(''),issues:decoded.flatMap((d,index)=>d.issues.map(issue=>({...issue,index}))),complete:decoded.every(d=>d.complete)};}
  let reading='';const issues:{index:number;token:string;reason:string}[]=[];
  tokens.forEach((token,index)=>{
    const matches=ruleRows(id).filter(r=>r.status==='supported' && (r.standardInput===token || r.alternatives.includes(token)));
    const outputs=[...new Set(matches.map(r=>r.expectedReading))];
    if(outputs.length!==1)issues.push({index,token,reason:outputs.length?'ambiguous-input':'unsupported-or-incomplete-input'});
    else reading+=outputs[0];
  });
  return {reading,issues,complete:issues.length===0};
}
export const standardInput=(reading:string,id:RuleSetId)=>id===CODA_PILOT_ID||id===PHONETIC_PILOT_ID?(()=>{const tokens=standardCodaTokens(reading);return tokens?.length===1?tokens[0]:null;})():ruleRows(id).find(r=>r.reading===reading && r.status==='supported')?.standardInput ?? null;
export function ruleSnapshot(id:RuleSetId) {return {id:RULESETS[id].id,version:id,lifecycle:RULESETS[id].lifecycle,sha256:hashes[id],content:structuredClone(RULESETS[id])};}
export function validateRuleSnapshot(snapshot:ReturnType<typeof ruleSnapshot>) {
  if(!snapshot || !knownRuleSet(snapshot.version) || JSON.stringify(snapshot)!==JSON.stringify(ruleSnapshot(snapshot.version))) throw new Error('대응표 내용/해시/버전이 등록된 규칙 스냅샷과 다릅니다.');
}

// Symbolic feasibility only: not an OS IME implementation or PC timing model.
const leading=Array.from('ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ');
const vowels=Array.from('ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ');
const tails=['',...Array.from('ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ')];
const keys:Record<string,string>={'ㄱ':'r','ㄲ':'R','ㄴ':'s','ㄷ':'e','ㄸ':'E','ㄹ':'f','ㅁ':'a','ㅂ':'q','ㅃ':'Q','ㅅ':'t','ㅆ':'T','ㅇ':'d','ㅈ':'w','ㅉ':'W','ㅊ':'c','ㅋ':'z','ㅌ':'x','ㅍ':'v','ㅎ':'g','ㅏ':'k','ㅐ':'o','ㅑ':'i','ㅒ':'O','ㅓ':'j','ㅔ':'p','ㅕ':'u','ㅖ':'P','ㅗ':'h','ㅘ':'hk','ㅙ':'ho','ㅚ':'hl','ㅛ':'y','ㅜ':'n','ㅝ':'nj','ㅞ':'np','ㅟ':'nl','ㅠ':'b','ㅡ':'m','ㅢ':'ml','ㅣ':'l','ㄳ':'rt','ㄵ':'sw','ㄶ':'sg','ㄺ':'fr','ㄻ':'fa','ㄼ':'fq','ㄽ':'ft','ㄾ':'fx','ㄿ':'fv','ㅀ':'fg','ㅄ':'qt'};
export function dubeolsikFeasibility(input:string) {
  const code=input.codePointAt(0)!-0xac00;
  if(input.length===1 && code>=0 && code<11172) {
    const l=Math.floor(code/588),v=Math.floor(code%588/28),t=code%28;
    const raw=keys[leading[l]]+keys[vowels[v]]+(keys[tails[t]]||'');
    const reconstructed=String.fromCodePoint(0x1100+l,0x1161+v,...(t?[0x11a7+t]:[])).normalize('NFC');
    return {supported:true,keys:raw,reconstructed,shiftKeys:[...raw].filter(c=>c!==c.toLowerCase()).length,evidence:'symbolic key map + Unicode NFC; actual OS IME not tested'};
  }
  if(input.length===1 && keys[input])return {supported:true,keys:keys[input],reconstructed:input,shiftKeys:keys[input]!==keys[input].toLowerCase()?1:0,evidence:'symbolic standalone jamo; explicit boundary required'};
  return {supported:false,keys:null,reconstructed:null,shiftKeys:null,evidence:'requires symbol/IME policy; deferred to M4'};
}
