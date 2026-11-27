import type {FlickDirection} from '../utils/japaneseFlick';

// CSS pixels, independent of devicePixelRatio. This is an app adapter policy,
// not a Japanese spelling rule or a measurement of finger movement.
export const FLICK_POINTER_POLICY={id:'japanese-pointer-2',thresholdCssPx:18,cancelDistanceCssPx:96,primaryOnly:true,direction:'release-coordinate',capture:'originating-button',outsideKey:'allow within 96 CSS px',cancel:'pointercancel/lostcapture/blur or travel beyond 96 CSS px; no action'} as const;
export function flickDirection(dx:number,dy:number):FlickDirection {
  if(Math.hypot(dx,dy)<FLICK_POINTER_POLICY.thresholdCssPx)return 'center';
  if(Math.abs(dx)>=Math.abs(dy))return dx>=0?'right':'left';
  return dy>=0?'down':'up';
}
interface Gesture {pointerId:number;keyId:string;x:number;y:number;cancelled:boolean;}
// Immediate event state. React state is used only to draw the flower popup.
export class FlickPointer {
  private active:Gesture|null=null;
  start(pointerId:number,keyId:string,x:number,y:number,button:number,isPrimary:boolean){
    if(this.active||button!==0||!isPrimary)return false;
    this.active={pointerId,keyId,x,y,cancelled:false};return true;
  }
  move(pointerId:number,x:number,y:number){
    const a=this.active;if(!a||a.pointerId!==pointerId)return null;
    if(Math.hypot(x-a.x,y-a.y)>FLICK_POINTER_POLICY.cancelDistanceCssPx)a.cancelled=true;
    return a.cancelled?null:flickDirection(x-a.x,y-a.y);
  }
  finish(pointerId:number,x:number,y:number){
    const a=this.active;if(!a||a.pointerId!==pointerId)return null;
    const direction=this.move(pointerId,x,y);this.active=null;
    return direction===null?null:{keyId:a.keyId,direction};
  }
  cancel(pointerId?:number){if(pointerId===undefined||this.active?.pointerId===pointerId)this.active=null;}
}
