import type {App} from 'obsidian';
import type {ChangeDesc,Text} from '@codemirror/state';
import {t} from '../i18n';
import {renamedPath} from '../graph/rename';
import {CharacterCountCache} from './character-count';
import {validCharacterTarget} from './character-target';
import {sourceHeadings} from './headings';
import {mapAnchors} from './live';
import type {CompanionDocument,OutlineRules} from './model';
import {liveOutline} from './native-outline';
import {navigationOutline,outlineRules} from './outline-rules';
import {readNote,validPath} from './repository';

interface OutlinePreference {path:string;rules:OutlineRules;target?:number}
interface OutlineRuntime {
 document?:CompanionDocument;revision:number;anchors:Map<string,number>;anchorSource?:string;
 anchorDoc?:Text;liveDoc?:Text;outlineDirty:boolean;countCache:CharacterCountCache;timer?:number;
}
/** Ordinary notes have navigation state only. They never enter companion storage or its write queue. */
export class StandaloneOutlines {
 private preferences=new Map<string,OutlinePreference>();private runtimes=new Map<string,OutlineRuntime>();private disposed=false;
 constructor(private app:App,saved:unknown,private defaults:()=>{rules:OutlineRules;target?:number},private changed:()=>void,private save:()=>void){
  if(Array.isArray(saved))for(const value of saved){
   if(!value||typeof value!=='object')continue;const item=value as Partial<OutlinePreference>;
   if(!validPath(item.path)||item.target!==undefined&&!validCharacterTarget(item.target))continue;
   try{this.preferences.set(item.path,{path:item.path,rules:outlineRules(item.rules),target:item.target});}catch{/* Ignore invalid saved preferences. */}
  }
 }
 snapshot():OutlinePreference[]{return structuredClone([...this.preferences.values()]);}
 get(path:string):OutlineRuntime|undefined{return this.runtimes.get(path);}
 private preference(path:string):OutlinePreference{
  let value=this.preferences.get(path);if(!value){const defaults=this.defaults();value={path,rules:structuredClone(defaults.rules),target:defaults.target};this.preferences.set(path,value);this.save();}return value;
 }
 target(path:string):number|undefined{return this.preference(path).target;}
 setTarget(path:string,target:number|undefined):void{
  if(target!==undefined&&!validCharacterTarget(target))throw new Error(t('companion.invalidCharacterTarget'));
  this.preference(path).target=target;const runtime=this.get(path);if(runtime?.document)runtime.document.targetCharacters=target;this.save();this.changed();
 }
 setRules(path:string,rules:OutlineRules):void{this.preference(path).rules=outlineRules(rules);this.invalidate(path);this.save();}
 invalidate(path:string):void{
  const runtime=this.get(path);if(!runtime||this.disposed)return;runtime.revision++;runtime.outlineDirty=true;
  if(runtime.timer!==undefined)window.clearTimeout(runtime.timer);
  runtime.timer=window.setTimeout(()=>{runtime.timer=undefined;if(!this.disposed)this.changed();},180);
 }
 async read(path:string):Promise<CompanionDocument>{
  if(this.disposed)throw new Error(t('companion.closed'));
  let runtime=this.get(path);if(!runtime){runtime={revision:0,anchors:new Map(),outlineDirty:true,countCache:new CharacterCountCache()};this.runtimes.set(path,runtime);}
  const revision=runtime.revision,source=await readNote(this.app,path,true);
  if(this.disposed)throw new Error(t('companion.closed'));
  if(revision!==runtime.revision)return this.read(path);
  if(runtime.document&&!runtime.outlineDirty&&runtime.anchorSource===source)return structuredClone(runtime.document);
  const preference=this.preference(path),headings=liveOutline(this.app,path,source)??sourceHeadings(source);
  const document:CompanionDocument={id:'outline:'+path,source:path,preamble:'',newline:'\n',original:'',header:'',outlineOnly:true,outlineRules:structuredClone(preference.rules),targetCharacters:preference.target,sections:headings.map((heading,index)=>({id:'heading-'+index,title:heading.title,level:heading.level,state:'linked',raw:'',base:{...heading,index}}))};
  document.outline=navigationOutline(document,headings);runtime.document=document;runtime.anchorSource=source;
  if(runtime.liveDoc?.toString()!==source)runtime.liveDoc=undefined;runtime.anchorDoc=runtime.liveDoc;
  runtime.anchors=new Map(document.outline.map(heading=>[heading.key,heading.from]));runtime.outlineDirty=false;
  return structuredClone(document);
 }
 live(path:string,before:Text,after:Text,changes:ChangeDesc,structural:boolean):void{
  const runtime=this.get(path);if(!runtime)return;
  runtime.countCache.update(before,after,changes);mapAnchors(runtime.anchors,changes);runtime.anchorDoc=after;runtime.liveDoc=after;
  if(structural)this.invalidate(path);
 }
 rename(oldPath:string,newPath:string):[string,string][]{
  const moved:[string,string][]=[];
  for(const [path,value]of [...this.preferences]){const next=renamedPath(path,oldPath,newPath);if(next===path)continue;this.preferences.delete(path);this.preferences.set(next,{...value,path:next});}
  for(const [path,runtime]of [...this.runtimes]){const next=renamedPath(path,oldPath,newPath);if(next===path)continue;if(runtime.timer!==undefined)window.clearTimeout(runtime.timer);this.runtimes.delete(path);moved.push([path,next]);runtime.document=undefined;runtime.revision++;this.runtimes.set(next,runtime);}
  this.save();return moved;
 }
 delete(path:string):void{
  for(const [key,runtime]of this.runtimes)if(key===path||key.startsWith(path+'/')){if(runtime.timer!==undefined)window.clearTimeout(runtime.timer);this.runtimes.delete(key);}
  for(const key of this.preferences.keys())if(key===path||key.startsWith(path+'/'))this.preferences.delete(key);
  this.save();
 }
 close():void{this.disposed=true;for(const runtime of this.runtimes.values())if(runtime.timer!==undefined)window.clearTimeout(runtime.timer);this.runtimes.clear();}
}
