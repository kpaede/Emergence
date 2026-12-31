import {describe,expect,it,vi,afterEach} from 'vitest';
import {type App,Platform} from 'obsidian';
import https from 'node:https';
import {PassThrough} from 'node:stream';
import {EventEmitter} from 'node:events';
import {homeDefaults,migrateHome,validHome} from '../src/home/model';
import {client,workspaceForHome,scheduleTasks,readerRequest} from '../src/home/api';
import {inWorkspace,taskLists,calendars,lists,sources,workspaces,selectedWorkspace} from '../src/home/catalog';
import {events} from '../src/home/schedule';
import {entryLink} from '../src/home/links';
import {tickSpan} from '../src/home/timeline';
import {failure,HttpError} from '../src/home/transport';

const primary={id:'a',name:'A',default:true,members:['private']};
const spaces=workspaces({workspaces:[primary,{id:'b',name:'B'}]});
describe('Home connections and preferences',()=>{
 it('uses the single workspace without guessing across workspaces or replacing a missing selection',async()=>{
  const get=vi.fn(async()=>({workspaces:[primary]}));
  expect(await workspaceForHome(get,'')).toEqual({id:'a',name:'A',standard:true});
  expect(selectedWorkspace(spaces,'')).toBeUndefined();
  expect(selectedWorkspace(spaces,'b')?.name).toBe('B');
  await expect(workspaceForHome(get,'missing')).rejects.toMatchObject({key:'home.unavailable'});
 });
 it('lists only active list views and labels default and explicit workspaces',()=>{
  const view={id:'v',name:'V',kind:'list'};
  expect(lists({views:[view,{...view,id:'w',workspace_id:'b'},{...view,deleted_at:12},{...view,kind:'dashboard'}]},spaces))
   .toEqual([{id:'v',name:'A · V'},{id:'w',name:'B · V'}]);
 });
 it('retains only source, folder and calendar choices',()=>{
  expect(sources({sources:[{id:'one',title:'Feed',name:'',folder:'News',url:'private'}]})).toEqual([{id:'one',name:'Feed',folder:'News'}]);
  expect(calendars({subscriptions:[{id:'a',enabled:true,name:'Work',url:'private'},{enabled:false}]})).toEqual([{id:'a',name:'Work'}]);
 });
 it('uses default calendar scope only for the default workspace',()=>{
  const data={subscriptions:[{id:'s',enabled:true,workspaceId:null}],events:[{id:'e',subscriptionId:'s',summary:'Event',allDay:false,free:false,start:{date:'2026-01-02',time:'10:00'},end:{date:'2026-01-02',time:'11:00'}}]};
  expect(events(data,null,'a','UTC',true).items).toHaveLength(1);
  expect(events(data,null,'b','UTC',false).items).toHaveLength(0);
 });
 it('shares the scoped task query and limits the newest open entries',async()=>{
  const task={id:'a',title:'A',created_at:1};
  const get=vi.fn(async()=>({tasks:[task,{...task,id:'b',created_at:3},{...task,id:'c',created_at:4,completed_at:123},{...task,deleted_at:1}]}));
  const result=await scheduleTasks(get,'a','UTC',1);
  expect(get).toHaveBeenCalledWith('tasks',{workspace_id:'a'});
  expect(result.preview).toEqual([{id:'b',title:'A'}]);
 });
 it('opens the actual task or article, honors explicit overrides and keeps headers at the root',()=>{
  const root='https://app.test';
  expect(entryLink(root,'todo','','a/b')).toBe(root+'/task/a%2Fb');
  expect(entryLink(root,'read','','17')).toBe(root+'/?item=17');
  expect(entryLink(root,'read',root+'/post/{id}','17')).toBe(root+'/post/17');
  expect(entryLink(root,'todo','','')).toBe(root);
  expect(()=>entryLink(root,'todo','','..')).toThrow();
 });
 it('migrates the recent count, keeps existing limits and validates the whole range',()=>{
  const h=homeDefaults();h.todo.previewLimit=9;
  const {recentLimit,...old}=h;
  const next=migrateHome(old);
  expect(next.recentLimit).toBe(recentLimit);expect(next.todo.previewLimit).toBe(9);
  for(const n of [0,1.1,51])expect(validHome({...next,recentLimit:n})).toBe(false);
  expect(validHome({...next,recentLimit:50})).toBe(true);
 });
 it('reduces hour labels on narrow tabs while keeping full width',()=>{
  expect(tickSpan(0,14)).toBe("100%");
  for(const hours of [1,8,14,24,25])for(const width of [260,390,500,700,1100]){
   let right=0;
   for(let i=0;i<hours;i++){
    const space=parseFloat(tickSpan(i,hours))*width/100;
    if(space<55)continue;
    expect(i*width/hours).toBeGreaterThanOrEqual(right);
    right=i*width/hours+55;
   }
   expect(right).toBeGreaterThan(0);
   expect(right).toBeLessThanOrEqual(width);
  }
 });
});

