import rule from './japanese-pilot-4.json';

export const PHONETIC_PILOT_ID='ja-min-pilot-4' as const;
export const ORTHOGRAPHY=rule.orthography;
export interface OrthographyDecision {
  reading:string;
  written:string;
  status:'automatic-topic'|'ambiguous'|'unchanged';
  reason:'subject-topic-boundary'|'subject-topic-copula'|'unregistered-predicate'|'outside-supported-context';
  alternatives:string[];
}
// Deliberately has no target, script, dictionary candidate, or engine state input.
// The small grammar consumes the entire finalized segment, never a matching prefix.
export function orthographyForReading(reading:string):OrthographyDecision {
  const subject=[...ORTHOGRAPHY.subjects].sort((a,b)=>b.length-a.length).find(s=>reading.startsWith(s+'わ'));
  const unchanged:OrthographyDecision={reading,written:reading,status:'unchanged',reason:'outside-supported-context',alternatives:[reading]};
  if(!subject)return unchanged;
  const tail=reading.slice(subject.length+1),alternative=subject+'は'+tail;
  const supported=tail===''||ORTHOGRAPHY.predicateNouns.some(noun=>ORTHOGRAPHY.copulas.some(copula=>tail===noun+copula));
  return supported?{reading,written:alternative,status:'automatic-topic',reason:tail?'subject-topic-copula':'subject-topic-boundary',alternatives:[reading,alternative]}:
    {reading,written:reading,status:'ambiguous',reason:'unregistered-predicate',alternatives:[reading,alternative]};
}
