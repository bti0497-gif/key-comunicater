import corpus from '../language-rules/japanese-coda-corpus.json';
import old1 from '../language-rules/japanese-corpus.json';
import old2 from '../language-rules/japanese-m22-corpus.json';
import * as S from './storage';
import {CODA_PILOT_ID} from '../language-rules/japanese-coda';
import {CODA_CANDIDATE_ID} from './condition-candidate';
export {corpus as codaCorpus};
const script=(item:{id:string;title:string;text:string;reading:string|null;genre?:string},source:string,rights:string):S.Script=>({...S.makeScript(`[받침 pilot-3] ${item.title}`,item.text,item.genre??'daily',source),id:`${item.id}@${CODA_PILOT_ID}@${corpus.version}`,...(item.reading===null?{}:{reading:item.reading}),ruleSetId:CODA_PILOT_ID,studyPhase:'development',usageRights:rights,developmentCorpus:{id:corpus.id,version:corpus.version},conditionCandidateId:CODA_CANDIDATE_ID});
export const codaScripts=corpus.scripts.map(item=>script(item,corpus.source,corpus.usageRights));
// New IDs/conditions for re-exploration; original corpus/presets/expected results stay intact.
export const codaRegressionScripts=[old1,old2].flatMap(old=>old.scripts.map(item=>script({...item,id:'coda-rerun-'+item.id,title:'재탐색 · '+item.title},old.source,old.usageRights)));
