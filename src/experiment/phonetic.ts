import * as S from './storage';
import {PHONETIC_PILOT_ID} from '../language-rules/japanese-orthography';
export const phoneticScript=(title:string,text:string,reading?:string):S.Script=>({...S.makeScript(title,text,'daily','ユーザー要求例 / project-authored development probes'),id:crypto.randomUUID(),...(reading===undefined?{}:{reading}),ruleSetId:PHONETIC_PILOT_ID,studyPhase:'development',usageRights:'project-authored development/validation; no independent evaluation',developmentCorpus:{id:'ja-phonetic-development-1',version:'1'}});
export const phoneticScripts=[
  {...phoneticScript('[発音 pilot-4] 自由入力 · 목표 없이 직접 입력',''),id:'phonetic-free@pilot-4'},
  {...phoneticScript('[발음 pilot-4] 와타시와','わたしは','わたしわ'),id:'phonetic-topic@pilot-4'},
  {...phoneticScript('[발음 pilot-4] 와타시와가쿠세이데스','わたしはがくせいです','わたしわがくせいです'),id:'phonetic-copula@pilot-4'},
];
