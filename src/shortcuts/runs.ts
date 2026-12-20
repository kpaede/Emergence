import {feedsFor,taskForRun} from '../agency/chat';
import {isModel} from '../agency/cli/model';
import {t} from '../i18n';
import {assert,errorMessage} from '../util';
import {shortcutLabel,type ShortcutAction,type ShortcutInput} from './model';
import type {ReviewState} from '../review/manager';
import {imageBytes,shortcutOutputs,type ShortcutOutput} from './outputs';

export type ShortcutRunStatus='preparing'|'running'|'partial'|'complete'|'error'|'cancelled';
export interface ShortcutRun {transport?:'shortcut';answerEdit?:string;agency?:import('../agency/state').AgencyRun;id:string;token:string;name:string;sourcePath:string;status:ShortcutRunStatus;startedAt:number;updatedAt:number;outputs:ShortcutOutput[];error?:string;progress?:string;sequence?:number;input?:ShortcutInput;callback?:{event:string;keys:string[];resultLength:number}}
export interface ShortcutCallbacks {success:string;error:string;cancel:string;partial:string;progress:string}
const isIdeas=(r:ShortcutRun)=>taskForRun(r)==='ideas';
const terminal=(run:ShortcutRun)=>['complete','error','cancelled'].includes(run.status);
const appleShortcut=(run:ShortcutRun)=>run.transport==='shortcut'||!!run.agency&&!isModel(run.agency.executor);
function storedOutput(value:unknown):value is ShortcutOutput{
 if(!value||typeof value!=='object')return false;const output=value as Record<string,unknown>;
 if(output.kind==='text')return typeof output.text==='string'&&output.text.length<=8_000_000;
 if(output.kind!=='image'||typeof output.dataUrl!=='string'||typeof output.name!=='string')return false;
 try{imageBytes(output.dataUrl);return true;}catch{return false;}
}
export class ShortcutRuns {
 readonly items:ShortcutRun[]=[];revision=0;
 resultReceived?:(run:ShortcutRun)=>Promise<void>;

