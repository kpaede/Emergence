import {getFrontMatterInfo,parseYaml,type App,type EventRef,type TFile} from 'obsidian';
import {canonical} from './collections';
import {t} from '../i18n';
import type EmergencePlugin from '../main';

interface Result {file:TFile;content:string}
interface TemplateEvents {
 on(name:'templater:new-note-from-template',run:(result:Result)=>void):EventRef;
}
const created=new WeakMap<TFile,{tag:string;time:number}>();
export function trackNewNote(file:TFile,tag:string){created.set(file,{tag:tag.replace(/^#/u,''),time:Date.now()});}
export function withTag(value:unknown,tag:string):string[]|undefined{
 const tags:unknown[]=Array.isArray(value)?value:typeof value==='string'?value.split(',').map(s=>s.trim()).filter(Boolean):value==null?[]:[value];
 if(!tags.every((v):v is string=>typeof v==='string'))throw new Error(t('home.invalid'));
 if(tags.some(item=>canonical(item)===canonical(tag)))return;
 return [...tags,tag];
}
async function checkFolderTemplate(app:App,file:TFile,tag:string,content:string){
 const header=getFrontMatterInfo(content);
 const data:unknown=header.exists?parseYaml(header.frontmatter):null;
 if(data&&typeof data==='object'&&'tags' in data&&!withTag(data.tags,tag))return;
 await app.fileManager.processFrontMatter(file,(frontmatter:Record<string,unknown>)=>{
  const result=withTag(frontmatter.tags,tag);if(result)frontmatter.tags=result;
 });
}
// Templater 2.26 emits this after merging a folder template, including any rename.
export function registerFolderTemplates(plugin:EmergencePlugin){
 const workspace=plugin.app.workspace as unknown as TemplateEvents;
 plugin.registerEvent(workspace.on('templater:new-note-from-template',({file,content})=>{
  const pending=created.get(file);created.delete(file);
  if(!pending||Date.now()-pending.time>120000||typeof content!=='string')return;
  void plugin.controller.run(()=>checkFolderTemplate(plugin.app,file,pending.tag,content));
 }));
}
