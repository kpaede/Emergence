import {getAllTags,type App,type TFile} from 'obsidian';
import {locale} from '../i18n';
import type {Collection} from './model';

export const canonical=(tag:string)=>tag.trim().replace(/^#/u,'').normalize('NFC').toLowerCase();
export function includesFolder(c:Collection,folder:string){
 const within=(path:string)=>!path||folder===path||folder.startsWith(path+'/');
 return (!c.includeFolders.length||c.includeFolders.some(within))&&!c.excludeFolders.some(within);
}
export class TagIndex {
 private tags=new Map<string,Set<TFile>>();
 private reverse=new Map<TFile,string[]>();
 private names=new Map<string,string>();
 private pending=new Set<TFile>();
 constructor(private app:App){}
 start():void{for(const file of this.app.vault.getMarkdownFiles())this.update(file);}
 get choices():string[]{return [...this.names.values()].sort();}
 remove(file:TFile):void{
  this.pending.delete(file);
  for(const tag of this.reverse.get(file)??[]){
   const files=this.tags.get(tag);files?.delete(file);
   if(!files?.size){this.tags.delete(tag);this.names.delete(tag);}
  }
  this.reverse.delete(file);
 }
 resolve():void{for(const file of [...this.pending])this.update(file);}
 update(file:TFile):void{
  if(file.extension!=='md'){this.remove(file);return;}
  const cache=this.app.metadataCache.getFileCache(file);
  if(!cache){this.pending.add(file);return;}
  this.replace(file,getAllTags(cache)??[]);
 }
 replace(file:TFile,tags:string[]):void{
  this.remove(file);
  const keys=new Set<string>();
  for(const tag of tags){
   const key=canonical(tag);keys.add(key);
   let files=this.tags.get(key);
   if(!files){files=new Set();this.tags.set(key,files);this.names.set(key,tag);}
   files.add(file);
  }
  if(keys.size)this.reverse.set(file,[...keys]);
 }
 select(c:Collection):TFile[]{
  const key=canonical(c.tag),files=new Set(this.tags.get(key));
  if(!key)return [];
  if(c.includeNestedTags)for(const [tag,items] of this.tags)if(tag.startsWith(key+'/'))for(const file of items)files.add(file);
  const collator=new Intl.Collator(locale(),{numeric:true});
  return [...files].filter(file=>includesFolder(c,file.path.slice(0,Math.max(0,file.path.lastIndexOf('/'))))).sort((a,b)=>(c.sort==='title-asc'?collator.compare(a.basename,b.basename):c.sort==='created-desc'?b.stat.ctime-a.stat.ctime:b.stat.mtime-a.stat.mtime)||collator.compare(a.path,b.path));
 }
}
export function recent(app:App,limit=5):TFile[]{
 return [...new Set(app.workspace.getLastOpenFiles())].map(path=>app.vault.getFileByPath(path)).filter((file):file is TFile=>file?.extension==='md').slice(0,limit);
}
