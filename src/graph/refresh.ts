import {GraphTiming} from './diagnostics';

export interface RefreshBatch {
 paths:Set<string>;
 triggers:Set<string>;
 inline:Map<string,string>;
 requests:number;
 full:boolean;
 breadcrumbs:boolean;
}
function empty():RefreshBatch{return {paths:new Set(),triggers:new Set(),inline:new Map(),requests:0,full:false,breadcrumbs:false};}
type Update=(batch:RefreshBatch,current:()=>boolean,timing:GraphTiming)=>void|boolean|Promise<void|boolean>;
interface RefreshActions {
 enabled():boolean;
 visible():boolean;
 interacting():boolean;
 indexing?():boolean;
 rebuild:Update;
 refresh:Update;
 changed():void;
 error(reason:unknown):void;
}

/** All publications, including writes, explicit commands and adapter events, share one queue. */
export class GraphRefresh {
 diagnostics=false;
 last?:GraphTiming;
 active?:GraphTiming;
 private pending=empty();
 private resolving=false;
 /** Keep automatic work queued across an import until Obsidian finishes resolving.
  * Explicit reads and writes can still flush the current partial index. */
 metadataStarted():void{this.resolving=true;this.cancel();}
 metadataResolved():void{this.resolving=false;this.schedule();}
 private revision=0;
 private timer?:number;
 private running?:Promise<void>;
 private disposed=false;
 constructor(private actions:RefreshActions){}
 invalidate(breadcrumbs=false,trigger='rebuild',path?:string,inline?:string):void{
  if(this.disposed)return;
  const batch=this.pending;
  batch.requests++;batch.triggers.add(trigger);batch.breadcrumbs||=breadcrumbs;
  if(path!==undefined){
   batch.paths.add(path);
   if(inline!==undefined)batch.inline.set(path,inline);
  }else if(trigger!=='zotlit')batch.full=true;
  this.revision++;
  if(!this.running&&this.timer===undefined)this.schedule();
 }
 show():void{if(this.actions.visible())this.schedule(0);}
 private cancel():void{if(this.timer!==undefined)window.clearTimeout(this.timer);this.timer=undefined;}
 private schedule(delay=250):void{
  if(typeof window==='undefined'||typeof window.setTimeout!=='function'||this.resolving||this.disposed||this.running||!this.pending.requests||!this.actions.enabled())return;
  this.cancel();
  this.timer=window.setTimeout(()=>{
   this.timer=undefined;
   if(!this.actions.visible())return;
   if(this.actions.indexing?.()){this.schedule(500);return;}
   if(this.actions.interacting()){this.schedule();return;}
   void this.flush(false,true).catch(reason=>this.actions.error(reason));
  },delay);
 }
 flush(force=false,automatic=false):Promise<void>{
  if(force&&!this.active?.counts.breadcrumbs)this.invalidate(true,'command');
  if(this.running)return this.running;
  if(this.disposed||!this.pending.requests||!this.actions.enabled())return Promise.resolve();
  this.cancel();
  // Assign the flight before entering third-party code, which can emit synchronously.
  this.running=Promise.resolve().then(()=>this.drain(automatic));
  return this.running;
 }
 private restore(batch:RefreshBatch):void{
  const next=this.pending;
  for(const path of batch.paths)next.paths.add(path);
  for(const trigger of batch.triggers)next.triggers.add(trigger);
  for(const [path,value]of batch.inline)if(!next.inline.has(path))next.inline.set(path,value);
  next.requests+=batch.requests;next.full||=batch.full;next.breadcrumbs||=batch.breadcrumbs;
 }
 private async drain(automatic:boolean):Promise<void>{
  let retry=false;
  try{
   while(!this.disposed&&this.pending.requests&&this.actions.enabled()){
    const batch=this.pending,revision=this.revision;
    this.pending=empty();
    const current=()=>!this.disposed&&this.revision===revision&&this.actions.enabled();
    const timing=this.active=new GraphTiming(this.diagnostics,[...batch.triggers],batch.requests);
    try{
     const changed=await (batch.breadcrumbs?this.actions.refresh:this.actions.rebuild)(batch,current,timing);
     if(!current()&&changed===false){
      timing.counts.discarded++;this.restore(batch);
      if(this.resolving||automatic){retry=true;return;}
     }else if(!this.disposed&&changed!==false){
      timing.phase('ui');this.actions.changed();
     }
    }catch(error){this.restore(batch);throw error;}
    finally{timing.finish();this.last=timing;this.active=undefined;}
   }
  }finally{this.running=undefined;if(retry)this.schedule();}
 }
 dispose():void{this.disposed=true;this.cancel();this.pending=empty();}
}
