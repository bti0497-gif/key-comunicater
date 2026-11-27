import {validateMessage,type Message} from './contract';

// Session-local positive cache for background *reads* only. Writes/imports/API
// still perform full validation/replay. Never cache mutable Entry objects,
// receipts, relation validity or failures. A changed ID/hash/payload is a miss.
export class ValidatedReadCache {
  private values=new Map<string,{hash:string;payload:string;size:number}>();
  private size=0;
  constructor(private check:(message:Message)=>Promise<unknown>=validateMessage,private limit=8*1024*1024){}
  async validate(message:Message):Promise<void>{
    const old=this.values.get(message?.id);
    if(old&&old.hash===message.hash&&old.payload===message.payload){this.values.delete(message.id);this.values.set(message.id,old);return;}
    await this.check(message);
    if(old){this.values.delete(message.id);this.size-=old.size;}
    const size=2*(message.id.length+message.hash.length+message.payload.length);
    if(size>this.limit)return;
    while(this.size+size>this.limit){const id=this.values.keys().next().value!;this.size-=this.values.get(id)!.size;this.values.delete(id);}
    this.values.set(message.id,{hash:message.hash,payload:message.payload,size});this.size+=size;
  }
}
