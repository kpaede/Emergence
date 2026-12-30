import {t as tr} from '../i18n';
import type {App,TFile,MetadataCache} from 'obsidian';
import type {Edge,GraphSnapshot, Settings} from '../types';
import {detectBreadcrumbs,scanBreadcrumbs,type BCAPI} from './breadcrumbs';
import {parseFrontmatter} from '../review/frontmatter';
import {assert} from '../util';
import {ZotlitGraphAdapter} from './zotlit';
import {FileIndex,inlineRelations,relationKey,type FileRow} from './file-index';
import {GraphRefresh,type RefreshBatch} from './refresh';
import type {GraphTiming} from './diagnostics';

export const emptySnapshot = (): GraphSnapshot => ({version: 0, builtAt: 0, nodes: [], edges: [],
 fields: [], groups: [], rules: {}, partial: true, diagnostics: [], unresolved: [], breadcrumbsVersion: tr("graph.unavailable")});
const diagnostics=(messages:string[],partial:boolean)=>partial?[...messages,tr("graph.link_resolution_is_not_fully_confirmed_the_snapshot_is_marked_as")]:messages;

/** Yield a task, not just a microtask. Unpublished work is discarded on invalidation. */
async function runSlices<T>(steps:Generator<void,T>,current:()=>boolean):Promise<T|undefined>{
 while(current()){
  const until=performance.now()+6;
  do{
   const next=steps.next();
   if(next.done)return next.value;
  }while(performance.now()<until);
  await new Promise<void>(resolve=>window.setTimeout(resolve,0));
 }
 return undefined;
}

