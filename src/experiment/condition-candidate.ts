import candidate from '../language-rules/japanese-b0-candidate-1.json';
import coda from '../language-rules/japanese-b0-coda-candidate-1.json';
export const CANDIDATE_ID='ja-b0-candidate-1' as const;
export const CODA_CANDIDATE_ID='ja-b0-coda-candidate-1' as const;
export type CandidateId=typeof CANDIDATE_ID|typeof CODA_CANDIDATE_ID;
export const knownCandidate=(id:string):id is CandidateId=>id===CANDIDATE_ID||id===CODA_CANDIDATE_ID;
export const conditionSnapshot=(id:CandidateId=CANDIDATE_ID)=>structuredClone(id===CODA_CANDIDATE_ID?coda:candidate);
export function validateConditionSnapshot(value:unknown){
  if(![candidate,coda].some(c=>JSON.stringify(value)===JSON.stringify(c)))throw new Error('동결 검토 후보의 내용/해시가 등록된 pilot 조건과 다릅니다.');
}
