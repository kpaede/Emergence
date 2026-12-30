import type {App,CachedMetadata,TFile} from 'obsidian';
import type {Concept,Edge,GraphSnapshot,PropertyLink} from '../types';
import {readObsidianLinks} from './links';
import {additionalLinks} from './property-links';
import {frontmatterOrder} from './frontmatter-order';

type Links=ReturnType<typeof readObsidianLinks>;
export interface FileRow extends Links {
 node:Concept;
 propertyLinks:PropertyLink[];
 signature:string;
 input:string;
 display:string;
 relations:string;
 inline?:string;
 partial:boolean;
 targets:string[];
}
const strings=(value:unknown)=>Array.isArray(value)?value.filter((v):v is string=>typeof v==='string'):typeof value==='string'?[value]:[];

/** changed supplies the text. Keep only candidate inline fields, never reread the body. */
export function inlineRelations(text:string,fields:readonly string[]):string{
 if(!fields.length||!text.includes('::'))return '';
 const lines:string[]=[];
 for(const match of text.matchAll(/^.*::.*$/gmu)){
  const line=match[0];
  if(fields.some(field=>line.includes(field)))lines.push(line);
 }
 return lines.length?JSON.stringify(lines):'';
}
export function relationKey(cache:CachedMetadata|null,fields:readonly string[]):string{
 const fm:Record<string,unknown>=cache?.frontmatter??{};
 const values=Object.keys(fm).filter(k=>fields.includes(k)||/^bc[-_]/iu.test(k)).map(k=>[k,fm[k]]);
 const tags=cache?.tags?.map(t=>t.tag);
 return JSON.stringify([values,fm.tags,fm.tag,tags,values.some(([key])=>/^bc[-_]/iu.test(String(key)))?cache?.links:undefined]);
}