export class GraphService {
 snapshot=emptySnapshot();
 resolved=false;
 readonly refresh:GraphRefresh;
 enabled=()=>true;
 visible=()=>false;
 interacting=()=>false;
 onError=(reason:unknown)=>console.error(reason);
 private index:FileIndex;
 private zotlit:ZotlitGraphAdapter;
 private zotData:ZotlitGraphAdapter['data'];
 private bcGraph?:unknown;
 private bcEdges:Edge[]=[];
 private messages:string[]=[];
 private config='';
 private disposed=false;
 private acknowledged=new Map<string,string>();
 affected?:Set<string>;
 constructor(private app:App,private settings:()=>Settings,changed:()=>void=()=>{}){
  this.index=new FileIndex(app);
  this.zotlit=new ZotlitGraphAdapter(app,()=>this.refresh.invalidate(false,'zotlit'));
  this.zotData=this.zotlit.data;
  const update=this.update.bind(this);
  this.refresh=new GraphRefresh({enabled:()=>this.enabled(),visible:()=>this.visible(),interacting:()=>this.interacting(),
   // Optional hint only. Some Obsidian builds emit 'resolved' between import batches.
   indexing:()=>((this.app.metadataCache as MetadataCache&{inProgressTaskCount?:number}).inProgressTaskCount??0)>0,
   error:reason=>this.onError(reason),rebuild:update,refresh:update,changed});
 }
 dispose():void{this.disposed=true;this.refresh.dispose();this.zotlit.dispose();}
 fileChanged(file:TFile,text:string):void{
  if(!this.enabled())return;
  const fields=this.snapshot.version?this.snapshot.fields:detectBreadcrumbs()?.fields.map(f=>f.label)??[];
  this.refresh.invalidate(false,'changed',file.path,inlineRelations(text,fields));
 }
 checkIntegration():void{
  if(!this.snapshot.version)return;
  const api=detectBreadcrumbs(),groups=api?.field_groups.map(({label,fields})=>({label,fields}))??[];
  if(this.bcGraph!==api?.plugin.graph||JSON.stringify(this.snapshot.groups)!==JSON.stringify(groups)||
   JSON.stringify(this.snapshot.fields)!==JSON.stringify(api?.fields.map(f=>f.label)??[]))this.refresh.invalidate(false,'integration');
 }
 async rebuild(trigger='rebuild'):Promise<GraphSnapshot>{
  this.refresh.invalidate(false,trigger);
  await this.refresh.flush(false,trigger==='startup'||trigger==='enable');
  return this.snapshot;
 }
 backlinkSources(path:string):string[]|undefined{
  if(!this.snapshot.version)return;
  const rank=(source:string)=>this.index.sourceOrder.get(source)??Infinity;
  return [...this.index.backlinks.get(path)??[]].filter(source=>source!==path&&source.endsWith('.md')).sort((a,b)=>rank(a)-rank(b));
 }
 private async update(batch:RefreshBatch,current:()=>boolean,timing:GraphTiming):Promise<boolean>{
  if(!current())return false;
  this.zotlit.ensure();
  const api=detectBreadcrumbs(),counts=timing.counts;
  const fields=api?.fields.map(f=>f.label)??[];
  const settings=this.settings();
  const config=JSON.stringify([fields,api?.field_groups,api?.plugin.settings?.implied_relations,settings.rules,settings.fieldDescriptions]);
  let full=batch.full||!this.snapshot.version||this.bcGraph!==api?.plugin.graph||config!==this.config;
  timing.phase('metadata');
  const plan=await runSlices(this.classify(batch,fields,!!api,full,timing),current);
  if(!plan||!current())return false;
  const {changes,ack}=plan;full=plan.full;
  if(api&&(batch.breadcrumbs||ack.size)){
   timing.phase('breadcrumbs');counts.breadcrumbs++;
   await api.refresh();
   for(const [path,key]of ack)this.acknowledged.set(path,key);
   batch.breadcrumbs=false;batch.full=full=true;
  }
  if(!current())return false;
  const zotChanged=this.zotData!==this.zotlit.data&&JSON.stringify(this.zotData)!==JSON.stringify(this.zotlit.data)||
   JSON.stringify(this.snapshot.zotlit)!==JSON.stringify(this.zotlit.state);
  if(full){
   counts.full++;counts.hits=counts.misses=counts.processed=0;
   const result=await runSlices(this.build(detectBreadcrumbs(),batch,timing),current);
   if(!result||!current())return false;
   if(result.graph!==detectBreadcrumbs()?.plugin.graph){this.refresh.invalidate(false,'integration');return false;}
   this.index=result.index;this.bcGraph=result.graph;this.config=config;
   this.messages=result.messages;this.bcEdges=result.bcEdges;this.acknowledged.clear();
   this.zotData=this.zotlit.data;
   if(!result.changed&&!zotChanged)return false;
   this.affected=undefined;this.snapshot=result.next;return true;
  }
  counts.changed=changes.size;
  if(!changes.size&&!zotChanged)return false;
  timing.phase('publish');
  const previous=this.snapshot;
  const nodes=previous.nodes.slice(0,previous.nodes.length-this.zotData.nodes.length);
  const affected=new Set<string>();
  let linksChanged=false;
  for(const [path,row]of changes){
   const old=this.index.rows.get(path)!;
   nodes[this.index.positions.get(path)!]=row.node;
   if(old.display!==row.display){
    affected.add(path);
    for(const target of [...old.targets,...row.targets])affected.add(target);
   }
   linksChanged||=JSON.stringify([old.edges,old.unresolved,old.propertyLinks])!==JSON.stringify([row.edges,row.unresolved,row.propertyLinks]);
  }
  if(linksChanged)timing.phase('links');
  const links=linksChanged?await runSlices(this.index.links(changes),current):undefined;
  if(!current())return false;
  if(links)this.index.sourceOrder=links.sourceOrder;
  for(const [path,row]of changes)this.index.set(path,row);
  const partial=this.index.partial>0;
  const edges=links?[...this.bcEdges,...links.edges,...this.zotlit.data.edges]:zotChanged?
   [...previous.edges.slice(0,previous.edges.length-this.zotData.edges.length),...this.zotlit.data.edges]:previous.edges;
  this.affected=zotChanged?undefined:affected;
  this.zotData=this.zotlit.data;
  this.snapshot={...previous,nodes:this.zotData.nodes.length?nodes.concat(this.zotData.nodes):nodes,edges,propertyLinks:links?.propertyLinks??previous.propertyLinks,propertyFields:links?.propertyFields??previous.propertyFields,unresolved:links?.unresolved??previous.unresolved,
   zotlit:this.zotlit.state,partial,diagnostics:diagnostics(this.messages,partial),version:previous.version+1,builtAt:Date.now()};
  return true;
 }
 private *classify(batch:RefreshBatch,fields:string[],available:boolean,full:boolean,timing:GraphTiming){
  const counts=timing.counts;
  const changes=new Map<string,FileRow>(),ack=new Map<string,string>();
  for(const path of batch.paths){
   yield;
   const file=this.app.vault.getFileByPath(path),old=this.index.rows.get(path);
   if(!file){full=true;continue;}
   const inline=batch.inline.get(path)??old?.inline;
   const source=this.index.input(file,fields);
   const {cache,relations}=source;
   if(!full)counts.processed++;
   if(old&&old.input===source.input&&(old.inline??'')===(inline??'')){
    if(!full)counts.hits++;
    continue;
   }
   const key=JSON.stringify([relations,inline]);
   const hadInline=old?.inline===undefined&&this.index.typed.get(path)?.some(edge=>edge.explicit&&edge.provenance==='typed_link'&&!cache?.frontmatterLinks?.some(link=>link.key.split('.')[0]===edge.field));
   const inlineChanged=inline!==undefined&&(old?.inline??'')!==inline||inline===''&&hadInline;
   if(available&&this.acknowledged.get(path)!==key&&
     ((old&&relations!==old.relations)||inlineChanged||(!old&&(batch.triggers.has('write')||batch.inline.has(path)&&relations!==relationKey(null,fields))))){
    ack.set(path,key);
   }
   if(!old||ack.size)full=true;
   if(full)continue;
   const row=this.index.read(file,fields,inline,source);
   counts.nodes++;counts.edges+=row.edges.length;
   if(row.signature===old?.signature&&(row.inline??'')===(old.inline??'')){counts.hits++;continue;}
   changes.set(path,row);counts.misses++;
  }
  return {changes,ack,full};
 }
 private *build(api:BCAPI|undefined,batch:RefreshBatch,timing:GraphTiming){
  const graph=api?.plugin.graph,files=this.app.vault.getFiles(),index=new FileIndex(this.app);
  const settings=this.settings(),counts=timing.counts,previous=this.snapshot;
  for(const file of files){index.known.add(file.path);yield;}
  timing.phase('neighbours');
  const bc=yield* scanBreadcrumbs(api,[...index.known],settings.rules);
  timing.phase('order');
  const bcEdges=yield* index.order(bc.edges);
  for(const field of bc.fields){
   if(!Object.prototype.hasOwnProperty.call(settings.fieldDescriptions,field))continue;
   const description=settings.fieldDescriptions[field]!.trim();
   bc.rules[field]={...bc.rules[field]!,description,provenance:'user',writable:!!description&&(settings.rules[field]?.writable??true),targetProperty:field};
  }
  for(const path of bc.unresolvedPaths)index.known.add(path);
  const nodes:GraphSnapshot['nodes']=[];
  timing.phase('files');
  let changed=!previous.version||files.length!==this.index.rows.size||bcEdges.length!==this.bcEdges.length;
  for(const file of files){
   const path=file.path,old=this.index.rows.get(path);
   const row=index.read(file,bc.fields,batch.inline.get(path)??old?.inline);
   counts.processed++;
   if(old?.signature!==row.signature||(old.inline??'')!==(row.inline??'')){counts.misses++;counts.changed++;changed=true;}else counts.hits++;
   if(previous.nodes[nodes.length]?.id!==path)changed=true;
   index.set(path,row);nodes.push(row.node);yield;
  }
  for(const path of bc.unresolvedPaths)nodes.push({id:path,title:path.split('/').at(-1)?.replace(/\.md$/u,'')??path,
   aliases:[],tags:[],type:'md',exists:false,mtime:0,size:0,properties:[]});
  for(let i=0;!changed&&i<bcEdges.length;i++){changed=bcEdges[i]!.id!==this.bcEdges[i]?.id;yield;}
  timing.phase('snapshot');
  const links=yield* index.links(new Map());
  index.sourceOrder=links.sourceOrder;
  const partial=index.partial>0;
  const meta={fields:bc.fields,groups:bc.groups,rules:bc.rules,inferenceRules:bc.inferenceRules,partial,
   diagnostics:diagnostics(bc.diagnostics,partial),breadcrumbsVersion:api?.plugin.manifest?.version??(api?tr("labels.v4_api_detected"):tr("graph.unavailable"))};
  for(const key of Object.keys(meta) as (keyof typeof meta)[])if(JSON.stringify(meta[key])!==JSON.stringify(previous[key]))changed=true;
  const next={...meta,version:previous.version+1,builtAt:Date.now(),nodes:nodes.concat(this.zotlit.data.nodes),
   edges:bcEdges.concat(links.edges,this.zotlit.data.edges),unresolved:links.unresolved,propertyLinks:links.propertyLinks,propertyFields:links.propertyFields,zotlit:this.zotlit.state};
  counts.nodes=next.nodes.length;counts.edges=next.edges.length;
  return {next,index,graph,bcEdges,changed,messages:bc.diagnostics};
 }
 async waitForMetadata(path:string):Promise<void>{
  const f=this.app.vault.getFileByPath(path);assert(f,tr("labels.the_written_file_is_missing"));
  const expected=parseFrontmatter(await this.app.vault.read(f)).data;
  const deadline=Date.now()+8000;
  for(;;){
   if(this.disposed)return;
   const cached:Record<string,unknown>=this.app.metadataCache.getFileCache(f)?.frontmatter??{};
   if(Object.keys(cached).every(key=>key==='position'||Object.prototype.hasOwnProperty.call(expected,key))&&
    Object.entries(expected).every(([key,value])=>JSON.stringify(cached[key])===JSON.stringify(value)))return;
   assert(Date.now()<deadline,tr("graph.the_file_was_written_but_metadatacache_is_not_current_yet_refresh"));
   await new Promise(resolve=>window.setTimeout(resolve,40));
  }
 }
 async refreshBreadcrumbs(path?:string,others:string[]=[]):Promise<void>{
  if(!path)return this.refresh.flush(true);
  const paths=new Set([path,...others]);
  await Promise.all([...paths].map(file=>this.waitForMetadata(file)));
  if(this.disposed)return;
  assert(detectBreadcrumbs(),tr("graph.the_file_was_written_but_breadcrumbs_is_no_longer_available"));
  for(const file of paths)this.refresh.invalidate(false,'write',file);
  await this.refresh.flush();
 }
}
