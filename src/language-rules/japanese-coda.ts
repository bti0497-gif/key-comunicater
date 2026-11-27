import rules from './japanese-pilot-3.json';
import {decomposeHangulChar} from '../utils/hangulToKana';
import {hiraganaToKatakana} from '../utils/japaneseFlick';

export const CODA_PILOT_ID='ja-min-pilot-3' as const;
const baseRows=rules.rows.filter(r=>r.status==='supported'&&decomposeHangulChar(r.standardInput)?.jong==='');
export interface CodaDecode {reading:string;issues:{index:number;token:string;reason:string}[];complete:boolean;}
export function decodeCodaText(text:string,allowConverted=false):CodaDecode {
 let reading='';const issues:CodaDecode['issues']=[];
 for(const [index,token] of [...text].entries()){
  const d=decomposeHangulChar(token);
  if(!d){if(allowConverted&&!/[가-힣ㄱ-ㅎㅏ-ㅣㆍ]/.test(token)){reading+=token;continue;}issues.push({index,token,reason:'unsupported-or-incomplete-input'});continue;}
  if(d.jong&&d.jong!=='ㅇ'&&d.jong!=='ㅅ'){issues.push({index,token,reason:'unsupported-jongseong'});continue;}
  const matches=baseRows.filter(r=>r.standardInput===d.base||r.alternatives.includes(d.base));
  const outputs=[...new Set(matches.map(r=>r.expectedReading))];
  if(outputs.length!==1){issues.push({index,token,reason:outputs.length?'ambiguous-base':'unsupported-base'});continue;}
  reading+=outputs[0]+(d.jong==='ㅇ'?'ん':d.jong==='ㅅ'?'っ':'');
 }
 return {reading,issues,complete:issues.length===0};
}
// Tentative unresolved characters remain visible, never become kana candidates.
export function codaPreview(text:string):string {
 return [...text].map(ch=>{const decoded=decodeCodaText(ch,true);return decoded.complete?decoded.reading:ch;}).join('');
}
export function standardCodaTokens(reading:string):string[]|null {
 const tokens:string[]=[];
 for(let i=0;i<reading.length;){
  const row=baseRows.filter(r=>reading.startsWith(r.reading,i)).sort((a,b)=>b.reading.length-a.reading.length)[0];
  if(!row)return null;
  let token=row.standardInput;i+=row.reading.length;
  const suffix=reading[i];
  if(suffix==='ん'||suffix==='っ'){token=String.fromCharCode(token.charCodeAt(0)+(suffix==='ん'?21:19));i++;}
  tokens.push(token);
 }
 return tokens;
}
export const codaKatakana=(text:string)=>hiraganaToKatakana(codaPreview(text));
