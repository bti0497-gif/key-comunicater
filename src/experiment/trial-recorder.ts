import * as S from './storage';
import { manualJournal, type JournalDraft, type JournalEvent, type ManualJournal } from './manual-journal';

export type Actor = JournalEvent['actor'];
export interface RecordingState {
  ready: boolean; pending: number; error: string | null; checkpointError: string | null;
  lastSavedAt: string | null; checkpointPending: boolean; drafts: JournalDraft[];
}
export const initialRecordingState = (): RecordingState => ({ready:false,pending:0,error:null,checkpointError:null,lastSavedAt:null,checkpointPending:false,drafts:[]});
type EventFields = Pick<JournalEvent,'kind'|'keyboard'|'action'|'outcome'|'error'|'details'>;
interface Latest {run:S.Run;draft:JournalDraft;}
function decodeDraft(d:JournalDraft):S.Run {
  const run=S.decodeRun(d.run as S.StoredRun);
  if(run.id!==d.id||(run.studyContext&&run.studyContext.executionKind!==d.actor))throw new Error('입력 일지의 실행 ID/입력 구분이 원시 실행과 다릅니다.');
  return run;
}

/** Versioned handler-time audit. Neither wall-clock spans nor model time are human task-completion measurements. */
export class TrialRecorder {
  state = initialRecordingState();
  readonly pageSessionId = crypto.randomUUID();
  private latest: Latest | null = null;
  private sequences = new Map<string,number>();
  private loading: Promise<void> | null = null;
  private timer: ReturnType<typeof setTimeout> | undefined;
  private checkpointTail: Promise<boolean> = Promise.resolve(true);
  private savedKey = '';
  constructor(private options:{save:(run:S.Run)=>Promise<boolean>;change:(state:RecordingState)=>void},private journal:ManualJournal=manualJournal) {}
  private publish(change:Partial<RecordingState>={}) { this.state={...this.state,...change};this.options.change(this.state); }
  async start() {
    if(this.loading)return this.loading;
    this.loading=(async()=>{
      try { const drafts=await this.journal.listDrafts(); for(const d of drafts){decodeDraft(d);this.sequences.set(d.id,d.lastSequence);}this.publish({ready:true,drafts}); }
      catch(error){this.publish({error:`입력 일지 읽기 실패: ${String(error)}`,ready:false});throw error;}
    })();
    return this.loading;
  }
  get hasCurrent(){return this.latest!==null;}
  get currentId(){return this.latest?.run.id??null;}
  get dirty(){return this.state.pending>0||!!this.state.error||this.state.checkpointPending||!!this.state.checkpointError;}
  record(run:S.Run,actor:Actor,fields:EventFields,state:JournalDraft['state']='active') {
    if(!this.state.ready)throw new Error('입력 일지 저장소가 준비되지 않았습니다.');
    if(this.latest&&this.latest.run.id!==run.id)throw new Error('이전 실행 보존 확인 전에는 새 실행을 기록할 수 없습니다.');
    const sequence=(this.sequences.get(run.id)??-1)+1,at=new Date().toISOString();
    const event:JournalEvent={id:crypto.randomUUID(),runId:run.id,pageSessionId:this.pageSessionId,sequence,at,monotonicMs:performance.now(),actor,...fields};
    const draft:JournalDraft={id:run.id,run:JSON.parse(JSON.stringify(S.encodeRun(run))),actor,updatedAt:at,lastEventId:event.id,lastSequence:sequence,state,...(state==='closed'?{closedReason:fields.kind}:{})};
    this.sequences.set(run.id,sequence);this.latest={run:structuredClone(run),draft};
    this.publish({pending:this.state.pending+1,checkpointPending:true});
    // The journal owns a synchronous clone and retains a failed operation for explicit retry.
    void this.journal.append(event,draft).then(()=>{
      const drafts=[draft,...this.state.drafts.filter(d=>d.id!==draft.id)];
      this.publish({pending:this.state.pending-1,lastSavedAt:at,drafts});
    },error=>this.publish({pending:this.state.pending-1,error:`자동 저장 실패: ${String(error)}`}));
    clearTimeout(this.timer);this.timer=setTimeout(()=>void this.checkpoint(),650);
  }
  boundary(kind:string,details?:unknown) {if(this.latest)this.record(this.latest.run,this.latest.draft.actor,{kind,details});}
  async checkpoint():Promise<boolean> {
    clearTimeout(this.timer);
    const target=this.latest;
    if(!target)return true;
    const key=`${target.run.id}:${target.draft.lastSequence}`;
    const task=this.checkpointTail.then(async()=>{
      try {
        await this.journal.flush();
        if(this.savedKey!==key){if(!await this.options.save(target.run))throw new Error('실행 기록 저장 실패. 입력 일지는 별도 보존됩니다.');this.savedKey=key;}
        this.publish({checkpointError:null,checkpointPending:this.latest!==target});return true;
      }catch(error){this.publish({checkpointError:String(error)});return false;}
    });
    this.checkpointTail=task;return task;
  }
  async finish(reason:string):Promise<boolean> {
    if(!this.latest)return !this.state.error;
    if(!await this.checkpoint())return false;
    if(this.latest.draft.state!=='closed')this.record(this.latest.run,this.latest.draft.actor,{kind:reason},'closed');
    clearTimeout(this.timer);
    try{await this.journal.flush();}
    catch(error){this.publish({error:`종료 보존 실패: ${String(error)}`});return false;}
    this.latest=null;this.publish({checkpointPending:false});return true;
  }
  async retry():Promise<boolean> {
    try {await this.journal.retry();const drafts=await this.journal.listDrafts();this.publish({error:null,drafts,lastSavedAt:new Date().toISOString()});return await this.checkpoint();}
    catch(error){this.publish({error:`자동 저장 재시도 실패: ${String(error)}`});return false;}
  }
  resume(draft:JournalDraft):S.Run {
    if(this.latest)throw new Error('현재 실행을 먼저 보존하세요.');
    const run=decodeDraft(draft);
    if(draft.state!=='active')throw new Error('종료된 실행은 읽기 전용 기록으로 확인하세요.');
    this.sequences.set(run.id,draft.lastSequence);
    this.record(run,draft.actor,{kind:'resume',details:{previousPageTimingIsSeparate:true}});
    return run;
  }
  async exportPack(){return this.journal.exportPack();}
  async exportRecoveryPack(){return this.journal.exportRecoveryPack();}
  async importPack(pack:unknown){
    const recovery=pack as {format?:string;persisted?:{format:string;drafts:JournalDraft[];events:JournalEvent[]};pending?:{event:JournalEvent;draft:JournalDraft}[]};
    if(recovery?.format==='key-communicator-manual-journal-recovery-1'){
      if(!recovery.persisted||!Array.isArray(recovery.pending))throw new Error('복구 일지 형식 오류');
      const merged=structuredClone(recovery.persisted);
      for(const {event,draft} of recovery.pending){
        const old=merged.events.find(e=>e.id===event.id);
        if(old&&JSON.stringify(old)!==JSON.stringify(event))throw new Error('복구 일지에 충돌하는 입력이 있습니다. 원본을 보존하세요.');
        if(!old)merged.events.push(event);
        const previous=merged.drafts.find(d=>d.id===draft.id);
        if(previous&&previous.lastSequence===draft.lastSequence&&JSON.stringify(previous)!==JSON.stringify(draft))throw new Error('복구 일지에 충돌하는 조합 상태가 있습니다.');
        if(!previous||previous.lastSequence<draft.lastSequence)merged.drafts=[...merged.drafts.filter(d=>d.id!==draft.id),draft];
      }
      pack=merged;
    }
    const data=pack as {drafts?:JournalDraft[]};
    if(!Array.isArray(data?.drafts))throw new Error('입력 일지 묶음 형식이 아닙니다.');
    data.drafts.forEach(decodeDraft);
    await this.journal.importPack(pack);
    const drafts=await this.journal.listDrafts();drafts.forEach(d=>this.sequences.set(d.id,d.lastSequence));this.publish({drafts});
  }
}
