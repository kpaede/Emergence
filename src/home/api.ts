import type {App} from 'obsidian';
import {ConnectionError,requestJson} from './transport';
export {HttpError,failure} from './transport';
import type {HomeSettings} from './model';
import {origin} from './links';
import {byList,newestOpen,selectedWorkspace,workspaces,type Workspace} from './catalog';
import {day} from './timezone';
import {check,entries,record,tasks,blocks,events} from './schedule';

export function client(app:App,h:HomeSettings,kind:'todo'|'read',signal:AbortSignal){
 return authorized(app,h,kind,signal,'get');
}
function authorized(app:App,h:HomeSettings,kind:'todo'|'read',signal:AbortSignal,operation:'get'|'prefetch'|'markRead'){
 const config=h[kind];
 return async(path:string,params:Record<string,string>={}):Promise<unknown>=>{
  if(!config.enabled)throw new ConnectionError('home.enableFirst');
  let base:string;
  try{base=origin(config.baseUrl);}catch{throw new ConnectionError('home.addressError');}
  const url=new URL('/api/v1/'+path,base);
  check(url.origin===base&&url.pathname.startsWith('/api/v1/'));
  for(const [key,value] of Object.entries(params))if(value)url.searchParams.set(key,value);
  const token=config.secretId&&app.secretStorage?.getSecret(config.secretId)?.trim();
  if(!token)throw new ConnectionError('home.noKey');
  if(kind==='todo'?!/^otw?_/u.test(token):!token.startsWith('otr_'))throw new ConnectionError(kind==='todo'?'home.todoKeyError':'home.readKeyError');
  return requestJson(url.href,token,signal,operation);
 };
}
export function readerRequest(app:App,h:HomeSettings,id:string,signal:AbortSignal,operation:'prefetch'|'markRead'){
 check((h.read.mode==='reader'||h.read.mode==='preview')&&/^[1-9]\d*$/u.test(id)&&Number.isSafeInteger(Number(id)));
 return authorized(app,h,'read',signal,operation)('items/'+id);
}
export function articles(data:unknown){
 check(record(data)&&data.order==='newest'&&typeof data.upTo==='number');
 return entries(data.items).map(({id,title,source,sourceId,read})=>{
  check(typeof id==='number'&&Number.isSafeInteger(id)&&typeof title==='string'&&typeof source==='string'&&read===false);
  return {id:String(id),title,source,...typeof sourceId==='string'&&sourceId?{sourceId}:{}};
 });
}
export async function savedView(get:ReturnType<typeof client>,id:string,limit:number){
 check(/^[\w-]+$/u.test(id));
 const response=await get('views/'+encodeURIComponent(id)+'/tasks');
 check(record(response)&&Array.isArray(response.warnings));
 return {items:tasks(response.tasks).slice(0,limit),warning:!!response.warnings.length};
}
export async function workspaceForHome(get:ReturnType<typeof client>,id:string){
 const choices=workspaces(await get('workspaces'));
 const selected=selectedWorkspace(choices,id);
 if(!selected)throw new ConnectionError(id?'home.unavailable':'home.needWorkspace');
 return selected;
}
export async function scheduleTasks(get:ReturnType<typeof client>,workspace_id:string,zone:string,limit:number,selection='',today?:string){
 check(workspace_id);
 const response=await get('tasks',{workspace_id});
 check(record(response));
 const open=tasks(response.tasks);
 return {...blocks(open,zone,today),preview:newestOpen(byList(open,selection),limit)};
}
export async function calendarEvents(get:ReturnType<typeof client>,h:HomeSettings,now:Date,workspace:Workspace){
 const zone=h.schedule.timezone;
 return events(await get('calendar-feeds/events',{from:day(now,zone,-1),to:day(now,zone,1)}),h.schedule.visibleCalendarIds,workspace.id,zone,workspace.standard);
}
