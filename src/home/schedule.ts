import {googleEventLink} from './links';
import {bounds,wallTime} from './timezone';
export interface Entry {id:string;kind:'task'|'calendar';title:string;start:number;end:number|null;color?:string;google?:boolean;htmlLink?:string}
export interface Task {id:string;title:string;raw:Record<string,unknown>}
export function check(condition:unknown):asserts condition{if(!condition)throw new Error('schema');}
export function record(value:unknown):value is Record<string,unknown>{return !!value&&typeof value==='object'&&!Array.isArray(value);}
export function entries(value:unknown):Record<string,unknown>[]{
 check(Array.isArray(value)&&value.every(record));return value;
}
export function tasks(value:unknown):Task[]{
 return entries(value).flatMap(raw=>{
  const {id,title,completed_at,deleted_at}=raw;
  check(typeof id==='string'&&id&&typeof title==='string'&&title&&(completed_at==null||typeof completed_at==='number')&&(deleted_at==null||typeof deleted_at==='number'));
  return completed_at==null&&deleted_at==null?[{id,title,raw}]:[];
 });
}
// Floating times use the selected zone. Reject DST gaps and ambiguous local times.
export function instant(due:unknown,zone='system'):number|null{
 if(!record(due)||!due.time)return null;
 if(due.tz&&typeof due.tz!=='string')return null;
 if(typeof due.date!=='string'||!/^\d{4}-\d\d-\d\d$/u.test(due.date)||typeof due.time!=='string'||!/^([01]\d|2[0-3]):[0-5]\d$/u.test(due.time))return null;
 return wallTime(due.date,due.time,typeof due.tz==='string'&&due.tz||zone);
}
export function blocks(list:Task[],zone='system',today?:string){
 const items:Entry[]=[],seen=new Set<string>();let recurring=false,invalid=false;
 for(const {id,title,raw} of list){
  const extra=entries(raw.time_blocks??[]);
  if(raw.recurrence||raw.series_id){
   if([raw.due,...extra].some(d=>record(d)&&d.time&&(!today||d.date===today)))recurring=true;
   continue;
  }
  function add(value:unknown,duration:unknown){
   if(!record(value)||!value.time)return;
   const start=instant(value,zone);
   if(start===null){if(!today||value.date===today)invalid=true;return;}
   const key=id+'@'+start;
   if(seen.has(key))return;
   seen.add(key);
   const end=typeof duration==='number'&&Number.isInteger(duration)&&duration>=1&&duration<=10080?start+duration*60000:null;
   items.push({kind:'task',id,title,start,end});
  }
  add(raw.due,raw.estimate_minutes);
  for(const block of extra)add(block,block.minutes);
 }
 return {items,partial:recurring||invalid,recurring,invalid};
}
export function events(data:unknown,ids:string[]|null,workspace:string,zone='system',standard=false){
 check(record(data));
 const subscriptions=entries(data.subscriptions).filter(s=>{
  const scope=s.workspaceId??s.workspace_id;
  return s.enabled===true&&typeof s.id==='string'&&(!ids||ids.includes(s.id))&&(!workspace||scope===workspace||(standard&&scope==null));
 });
 const failed=subscriptions.some(s=>['failed','reconnect','stopped'].includes(String(s.syncState))||s.lastSuccessAt===null&&!s.syncedAt);
 const missing=!!ids?.some(id=>!subscriptions.some(s=>s.id===id));
 let partial=false;
 const items:Entry[]=[];
 for(const event of entries(data.events)){
  const sub=subscriptions.find(s=>s.id===event.subscriptionId);
  if(!sub||event.allDay||event.free)continue;
  const {id,summary}=event;
  check(typeof id==='string'&&typeof summary==='string'&&event.free===false&&event.allDay===false);
  const start=instant(event.start,zone),end=instant(event.end,zone);
  if(start===null||end===null||start>=end){partial=true;continue;}
  const google=typeof event.uid==='string'&&event.uid.toLowerCase().endsWith('@google.com');
  const htmlLink=googleEventLink(event.htmlLink);
  items.push({kind:'calendar',id,title:summary,start,end,...google?{google:true}:{},...htmlLink?{htmlLink}:{}});

 }
 return {items,partial,failed,missing,none:ids===null&&!subscriptions.length};
}
export function layout(items:Entry[],now:Date,zone='system'){
 const {lo,hi}=bounds(now,zone);
 const ends:number[]=[];
 const visible=items.filter(e=>e.start<hi&&(e.end===null?e.start>=lo:e.end>lo)).sort((a,b)=>a.start-b.start);
 const placed=visible.map(e=>{
  let row=ends.findIndex(end=>end<=e.start);
  if(row<0)row=ends.length;
  ends[row]=e.end??e.start+1;
  return {...e,row,left:Math.max(lo,e.start),right:Math.min(hi,e.end??e.start)};
 });
 return {lo,hi,placed,rows:ends.length,current:visible.filter(e=>e.start<=+now&&e.end!==null&&e.end>+now),next:visible.find(e=>e.start>+now)};
}