 constructor(snapshot:unknown,private persist:()=>Promise<void>,private changed:()=>void){
  if(Array.isArray(snapshot))for(const value of snapshot as unknown[]){
   if(!value||typeof value!=='object')continue;const item=value as Record<string,unknown>;
   if(item&&typeof item==='object'&&typeof item.id==='string'&&typeof item.token==='string'&&typeof item.name==='string'&&typeof item.sourcePath==='string'&&typeof item.startedAt==='number'&&typeof item.updatedAt==='number'&&['preparing','running','partial','complete','error','cancelled'].includes(item.status as string)&&Array.isArray(item.outputs)){
    if(!isIdeas(item as unknown as ShortcutRun))continue;
    const run=structuredClone(item) as unknown as ShortcutRun;run.outputs=run.outputs.filter(storedOutput).slice(0,50);if(typeof run.answerEdit!=='string'||run.answerEdit.length>8_000_000)delete run.answerEdit;
    if(run.agency?.task==='ideas'&&run.status==='error'&&run.callback?.event==='success'&&run.callback.resultLength===0&&!run.outputs.length){run.error=t('agency.emptyIdeasReturn');delete run.agency.review;}
    if(run.status==='preparing'||isModel(run.agency?.executor??'')&&!terminal(run)){run.status='error';run.error=t('shortcuts.interrupted');}if(this.items.length<20)this.items.push(run);
   }
  }
 }
 // Only idea reviews may cross the plugin storage boundary.
 private retained(){return this.items.filter(isIdeas);}
 snapshot():ShortcutRun[]{return structuredClone(this.retained());}
 private trimChats(){
  const groups=feedsFor(this.items);
  if(groups.size<=20)return;
  for(const turns of groups.values()){
   if(!turns.every(terminal))continue;
   const remove=new Set(turns);
   this.items.splice(0,this.items.length,...this.items.filter(r=>!remove.has(r)));
   return;
  }
 }
 private makeRoomForIdea(){
  const ideas=this.retained();
  if(ideas.length<20)return true;
  const oldest=ideas.reverse().find(terminal);
  if(!oldest)return false;
  this.items.splice(this.items.indexOf(oldest),1);
  return true;
 }
 clearFeed(id:string){
  const keep=(r:ShortcutRun)=>isIdeas(r)||(r.agency?.chatId??r.id)!==id;
  assert(!this.items.some(r=>!keep(r)&&!terminal(r)),t('agency.clearBusy'));
  this.items.splice(0,this.items.length,...this.items.filter(keep));
  this.revision++;this.changed();
 }
 private async commit(run?:ShortcutRun):Promise<void>{this.revision++;this.changed();if(!run||isIdeas(run))await this.persist();}
 /** A shortcut stays in flight until its callback; changing tabs or executors cannot release it. */
 pendingShortcut():ShortcutRun|undefined{return this.items.find(run=>!terminal(run)&&appleShortcut(run));}
 async begin(action:ShortcutAction,sourcePath:string,input?:ShortcutInput,transport?:'shortcut',agency?:ShortcutRun['agency']):Promise<ShortcutRun>{
  if(transport)assert(!this.pendingShortcut(),t('shortcuts.waitForResult'));
  assert(this.items.filter(run=>!terminal(run)).length<20,t('shortcuts.tooManyRuns'));
  const before=[...this.items],run:ShortcutRun={id:crypto.randomUUID(),token:crypto.randomUUID(),name:shortcutLabel(action),sourcePath,status:'preparing',startedAt:Date.now(),updatedAt:Date.now(),outputs:[],...(agency?{agency}:{}),...(transport?{transport}:{}),...(input?{input}:{})};
  if(isIdeas(run))assert(this.makeRoomForIdea(),t('shortcuts.tooManyRuns'));
  this.items.unshift(run);
  if(!isIdeas(run))this.trimChats();
  try{await this.commit(run);}catch(error){
   this.items.splice(0,this.items.length,...before);throw error;
  }
  return run;
 }
 /** Adopt reviews from existing commands and preserve decisions before history changes. */
 retainReview(state:ReviewState,name:string):ShortcutRun|undefined {
  let run=this.items.find(item=>item.agency?.review?.analysis.id===state.analysis.id)
   ??this.items.find(item=>item.agency?.executor==='local'&&item.agency.task==='ideas'&&!item.agency.review&&!terminal(item)&&item.sourcePath===state.analysis.source);
  if(!run){
   if(!this.makeRoomForIdea())return;
   run={id:crypto.randomUUID(),token:crypto.randomUUID(),name,sourcePath:state.analysis.source,status:state.analysis.status==='complete'?'complete':state.analysis.status==='cancelled'?'cancelled':'error',startedAt:Date.now(),updatedAt:Date.now(),outputs:[],
    agency:{task:'ideas',executor:'local',prompt:'',context:'note',runOnly:false}};this.items.unshift(run);
  }
  if(run.agency)run.agency.review=state;return run;
 }
 callbacks(run:ShortcutRun,vault:string):ShortcutCallbacks{
  const url=(event:string)=>'obsidian://emergence-shortcut-result?'+new URLSearchParams({vault,id:run.id,token:run.token,event}).toString().replace(/\+/gu,'%20');
  return {success:url('success'),error:url('error'),cancel:url('cancel'),partial:url('partial'),progress:url('progress')};
 }
 async running(run:ShortcutRun):Promise<void>{run.status='running';run.updatedAt=Date.now();await this.commit(run);}
 async fail(run:ShortcutRun,error:unknown,cancelled=false):Promise<void>{run.status=cancelled?'cancelled':'error';if(run.agency)delete run.agency.request;if(isIdeas(run)&&JSON.stringify(this.retained()).length>12_000_000){run.outputs=[];delete run.agency;}run.error=cancelled?undefined:errorMessage(error);run.updatedAt=Date.now();await this.commit(run);}
 async remove(id:string):Promise<void>{const index=this.items.findIndex(run=>run.id===id);if(index>=0){const [run]=this.items.splice(index,1);try{await this.commit(run);}catch(error){this.items.splice(index,0,run!);throw error;}}}
 async clearIdeas():Promise<void>{const before=[...this.items];this.items.splice(0,this.items.length,...this.items.filter(run=>run.agency?.task!=='ideas'||!terminal(run)&&appleShortcut(run)));try{await this.commit();}catch(error){this.items.splice(0,this.items.length,...before);throw error;}}
 /** Persist response/review edits without recursively notifying their current observers. */
 async saveEdits(run?:ShortcutRun):Promise<void>{if(run&&!isIdeas(run)){this.revision++;return;}assert(JSON.stringify(this.retained()).length<=12_000_000,t('shortcuts.resultTooLarge'));this.revision++;await this.persist();}
 async saved(run?:ShortcutRun):Promise<void>{if(!run||isIdeas(run))assert(JSON.stringify(this.retained()).length<=12_000_000,t('shortcuts.resultTooLarge'));await this.commit(run);}
 async complete(run:ShortcutRun):Promise<void>{run.status='complete';run.updatedAt=Date.now();await this.saved(run);}
 async receive(params:Record<string,string>,read:(raw:string)=>Promise<ShortcutOutput[]>=shortcutOutputs):Promise<boolean>{
  const run=this.items.find(item=>item.id===params.id&&item.token===params.token);if(!run||isModel(run.agency?.executor??'')||terminal(run)||!['success','error','cancel','partial','progress'].includes(params.event??''))return false;
  const sequence=params.seq===undefined?undefined:Number(params.seq);if(sequence!==undefined&&(!Number.isSafeInteger(sequence)||sequence<0||sequence<=(run.sequence??-1)))return false;
  try{
   const outputs=params.event==='success'||params.event==='partial'?await read(params.result??''):[];
   if(terminal(run)||!this.items.includes(run)||sequence!==undefined&&sequence<=(run.sequence??-1))return false;
   assert(run.outputs.length+outputs.length<=50,t('shortcuts.resultTooLarge'));
   assert(JSON.stringify(isIdeas(run)?this.retained():run).length+JSON.stringify(outputs).length<=12_000_000,t('shortcuts.resultTooLarge'));
   run.outputs.push(...outputs);run.status=params.event==='success'?'complete':params.event==='error'?'error':params.event==='cancel'?'cancelled':params.event==='partial'?'partial':run.status;
   run.callback={event:params.event!,keys:Object.keys(params).slice(0,30),resultLength:(params.result??'').length};
   if(params.event==='error')run.error=params.errorMessage?.slice(0,20000)||t('shortcuts.shortcutError');
   if(params.event==='progress')run.progress=(params.message??'').slice(0,2000);
   if(sequence!==undefined)run.sequence=sequence;
  }catch(error){run.status='error';run.error=errorMessage(error);}
  if(['error','cancelled'].includes(run.status)&&run.agency)delete run.agency.request;
  if(run.status==='complete'&&this.resultReceived){try{await this.resultReceived(run);}catch(error){run.status='error';run.error=errorMessage(error);}}
  run.updatedAt=Date.now();await this.commit(run);return true;
 }
}
