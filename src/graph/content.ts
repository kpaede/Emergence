import type {GraphSnapshot,Settings} from '../types';
import {allRelations,type SynopsisRelation} from './synopsis-types';
import {displayFields} from './property-links';

export type GroupId=SynopsisRelation|'backlinks'|'tags';
export type BaseSource={kind:'base';mode:'file'|'inline';path:string;view:string;yaml:string;compact:boolean};
export type MarkdownSource={kind:'markdown';mode:'file'|'inline';path:string;fragment:string;text:string};
export type ContentSource=
 | {kind:'breadcrumbs'; group?:string; separate?:boolean}
 | {kind:'properties'}
 | {kind:'literature';group?:string;separate?:boolean}
 | BaseSource | MarkdownSource;
export type GroupSource=ContentSource|{kind:'links'|'tags'|'backlinks'|'legacy'};
export type Creatable='breadcrumbs'|'properties'|'base'|'markdown';

export function newSource(kind:Creatable):ContentSource{
 if(kind==='base')return {kind,mode:'file',path:'',view:'',yaml:'views:\n  - type: table\n    name: Table\n    limit: 20',compact:false};
 if(kind==='markdown')return {kind,mode:'inline',path:'',fragment:'',text:''};
 return {kind};
}
export function groupIds(s:Settings):GroupId[]{return [...allRelations(s),'backlinks','tags'];}
export function listOnly(s:Settings,id:GroupId):boolean{
 if(id==='backlinks'||id==='tags')return true;
 const kind=s.synopsis?.sources?.[id]?.kind;
 return kind==='base'||kind==='markdown';
}

/** Read the old field maps in place. In particular never guess the missing
 * half of a mixed mapping when a provider is temporarily unavailable. */
export function sourceFor(s:Settings,g:GraphSnapshot,id:GroupId):GroupSource{
 if(id==='backlinks'||id==='tags'||id==='links')return {kind:id};
 const source=s.synopsis?.sources?.[id];
 if(source)return source;
 if(id==='literature')return {kind:id};
 const fields=s.synopsis?.fields?.[id]??[];
 if(fields.some(f=>!g.fields.includes(f))){
  if(id.startsWith('custom-')&&fields.every(f=>!g.fields.includes(f)&&g.propertyFields?.includes(f)))return {kind:'properties'};
  return {kind:'legacy'};
 }
 return {kind:'breadcrumbs'};
}
export function configuredFields(s:Settings,g:GraphSnapshot,id:SynopsisRelation):string[]|undefined{
 const source=sourceFor(s,g,id);
 if(source.kind==='base'||source.kind==='markdown'||id==='links')return [];
 if('group' in source&&source.group!==undefined)return g.groups.find(group=>group.label===source.group)?.fields??[];
 return s.synopsis?.fields?.[id];
}
export function choicesFor(s:Settings,g:GraphSnapshot,id:SynopsisRelation):string[]{
 const source=sourceFor(s,g,id);
 if(source.kind==='properties')return (g.propertyFields??[]).filter(f=>!g.fields.includes(f));
 if(source.kind==='legacy'||source.kind==='literature')return displayFields(g);
 return g.fields;
}
export function validSources(settings:Settings):boolean{
 const syn=settings.synopsis;
 if(!syn)return true;
 const ids=new Set<string>(groupIds(settings));
 if(syn.visible!==undefined&&(!syn.visible||typeof syn.visible!=='object'||Array.isArray(syn.visible)||
  Object.entries(syn.visible).some(([key,value])=>!ids.has(key)||typeof value!=='boolean')))return false;
 if(syn.sources===undefined)return true;
 if(!syn.sources||typeof syn.sources!=='object'||Array.isArray(syn.sources))return false;
 return Object.entries(syn.sources).every(([key,source])=>{
  if(!source||!ids.has(key)||['tags','backlinks','links'].includes(key))return false;
  const id=key as SynopsisRelation;
  const position=syn.placements?.[id]?.position;
  if((id==='literature')!==(source.kind==='literature'))return false;
  if(source.kind==='breadcrumbs'||source.kind==='literature')return (source.group===undefined||typeof source.group==='string')&&
   (source.separate===undefined||typeof source.separate==='boolean');
  if(!key.startsWith('custom-'))return false;
  if(source.kind==='properties')return true;
  if(position&&position!=='list'&&position!=='hidden')return false;
  if(!['inline','file'].includes(source.mode)||typeof source.path!=='string')return false;
  if(source.kind==='base')return typeof source.compact==='boolean'&&typeof source.view==='string'&&typeof source.yaml==='string';
  return source.kind==='markdown'&&typeof source.fragment==='string'&&typeof source.text==='string';
 });
}
