import {afterEach,describe,expect,it,vi} from 'vitest';
import {type App,TFile} from 'obsidian';
import {defaults} from '../src/config';
import {GraphService} from '../src/graph/service';
import {SynopsisGraph} from '../src/graph/synopsis';
import {synopsisRelations} from '../src/graph/synopsis-types';
import {edge,graph} from './fixtures';

afterEach(()=>{vi.unstubAllGlobals();vi.useRealTimers();});
function fixture(){
 const files=new Map<string,TFile>();
 const resolvedLinks:Record<string,Record<string,number>>={},unresolvedLinks:typeof resolvedLinks={};
 const fm=new Map<string,Record<string,unknown>>();
 const properties=new Map<string,{key:string;link:string}[]>();
 const add=(path:string)=>{
  const file=Object.assign(new TFile(),{path,basename:path.slice(0,-3),extension:'md',stat:{mtime:1,size:20}});
  files.set(path,file);fm.set(path,{});resolvedLinks[path]={};return file;
 };
 const a=add('a.md'),b=add('b.md'),c=add('c.md');
 const getFiles=vi.fn(()=>[...files.values()]),read=vi.fn();
 const app={vault:{getFiles,read,getFileByPath:(path:string)=>files.get(path)},metadataCache:{
  resolvedLinks,unresolvedLinks,getFirstLinkpathDest:(link:string)=>files.get(link),
  getFileCache:(file:TFile)=>({frontmatter:fm.get(file.path),frontmatterLinks:properties.get(file.path),links:Object.keys(resolvedLinks[file.path]??{}).map((link,line)=>({link,position:{start:{line}}}))}),
 }} as unknown as App;
 const settings=defaults(),notify=vi.fn(),service=new GraphService(app,()=>settings,notify);
 const refresh=vi.fn(async()=>{});
 const api={fields:[{label:'Überbau'}],field_groups:[] as {label:string;fields:string[]}[],plugin:{graph:{}},refresh,
  get_neighbours:(path:string)=>({get_edges:()=>{
   const to=fm.get(path)?.Überbau;
   if(typeof to!=='string')return [];
   return [{edge_type:'Überbau',source_path:()=>path,target_path:()=>to,explicit:()=>true,edge_source:()=>'typed_link'}];
  }})};
 const check=async()=>{
  await service.refresh.flush();
  const reference=new GraphService(app,()=>settings);
  const expected=await reference.rebuild();
  const data=(snapshot:typeof expected)=>{
   const model=new SynopsisGraph(snapshot,settings);
   return {...snapshot,version:0,builtAt:0,adjacency:model.adjacency,notes:model.notes,derived:model.fieldRelations,
    trees:synopsisRelations.map(r=>model.entries(a.path,r,3)),paths:[...model.ancestorPaths(a.path,3)]};
  };
  expect(data(service.snapshot)).toEqual(data(expected));
  reference.dispose();
 };
 return {service,files,properties,add,settings,check,a,b,c,api,refresh,fm,resolvedLinks,unresolvedLinks,getFiles,read,notify};
}
describe('incremental graph',()=>{
 it('notices a changed field group even when the Breadcrumbs graph object stays in place',async()=>{
  const f=fixture();
  vi.stubGlobal('window',{setTimeout,clearTimeout,BCAPI:f.api});
  await f.service.rebuild();
  f.api.field_groups.push({label:'Parents',fields:['Überbau']});
  f.service.checkIntegration();await f.service.refresh.flush();
  expect(f.service.snapshot.groups[0]?.fields).toEqual(['Überbau']);
  f.api.field_groups[0]!.fields.length=0;
  f.service.checkIntegration();await f.service.refresh.flush();
  expect(f.service.snapshot.groups[0]?.fields).toEqual([]);
  const scans=f.getFiles.mock.calls.length;
  f.service.checkIntegration();await f.service.refresh.flush();
  expect(f.getFiles).toHaveBeenCalledTimes(scans);
  expect(f.refresh).not.toHaveBeenCalled();f.service.dispose();
 });
 it('refreshes property-only changes without rebuilding Breadcrumbs or scanning the vault',async()=>{
  const f=fixture(),{service,a,b}=f;
  vi.stubGlobal('window',{setTimeout,clearTimeout,BCAPI:f.api});
  await service.rebuild();
  for(const key of ['People','Other','']){
   f.properties.set(a.path,key?[{key,link:b.path}]:[]);
   service.fileChanged(a,'');await service.refresh.flush();
   expect(new SynopsisGraph(service.snapshot,f.settings).extraFields(a.path)).toEqual(key?[key]:[]);
  }
  expect(f.refresh).not.toHaveBeenCalled();expect(f.getFiles).toHaveBeenCalledOnce();
  service.dispose();
 });
 it('matches cold snapshots throughout edits, unresolved links, rename, delete, import and rule changes',async()=>{
  const f=fixture(),{service,a,b,c}=f;
  vi.stubGlobal('window',{setTimeout,clearTimeout,BCAPI:f.api});
  await service.rebuild();
  f.resolvedLinks[a.path]={[b.path]:1};f.unresolvedLinks[a.path]={missing:2};
  service.fileChanged(a,'[[b]]');await f.check();
  expect(service.backlinkSources(b.path)).toEqual([a.path]);
  expect(f.refresh).not.toHaveBeenCalled();
  f.fm.set(b.path,{Überbau:c.path});f.fm.set(c.path,{Überbau:b.path});
  service.fileChanged(b,'');service.fileChanged(c,'');await f.check();
  expect(f.refresh).toHaveBeenCalledOnce();
  f.fm.set(b.path,{});service.fileChanged(b,'');await f.check();
  f.files.delete(c.path);delete f.resolvedLinks[c.path];f.add('d.md');service.refresh.invalidate(false,'rename');await f.check();
  f.files.delete(b.path);delete f.resolvedLinks[b.path];f.resolvedLinks[a.path]={};f.unresolvedLinks[a.path]={b:1};
  service.refresh.invalidate(false,'delete');await f.check();
  for(let i=0;i<200;i++){f.add('import'+i+'.md');service.refresh.invalidate(false,'create');}
  await f.check();expect(service.refresh.last?.counts.coalesced).toBe(199);
  f.settings.fieldDescriptions.Überbau='Parent';service.refresh.invalidate(false,'settings');await f.check();
  vi.stubGlobal('window',{setTimeout,clearTimeout,BCAPI:{fields:[]}});service.checkIntegration();await f.check();
  expect(service.snapshot.fields).toEqual([]);service.dispose();
 });
 it('keeps unchanged events, navigation and visible idle work free of vault scans and notifications',async()=>{
  const f=fixture(),g=f.service;
  vi.useFakeTimers();vi.stubGlobal('window',{setTimeout,clearTimeout});
  await g.rebuild();const saved=g.snapshot;
  g.visible=()=>true;
  for(let i=0;i<50;i++){g.fileChanged(f.a,'');g.refresh.show();}
  await vi.advanceTimersByTimeAsync(60000);
  expect(g.snapshot).toBe(saved);expect(f.notify).toHaveBeenCalledOnce();
  expect(g.refresh.last?.counts).toMatchObject({processed:1,hits:1,coalesced:49,full:0});
  f.a.stat.mtime++;g.fileChanged(f.a,'ordinary text');await g.refresh.flush();
  expect(g.snapshot.nodes[0]?.mtime).toBe(2);expect(saved.nodes[0]?.mtime).toBe(1);
  expect(f.getFiles).toHaveBeenCalledOnce();expect(f.read).not.toHaveBeenCalled();g.dispose();
 });
 it('coalesces inline changes and removal, ignoring duplicates and feedback from Breadcrumbs',async()=>{
  const f=fixture(),g=f.service;vi.stubGlobal('window',{setTimeout,clearTimeout,BCAPI:f.api});
  await g.rebuild();
  f.refresh.mockImplementation(async()=>{g.refresh.invalidate(false,'resolve',f.a.path);});
  for(let i=0;i<4;i++)g.fileChanged(f.a,'Überbau:: [[b]]');
  await g.refresh.flush();expect(f.refresh).toHaveBeenCalledOnce();
  g.fileChanged(f.a,'Überbau:: [[b]]');await g.refresh.flush();expect(f.refresh).toHaveBeenCalledOnce();
  g.fileChanged(f.a,'');await g.refresh.flush();expect(f.refresh).toHaveBeenCalledTimes(2);
  g.dispose();
 });
 it('never publishes stale work or drops edits made while the adapter is running',async()=>{
  const f=fixture(),g=f.service;vi.stubGlobal('window',{setTimeout,clearTimeout,BCAPI:f.api});
  await g.rebuild();f.notify.mockClear();
  let release!:()=>void;
  f.refresh.mockImplementationOnce(()=>new Promise<void>(resolve=>{release=resolve;}));
  const pending=g.refreshBreadcrumbs();await vi.waitFor(()=>expect(f.refresh).toHaveBeenCalledOnce());
  f.b.stat.mtime=8;g.fileChanged(f.b,'change');release();await pending;
  expect(f.refresh).toHaveBeenCalledOnce();expect(f.notify).toHaveBeenCalledOnce();
  expect(g.snapshot.nodes[1]?.mtime).toBe(8);g.dispose();
 });
});
describe('relation levels',()=>{
 it('hides self edges and longer return paths, preserving both equal routes in a diamond',()=>{
  const data=graph(),a='Quelle.md',b='Alt.md',c='Ziel.md',d='Isoliert.md';
  data.edges=[edge(a,a),edge(a,b),edge(a,c),edge(b,c),edge(c,b),edge(b,d),edge(c,d),edge(d,a)];
  const model=new SynopsisGraph(data,defaults());
  for(const depth of [1,2,3,'all'] as const){
   const paths=[...model.ancestorPaths(a,depth)].map(path=>path.notes.map(n=>n.id));
   expect(paths).toEqual(depth===1?[[b],[c]]:[[d,b],[d,c]]);
   expect(model.entries(a,'broader',depth).map(e=>e.note.id)).toEqual([b,c]);
  }
 });
});