export class FileIndex {
 readonly rows=new Map<string,FileRow>();
 readonly positions=new Map<string,number>();
 sourceOrder=new Map<string,number>();
 readonly incoming=new Map<string,Set<string>>();
 readonly outgoing=new Map<string,Edge[]>();
 readonly backlinks=new Map<string,Set<string>>();
 readonly typed=new Map<string,Edge[]>();
 readonly known=new Set<string>();
 partial=0;
 constructor(private app:App){}
 *order(edges:Edge[]):Generator<void,Edge[]>{
  for(const edge of edges){
   const list=this.typed.get(edge.source)??[];list.push(edge);this.typed.set(edge.source,list);
   yield;
  }
  const ordered:Edge[]=[];
  for(const [path,list] of this.typed){
   const sorted=frontmatterOrder(list,{
    cache:source=>{const f=this.app.vault.getFileByPath(source);return f?this.app.metadataCache.getFileCache(f):null;},
    resolve:(link,source)=>this.app.metadataCache.getFirstLinkpathDest(link,source)?.path,
   });
   this.typed.set(path,sorted);
   for(const edge of sorted)ordered.push(edge);
   yield;
  }
  return ordered;
 }
 input(file:TFile,fields:readonly string[]){
  const metadata=this.app.metadataCache,cache=metadata.getFileCache(file),path=file.path;
  const relations=relationKey(cache,fields),fm:Record<string,unknown>=cache?.frontmatter??{};
  const input=JSON.stringify([file.basename,file.stat.mtime,file.stat.size,!!cache,Object.keys(fm),fm.aliases??fm.alias,fm.type,
   relations,cache?.links?.map(l=>[l.link,l.position.start.line]),cache?.frontmatterLinks?.map(l=>[l.link,l.key]),
   metadata.resolvedLinks[path],metadata.unresolvedLinks[path]]);
  return {input,cache,relations};
 }
 read(file:TFile,fields:readonly string[],inline?:string,source=this.input(file,fields)):FileRow{
  const path=file.path,metadata=this.app.metadataCache,{cache,relations,input}=source;
  const fm:Record<string,unknown>=cache?.frontmatter??{};
  const node:Concept={id:path,title:file.basename,aliases:strings(fm.aliases??fm.alias),tags:strings(fm.tags),
   type:typeof fm.type==='string'?fm.type:file.extension,exists:true,mtime:file.stat.mtime,size:file.stat.size,properties:Object.keys(fm)};
  const resolved=metadata.resolvedLinks[path],unresolved=metadata.unresolvedLinks[path];
  const partial=file.extension==='md'&&(!cache||(!resolved&&!unresolved));
  const targets=Object.keys(resolved??{}).filter(target=>(resolved![target]??0)>0);
  const links=readObsidianLinks({
   resolvedLinks:resolved?{[path]:resolved}:{},unresolvedLinks:unresolved?{[path]:unresolved}:{},
   cache:()=>cache,resolve:(link,source)=>metadata.getFirstLinkpathDest(link,source)?.path,
  },this.known,this.typed.get(path)??[]);
  const propertyLinks=additionalLinks(path,cache,this.typed.get(path)??[],link=>metadata.getFirstLinkpathDest(link,path)?.path);
  const display=JSON.stringify([propertyLinks,node.title,node.tags,relations,targets,resolved,links.unresolved,links.edges.map(e=>e.id),
   Object.entries(fm).filter(([key,value])=>key.startsWith('emergence-')||JSON.stringify(value)?.includes('#'))]);
  return {node,propertyLinks,...links,targets,partial,relations,inline,input,display,signature:JSON.stringify([node,propertyLinks,partial,links,resolved,relations])};
 }
 set(path:string,row:FileRow):void{
  const previous=this.rows.get(path);
  if(previous){
   this.partial-=Number(previous.partial);
   for(const edge of this.outgoing.get(path)??[])this.remove(this.incoming,edge.target,path);
   for(const target of previous.targets)this.remove(this.backlinks,target,path);
  }else this.positions.set(path,this.rows.size);
  this.partial+=Number(row.partial);
  this.rows.set(path,row);
  const edges=[...this.typed.get(path)??[],...row.edges];
  this.outgoing.set(path,edges);
  for(const edge of edges)this.add(this.incoming,edge.target,path);
  for(const target of row.targets)this.add(this.backlinks,target,path);
 }
 private add(map:Map<string,Set<string>>,target:string,path:string):void{
  const sources=map.get(target)??new Set();sources.add(path);map.set(target,sources);
 }
 private remove(map:Map<string,Set<string>>,target:string,path:string):void{
  const sources=map.get(target);sources?.delete(path);if(!sources?.size)map.delete(target);
 }
 *links(changes:Map<string,FileRow>):Generator<void,Pick<GraphSnapshot,'edges'|'unresolved'|'propertyLinks'|'propertyFields'>&{sourceOrder:Map<string,number>}>{
  const unresolved:GraphSnapshot['unresolved']=[],edges:Edge[]=[];
  // Preserve Obsidian's source order, which can differ from vault.getFiles().
  const sourceOrder=new Map<string,number>();
  for(const path of Object.keys(this.app.metadataCache.resolvedLinks)){
   sourceOrder.set(path,sourceOrder.size);
   const row=changes.get(path)??this.rows.get(path);
   if(row)for(const edge of row.edges)edges.push(edge);
   yield;
  }
  for(const path of Object.keys(this.app.metadataCache.unresolvedLinks)){
   const row=changes.get(path)??this.rows.get(path);
   if(row)for(const item of row.unresolved)unresolved.push(item);
   yield;
  }
  const propertyLinks:PropertyLink[]=[],fields=new Set<string>();
  for(const [path,previous] of this.rows){
   for(const link of (changes.get(path)??previous).propertyLinks){propertyLinks.push(link);fields.add(link.field);}
   yield;
  }
  return {edges,unresolved,sourceOrder,propertyLinks,propertyFields:[...fields].sort((a,b)=>a.localeCompare(b))};
 }
}
