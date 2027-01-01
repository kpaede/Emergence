import {withTag} from '../src/home/folder-templates';
import {describe,expect,it,vi,afterEach} from 'vitest';
import {type App,TFile,parseYaml} from 'obsidian';
import {defaults,migrateSettings} from '../src/config';
import {actionName,portalName,collection,homeDefaults,migrateHome,movePaths,notePath,validHome,validTag} from '../src/home/model';
import {recent,TagIndex} from '../src/home/collections';
import {Draft} from '../src/home/draft';
import {articles,client,HttpError,savedView} from '../src/home/api';
import {appLink,calendarLink,validLinks} from '../src/home/links';
import {blocks,events,instant,layout,tasks} from '../src/home/schedule';
import {createNote,openNote,reveal,template} from '../src/home/navigation';

vi.mock('obsidian',async(importOriginal)=>({...await importOriginal<object>(),normalizePath:(p:string)=>p,getAllTags:(c:{tags:string[]})=>c.tags}));
const file=(path:string,mtime=1)=>Object.assign(new TFile(),{path,extension:'md',basename:path.split('/').pop()!.slice(0,-3),stat:{mtime,ctime:10-mtime}});
describe('Home settings',()=>{
 it('migrates only Home and requires opt-in',()=>{
  const {home,...legacy}=defaults();
  expect(migrateSettings(legacy)).toEqual({...legacy,home});
  expect(home?.enabled).toBe(false);expect(home?.todo.enabled).toBe(false);
  const old=homeDefaults();old.portals=[{id:'p',label:'Portal',notePath:'A/Doc.md'}];
  const next=migrateSettings({...legacy,home:{...old,schemaVersion:1,collections:[{...collection('a','#tag'),createFolder:undefined}]}}).home!;
  expect(next.collections[0]?.createFolder).toBeNull();expect(next.portals).toEqual(old.portals);
  expect(()=>migrateHome({schemaVersion:3})).toThrow();
 });
 it('uses the Markdown basename for graph entries and custom templates until a label is set',()=>{
  const entry={id:'custom',notePath:'Notes/One.two.md',label:''};
  expect(portalName(entry)).toBe('One.two');
  expect(portalName({...entry,label:'Other'})).toBe('Other');
  expect(actionName({...entry,enabled:true,templatePath:'Templates/Note.md',folder:null})).toBe('Note');
 });
 it('migrates the editor height and rejects invalid line counts',()=>{
  const {scratchLines,...old}=homeDefaults();
  const h=migrateHome(old);
  expect(h.scratchLines).toBe(scratchLines);
  for(const n of [3,6,30])expect(validHome({...h,scratchLines:n})).toBe(true);
  for(const n of [0,2,31,3.5])expect(validHome({...h,scratchLines:n})).toBe(false);
 });
 it('follows renamed paths with folder boundaries and preserves root',()=>{
  const h=homeDefaults();h.scratchPath='A/Doc.md';h.quickActions[0]!.folder='';
  h.collections[0]!.includeFolders=['AB','A','A/Sub'];
  expect(movePaths(h,'A','New')).toBe(true);
  expect(h.scratchPath).toBe('New/Doc.md');expect(h.quickActions[0]!.folder).toBe('');
  expect(h.collections[0]!.includeFolders).toEqual(['AB','New','New/Sub']);
  h.collections[0]!.limit=0;expect(validHome(h)).toBe(false);
 });
 it('rejects unsafe names, paths, and malformed tags',()=>{
  for(const name of ['','..','../note','a/b','a\\b','  .md','a:b'])expect(()=>notePath('',name)).toThrow();
  expect(()=>notePath('../bad','note')).toThrow();
  expect(notePath('A','Test.md.MD')).toBe('A/Test.md');
  expect(validTag('#Übung/Teil-1')).toBe(true);
  for(const tag of ['##abc','1','x//a','a\nb','x/'])expect(validTag(tag)).toBe(false);
 });
});
describe('Metadata only',()=>{
 it('handles cache misses, Unicode, duplicate tags, nested segments and incremental changes',()=>{
  const a=file('A/Doc.md'),b=file('A/B/Doc.md',2),c=file('AB/Doc.md');
  const cache=new Map([[a,['#Ä','#ä']],[c,['#ä-old','#ä']]]);
  const index=new TagIndex({vault:{getMarkdownFiles:()=>[a,b,c]},metadataCache:{getFileCache:(f:TFile)=>cache.has(f)?{tags:cache.get(f)}:null}} as unknown as App);
  const area=collection('1','#A\u0308');area.includeFolders=['A'];
  index.start();expect(index.select(area)).toEqual([a]);
  cache.set(b,['#Ä/neu']);index.resolve();expect(index.select(area)).toEqual([a]);
  area.includeNestedTags=true;expect(index.select(area)).toEqual([b,a]);
  area.sort='created-desc';expect(index.select(area)).toEqual([a,b]);
  area.excludeFolders=['A/B'];expect(index.select(area)).toEqual([a]);
  a.path='AA/Doc.md';index.update(a);expect(index.select(area)).toEqual([]);
  index.replace(c,['#ä-old']);index.remove(a);index.remove(b);expect(index.choices).toEqual(['#ä-old']);
 });
 it('keeps only existing Markdown files in native history order',()=>{
  const a=file('a.md'),b=file('b.md');
  const app={workspace:{getLastOpenFiles:()=>['b.md','no.md','pic','a.md','b.md']},vault:{getFileByPath:(p:string)=>[a,b,{path:'pic',extension:'png'}].find(f=>f.path===p)}} as unknown as App;
  expect(recent(app)).toEqual([b,a]);
 });
});
describe('Native navigation',()=>{
 it('preserves existing folder template tags, including equivalent Unicode variants',()=>{
  expect(withTag(['folder'],'Ä')).toEqual(['folder','Ä']);
  expect(withTag(['#ä'],'Ä')).toBeUndefined();
  expect(withTag('a, b','c')).toEqual(['a','b','c']);
  expect(()=>withTag([{}],'new')).toThrow();
 });
 it('creates exactly one tagged Markdown file with YAML and rejects collisions',async()=>{
  const create=vi.fn((path:string,_text:string)=>Promise.resolve(file(path)));
  const app={vault:{getRoot:()=>({}),getAbstractFileByPath:()=>create.mock.calls.length,create}} as unknown as App;
  await createNote(app,'','One.md','#Übung/neu');
  expect(parseYaml(create.mock.calls[0]![1].split('---')[1]!)).toEqual({tags:['Übung/neu']});
  await expect(createNote(app,'','One','#x')).rejects.toThrow();expect(create).toHaveBeenCalledOnce();
 });
 it('uses the final Templater path, reuses existing editor, reveals and returns focus',async()=>{
  const target=file('Final.md'),source=file('Template.md'),root={},calls:string[]=[];
  const leaf={getRoot:()=>root,getViewState:()=>({state:{file:target.path}})};
  const engine={create_new_note_from_template:vi.fn(()=>Promise.resolve(target))};
  const api={getVersion:()=>'2.0.0',isStorageReady:()=>true,navigation:{reveal:(f:TFile)=>{calls.push(f.path);return true;}}};
  const app={vault:{getRoot:()=>root,getFileByPath:(p:string)=>p===source.path?source:target},
   workspace:{rootSplit:root,getLeavesOfType:()=>[leaf],revealLeaf:()=>calls.push('editor'),setActiveLeaf:()=>calls.push('focus')},
   plugins:{plugins:{'notebook-navigator':{api},'templater-obsidian':{templater:engine}}}} as unknown as App;
  await template(app,{...homeDefaults().quickActions[0]!,templatePath:source.path,folder:''});
  expect(engine.create_new_note_from_template).toHaveBeenCalledWith(source,root,undefined,false);
  expect(calls).toEqual(['editor','Final.md','focus']);
  api.isStorageReady=()=>false;expect(await reveal(app,target)).toBe(false);
  await openNote(app,target);expect(calls.slice(3)).toEqual(['editor','focus']);
 });
});
describe('Scratch writer',()=>{
 it('serializes changes, preserves line endings and accepts external edits when clean',async()=>{
  let disk='a\r\n';const draft=new Draft(disk,async update=>{await Promise.resolve();disk=update(disk);});
  draft.text='b\n';const save=draft.flush();await Promise.resolve();draft.text='c\n';
  await Promise.all([save,draft.flush()]);expect(disk).toBe('c\r\n');expect(draft.dirty).toBe(false);
  expect(draft.accept('d')).toBe(true);expect(draft.text).toBe('d');
 });
 it('recognizes its own write while more text is already waiting to be saved',async()=>{
  let disk='a\r\n';
  const draft:Draft=new Draft(disk,async update=>{
   disk=update(disk);
   if(disk==='b\r\n')draft.text='c\n';
   expect(draft.accept(disk)).toBe(true);
  });
  draft.text='b\n';await draft.flush();
  expect(draft.text).toBe('c\n');expect(draft.dirty).toBe(true);
  await draft.flush();expect(disk).toBe('c\r\n');expect(draft.dirty).toBe(false);
 });
 it('retains the unsaved draft and never overwrites a concurrent write',async()=>{
  let disk='external';const draft=new Draft('base',update=>Promise.resolve(disk=update(disk)));
  draft.text='mine';expect(draft.accept(disk)).toBe(false);
  await expect(draft.flush()).rejects.toThrow();expect(draft.text).toBe('mine');expect(disk).toBe('external');
 });
});
const task={id:'a',title:'A',completed_at:null,deleted_at:null};
const due={date:'2026-12-30',time:'10:00'};
describe('Read-only integrations',()=>{
 afterEach(()=>vi.unstubAllGlobals());
 it('limits results in server order and surfaces warnings',async()=>{
  const get=vi.fn(()=>Promise.resolve({tasks:[{...task,id:'b'},task],warnings:['x']}));
  const result=await savedView(get,'urgent',1);
  expect(get).toHaveBeenCalledWith('views/urgent/tasks');expect(result.items.map(x=>x.id)).toEqual(['b']);expect(result.warning).toBe(true);
  expect(()=>tasks([{id:'locked'}])).toThrow();
  expect(tasks([{...task,deleted_at:123},{...task,completed_at:123}])).toEqual([]);
 });
 it('rejects invalid Read items and strips extra fields',()=>{
  const item={id:1,title:'T',source:'S',read:false,url:'ignored'},data={items:[item],order:'newest',upTo:1};
  expect(articles(data)).toEqual([{id:'1',title:'T',source:'S'}]);
  expect(()=>articles({...data,items:[{...item,id:'1'}]})).toThrow();
 });
 it('restricts links to HTTPS, scopes app links and encodes IDs',()=>{
  expect(calendarLink('https://cal.test/{date}/{YYYY}/{MM}/{DD}',new Date(2026,0,1,0,5))).toBe('https://cal.test/2026-01-01/2026/01/01');
  expect(appLink('https://app.test','https://app.test/?task={id}','a&b')).toBe('https://app.test/?task=a%26b');
  expect(()=>appLink('https://app.test','https://other.test/{id}','1')).toThrow();
  for(const value of ['javascript:1','https://user@a.test','http://a.test','https://a.test/{unknown}']){
   const h=homeDefaults();h.schedule.calendarUrlDesktop=value;expect(validLinks(h)).toBe(false);
  }
 });
 it.each([401,403,404,409,429,500])('rejects HTTP %i with no redirect or credential forwarding',async status=>{
  const h=homeDefaults();Object.assign(h.todo,{enabled:true,baseUrl:'https://test.invalid',secretId:'todo'});
  const request=vi.fn(()=>Promise.resolve({ok:false,status}));vi.stubGlobal('window',{fetch:request});
  const get=client({secretStorage:{getSecret:()=>['ot','fixture'].join('_')}} as unknown as App,h,'todo',new AbortController().signal);
  await expect(get('../outside')).rejects.toThrow();expect(request).not.toHaveBeenCalled();
  await expect(get('tasks')).rejects.toEqual(new HttpError(status));
  expect(request).toHaveBeenCalledWith('https://test.invalid/api/v1/tasks',expect.objectContaining({redirect:'error',credentials:'omit',referrerPolicy:'no-referrer'}));
 });
});
describe('Local day horizon',()=>{
 it('uses the selected day for UTC appointments and year boundaries',()=>{
  const now=new Date('2026-01-01T00:15:00Z');
  expect(calendarLink('https://cal.test/{date}',now,'UTC')).toBe('https://cal.test/2026-01-01');
  expect(instant({...due,tz:'UTC'})).toBe(Date.UTC(2026,11,30,10));
  expect(layout([],now,'UTC').lo).toBe(Date.UTC(2026,0,1));
 });
 it('keeps only enabled timed busy events, clips midnight and separates overlapping tasks',()=>{
  const calendar=events({subscriptions:[{id:'s',enabled:true}],events:[
   {id:'e',summary:'Event',subscriptionId:'s',start:{date:'2026-12-29',time:'23:00'},end:{...due,time:'11:00'},free:false,allDay:false},
   {subscriptionId:'s',free:true},{subscriptionId:'s',allDay:true},{subscriptionId:'other'},
  ]},null,'');
  const result=blocks(tasks([{...task,due,estimate_minutes:40,time_blocks:[{...due,minutes:40},{...due,time:'12:00',minutes:10}]}]));
  const view=layout([...calendar.items,...result.items],new Date(2026,11,30,10,20));
  expect(view.placed).toHaveLength(3);expect(view.rows).toBe(2);expect(view.placed[0]?.left).toBe(view.lo);
  expect(view.current).toHaveLength(2);expect(view.next?.id).toBe('a');
 });
 it('never invents duration, recurrence instances or invalid civil times',()=>{
  const result=blocks(tasks([{...task,due},{...task,id:'s',recurrence:'daily',due}]));
  expect(result.partial).toBe(true);expect(result.items[0]?.end).toBeNull();
  expect(instant({...due,date:'2026-02-30'})).toBeNull();expect(instant({...due,tz:'Invalid'})).toBeNull();
  if(Intl.DateTimeFormat().resolvedOptions().timeZone==='Europe/Berlin'){
   for(const date of ['2026-03-29','2026-10-25'])expect(instant({date,time:'02:30'})).toBeNull();
  }
 });
});
