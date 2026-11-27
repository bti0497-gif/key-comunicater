import * as C from '../utils/hangulCheonjiin';
import {decodeCodaText} from '../language-rules/japanese-coda';
import {orthographyForReading,ORTHOGRAPHY,type OrthographyDecision} from '../language-rules/japanese-orthography';
import type {InputState,Action} from './engine';

export interface OrthographySegment {
  rawHangul:string; reading:string; written:string;
  decision:OrthographyDecision['status']|'manual-candidate';reason:string;
  boundary:Action['kind'];separator:string;lineBefore:number;outputBefore:string;
  compositionBefore:C.CheonjiinState;
}
export interface OrthographyState {version:typeof ORTHOGRAPHY.id;segments:OrthographySegment[];}
export function pendingOrthography(s:InputState):OrthographyDecision|null {
  const raw=C.getFullText(s.c),decoded=decodeCodaText(raw);
  return raw&&decoded.complete?orthographyForReading(decoded.reading):null;
}
export function revisableAmbiguity(s:InputState):OrthographySegment|undefined {
  const last=s.orthography?.segments.at(-1);
  return !C.getFullText(s.c)&&last?.decision==='ambiguous'&&!last.separator?last:undefined;
}
// Handles only explicit segment boundaries / finalized-output editing. Ordinary
// consonants, vowels, and syllable-next retain the existing physical automaton.
export function orthographyBoundary(s:InputState,a:Action,options:string[]):InputState|null {
  const ortho=s.orthography!;
  if(a.kind==='backspace'&&!C.getFullText(s.c)){
    const last=ortho.segments.at(-1);if(!last)return s;
    if(last.separator){
      const segments=ortho.segments.slice(0,-1);
      if(last.written)segments.push({...last,separator:''});
      return {...s,output:s.output.slice(0,-last.separator.length),line:last.lineBefore,orthography:{...ortho,segments}};
    }
    return {...s,output:last.outputBefore,line:last.lineBefore,c:C.handleBackspace(last.compositionBefore),orthography:{...ortho,segments:ortho.segments.slice(0,-1)}};
  }
  if(!['commit','lineEnd','space','symbol','candidate'].includes(a.kind))return null;
  if(a.kind==='candidate'&&!options.includes(a.key))throw new Error(`제공되지 않은 후보: ${a.key}`);
  let source=s;
  const revise=a.kind==='candidate'?revisableAmbiguity(s):undefined;
  if(revise)source={...s,c:revise.compositionBefore,output:revise.outputBefore,orthography:{...ortho,segments:ortho.segments.slice(0,-1)}};
  const raw=C.getFullText(source.c),decoded=decodeCodaText(raw);
  if(!decoded.complete)throw new Error('pilot-4: 미완성/미지원 발음 조합입니다. 삭제·수정한 뒤 확정하세요.');
  const decision=orthographyForReading(decoded.reading);
  const written=a.kind==='candidate'?a.key:decision.written;
  const separator=a.kind==='lineEnd'?a.key:a.kind==='space'?' ':a.kind==='symbol'?a.key:'';
  const segments=[...source.orthography!.segments];
  if(raw||separator)segments.push({rawHangul:raw,reading:decoded.reading,written,decision:a.kind==='candidate'?'manual-candidate':decision.status,reason:a.kind==='candidate'?'explicit-user-choice':decision.reason,boundary:revise?.boundary??a.kind,separator,lineBefore:revise?.lineBefore??s.line,outputBefore:source.output,compositionBefore:{...source.c}});
  return {...s,c:C.createInitialCheonjiinState(),output:source.output+written+separator,line:s.line+(a.kind==='lineEnd'?1:0),orthography:{...ortho,segments}};
}
