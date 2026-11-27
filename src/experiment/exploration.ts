import corpus from '../language-rules/japanese-corpus.json';
import {PILOT_ID,ruleSnapshot} from '../language-rules/japanese';
import * as S from './storage';
import {conditionSnapshot} from './condition-candidate';
export {corpus};
export const explorationScripts:S.Script[]=corpus.scripts.map(item=>({
  ...S.makeScript(`[M1 개발] ${item.title}`,item.text,item.genre,corpus.source),id:`${item.id}@${PILOT_ID}@${corpus.version}`,
  ...(item.reading===null ? {} : {reading:item.reading}),ruleSetId:PILOT_ID,studyPhase:'development',usageRights:corpus.usageRights,
}));
export function studyContext(script:S.Script,executionKind:S.StudyContext['executionKind'],browserActiveMs:number|null=null):S.StudyContext|undefined {
  if(!script.ruleSetId)return undefined;
  return {readingPolicy:script.ruleSetId==='ja-min-pilot-4'?'phonetic-reading-v1':'declared-reading-v1',schema:1,executionKind,studyPhase:'development',recordPurpose:'validation',ruleSet:ruleSnapshot(script.ruleSetId),corpusId:script.developmentCorpus?.id??corpus.id,corpusVersion:script.developmentCorpus?.version??corpus.version,targetReading:script.reading ?? null,source:script.source,usageRights:script.usageRights ?? 'unknown',humanTimeMs:null,browserActiveMs,...(script.conditionCandidateId?{conditionCandidate:conditionSnapshot(script.conditionCandidateId)}:{})};
}