describe('Home HTTPS requests',()=>{
 afterEach(()=>{vi.restoreAllMocks();vi.unstubAllGlobals();Object.assign(Platform,{isDesktop:false,isDesktopApp:false});});
 function api(prefix:string){
  const h=homeDefaults();Object.assign(h.todo,{enabled:true,baseUrl:'https://test.invalid',secretId:'todo'});
  return client({secretStorage:{getSecret:()=>[prefix,'example'].join('_')}} as unknown as App,h,'todo',new AbortController().signal);
 }
 it('rejects a token from the wrong app before any request',async()=>{
  const fetch=vi.fn();vi.stubGlobal('window',{fetch});
  await expect(api('otr')('tasks')).rejects.toMatchObject({key:'home.todoKeyError'});
  expect(fetch).not.toHaveBeenCalled();
 });
 it('accepts a workspace token and distinguishes a sign-in page from a browser failure',async()=>{
  const fetch=vi.fn().mockResolvedValueOnce({ok:true,text:async()=>'<html>'}).mockRejectedValueOnce(new TypeError());
  vi.stubGlobal('window',{fetch});
  await expect(api('otw')('tasks')).rejects.toMatchObject({key:'home.notJson'});
  await expect(api('otw')('tasks')).rejects.toMatchObject({key:'home.browser'});
 });
 it.each([204,200,302,403])('sends one scoped desktop mark request and accepts only 204 (received %i)',async statusCode=>{
  Object.assign(Platform,{isDesktop:true,isDesktopApp:true});
  const h=homeDefaults();
  Object.assign(h.read,{enabled:true,mode:'reader',baseUrl:'https://read.invalid',secretId:'read'});
  const app={secretStorage:{getSecret:()=>['otr','fixture'].join('_')}} as unknown as App;
  const end=vi.fn();
  const request=vi.spyOn(https,'request').mockImplementation(((url:string,options:object,receive:(r:PassThrough)=>void)=>{
   const response=Object.assign(new PassThrough(),{statusCode});
   receive(response);response.end();
   return Object.assign(new EventEmitter(),{end});
  }) as unknown as typeof https.request);
  const mark=readerRequest(app,h,'17',new AbortController().signal,'markRead');
  if(statusCode===204)await expect(mark).resolves.toBeUndefined();
  else await expect(mark).rejects.toThrow();
  expect(request).toHaveBeenCalledOnce();
  expect(request.mock.calls[0]![0]).toBe('https://read.invalid/api/v1/items/17');
  expect(request.mock.calls[0]![1]).toMatchObject({method:'PATCH',rejectUnauthorized:true,headers:{'Content-Type':'application/json'}});
  expect(end).toHaveBeenCalledWith('{"state":"read"}');
 });
 it.each([200,302,401])('performs one direct GET, with no redirects or browser cookies for %i',async statusCode=>{
  Object.assign(Platform,{isDesktop:true,isDesktopApp:true});
  const request=vi.spyOn(https,'get').mockImplementation(((url:string,options:object,receive:(r:PassThrough)=>void)=>{
   const response=Object.assign(new PassThrough(),{statusCode});
   receive(response);response.end('{"tasks":[]}');
   return new EventEmitter();
  }) as unknown as typeof https.get);
  const result=api('ot')('tasks');
  if(statusCode===200)await expect(result).resolves.toEqual({tasks:[]});
  else await expect(result).rejects.toEqual(new HttpError(statusCode));
  expect(request).toHaveBeenCalledOnce();
  const options=request.mock.calls[0]![1];
  expect(options.rejectUnauthorized).toBe(true);
  expect(Object.keys(options.headers!)).toEqual(['Authorization','Accept']);
  expect(failure(new HttpError(302))).not.toEqual(failure(new HttpError(401)));
 });
});

describe('Home task lists and schedule diagnostics',()=>{
 it('migrates the two previous view slots without changing the selected IDs',()=>{
  const h=homeDefaults();
  Object.assign(h.todo,{urgentViewId:'one',recentViewId:'two'});
  const migrated=migrateHome(h);
  expect([migrated.todo.list,migrated.todo.secondList]).toEqual(['view:one','view:two']);
  expect(migrateHome(migrated)).toEqual(migrated);
 });
 it('filters projects within their workspace and keeps only matching tasks in the preview',async()=>{
  const choices=taskLists({projects:[{id:'p',name:'P'},{id:'q',name:'Q',workspace_id:'b'},{id:'x',name:'X',archived:true}]},'project');
  expect(inWorkspace(choices,spaces[0]!).map(x=>x.id)).toEqual(['project:p']);
  const due={date:'2026-12-30',time:'10:00'};
  const get=vi.fn(async()=>({tasks:[{id:'a',title:'A',project_id:'p'},{id:'b',title:'B',project_id:null,due}]}));
  const result=await scheduleTasks(get,'a','UTC',4,'project:p');
  expect(result.preview.map(x=>x.id)).toEqual(['a']);
  expect(result.items.map(x=>x.id)).toEqual(['b']);
  expect((await scheduleTasks(get,'a','UTC',4,'inbox')).preview.map(x=>x.id)).toEqual(['b']);
 });
 it('separates sync issues from task warnings and ignores unrelated or untimed recurrence',async()=>{
  const get=vi.fn(async()=>({tasks:[{id:'a',title:'A',recurrence:'daily',due:{date:'2026-12-31'}},{id:'b',title:'B',series_id:'s',due:{date:'2026-12-30',time:'10:00'}}]}));
  expect((await scheduleTasks(get,'a','UTC',4,'','2026-12-31')).partial).toBe(false);
  expect((await scheduleTasks(get,'a','UTC',4,'','2026-12-30')).recurring).toBe(true);
  expect(events({subscriptions:[{id:'s',enabled:true,syncState:'failed'}],events:[]},null,'')).toMatchObject({failed:true,partial:false});
 });
});
