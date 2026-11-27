import corpus from '../language-rules/japanese-m22-corpus.json';
import * as S from './storage';
import {PILOT_ID} from '../language-rules/japanese';
import {CANDIDATE_ID} from './condition-candidate';
export {corpus as m22Corpus};
export const m22Scripts:S.Script[]=corpus.scripts.map(item=>({
  ...S.makeScript(`[M2-2 개발] ${item.title}`,item.text,item.genre,corpus.source),id:`${item.id}@${PILOT_ID}@${corpus.version}`,
  ...(item.reading===null?{}:{reading:item.reading}),ruleSetId:PILOT_ID,studyPhase:'development',usageRights:corpus.usageRights,
  developmentCorpus:{id:corpus.id,version:corpus.version},conditionCandidateId:CANDIDATE_ID,
}));
