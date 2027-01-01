import {check,entries,record,type Task} from './schedule';

export type Choice={id:string;name:string};
export type Workspace=Choice&{standard:boolean};
export type Source=Choice&{folder:string};

function named(id:unknown,name:unknown):Choice{
 check(typeof id==='string'&&id&&typeof name==='string'&&name.trim());
 return {id,name};
}
export function workspaces(data:unknown):Workspace[]{
 check(record(data));
 return entries(data.workspaces).map(w=>({...named(w.id,w.name),standard:w.default===true}));
}
export function selectedWorkspace(choices:Workspace[],id:string){
 return id?choices.find(w=>w.id===id):choices.length===1?choices[0]:undefined;
}
export function lists(data:unknown,spaces:Workspace[]):Choice[]{
 check(record(data));
 return entries(data.views).filter(v=>v.kind==='list'&&v.deleted_at==null).map(v=>{
  const scope=spaces.find(w=>v.workspace_id==null?w.standard:w.id===v.workspace_id);
  const item=named(v.id,v.name);
  return {...item,name:scope?scope.name+' · '+item.name:item.name};
 });
}
export function sources(data:unknown):Source[]{
 check(record(data));
 return entries(data.sources).map(s=>({...named(s.id,s.name||s.title),folder:typeof s.folder==='string'?s.folder:''}));
}
export function calendars(data:unknown,space?:Workspace):Choice[]{
 check(record(data));
 return entries(data.subscriptions).filter(s=>{
  const scope=s.workspaceId??s.workspace_id;
  return s.enabled===true&&(!space||(scope==null?space.standard:scope===space.id));
 }).map(s=>named(s.id,s.name));
}
export function newestOpen(list:Task[],limit:number){
 const created=(item:Task)=>typeof item.raw.created_at==='number'?item.raw.created_at:0;
 return [...list].sort((a,b)=>created(b)-created(a)||a.id.localeCompare(b.id)).slice(0,limit).map(({id,title})=>({id,title}));
}

export type ScopedChoice=Choice&{workspace:string|null};
export function taskLists(data:unknown,kind:'project'|'view'):ScopedChoice[]{
 check(record(data));
 const rows=entries(kind==='project'?data.projects:data.views);
 return rows.filter(r=>r.deleted_at==null&&!r.archived&&(kind==='project'||r.kind==='list')).map(r=>{
  const {id,name}=named(r.id,r.name);
  check(/^[\w-]+$/u.test(id));
  return {id:kind+':'+id,name,workspace:typeof r.workspace_id==='string'?r.workspace_id:null};
 });
}
export function inWorkspace(choices:ScopedChoice[],space:Workspace){
 return choices.filter(row=>row.workspace===null?space.standard:row.workspace===space.id);
}
export function byList(list:Task[],selection:string){
 if(!selection)return list;
 if(selection==='inbox')return list.filter(t=>t.raw.project_id==null);
 check(selection.startsWith('project:')&&selection.length>8);
 return list.filter(t=>t.raw.project_id===selection.slice(8));
}
