import {trackNewNote} from './folder-templates';
import {Notice,normalizePath,stringifyYaml,TFile,type App,type TFolder,type PaneType} from 'obsidian';
import {featureEnabled} from '../features';
import {t} from '../i18n';
import type EmergencePlugin from '../main';
import {notePath,validTag,type QuickAction} from './model';

interface NavigatorApi {
 getVersion():string; isStorageReady():boolean;
 navigation:{reveal(file:TFile):Promise<boolean>;navigateToTag(tag:string):Promise<boolean>};
}
interface Templater {
 create_new_note_from_template(file:TFile,folder:TFolder,name:undefined,open:boolean):Promise<TFile|undefined>;
}
// The registry is exposed by the two installed plugins, not by Obsidian's public types.
function plugins(app:App){
 return (app as App&{plugins?:{plugins?:{
  'notebook-navigator'?:{api?:NavigatorApi};
  'templater-obsidian'?:{templater?:Templater};
 }}}).plugins?.plugins;
}
export async function reveal(app:App,target:TFile|string):Promise<boolean>{
 try{
  const api=plugins(app)?.['notebook-navigator']?.api;
  if(api?.getVersion?.().startsWith('2.')&&api.isStorageReady()){
   const shown=typeof target==='string'?await api.navigation.navigateToTag(target):await api.navigation.reveal(target);
   if(shown)return true;
  }
 }catch{/* Opening Markdown still works when the navigator is unavailable. */}
 new Notice(t('home.navigatorFailed'));return false;
}
export async function openNote(app:App,file:TFile,newLeaf:PaneType|boolean=false):Promise<void>{
 const w=app.workspace;
 const existing=!newLeaf&&w.getLeavesOfType('markdown').find(l=>l.getRoot()===w.rootSplit&&l.getViewState().state?.file===file.path);
 const leaf=existing||w.getLeaf(newLeaf||'tab');
 if(!existing)await leaf.openFile(file,{active:true});
 await w.revealLeaf(leaf);
 await reveal(app,file);
 w.setActiveLeaf(leaf,{focus:true});
}
export function markdown(app:App,path:string):TFile{
 const file=app.vault.getFileByPath(path);
 if(!file||file.extension!=='md')throw new Error(t('home.missing'));
 return file;
}
export async function portal(plugin:EmergencePlugin,path:string,newLeaf:PaneType|boolean=false):Promise<void>{
 if(!featureEnabled(plugin.settings,'graph'))throw new Error(t('home.noGraph'));
 const file=markdown(plugin.app,path);
 await openNote(plugin.app,file,newLeaf);
 const view=await plugin.workspaces.open('graph');
 if(!view?.exploreGraphNote(file.path))throw new Error(t('home.noGraph'));
 if(view.leaf.getRoot()!==plugin.app.workspace.rightSplit)new Notice(t('home.graphPosition'));
}
function folderAt(app:App,path:string|null){
 const folder=path===''?app.vault.getRoot():path&&app.vault.getFolderByPath(path);
 if(!folder)throw new Error(t('home.folderMissing'));
 return folder;
}
export async function template(app:App,action:QuickAction,newLeaf:PaneType|boolean=false):Promise<void>{
 const engine=plugins(app)?.['templater-obsidian']?.templater;
 if(typeof engine?.create_new_note_from_template!=='function')throw new Error(t('home.noTemplate'));
 const file=markdown(app,action.templatePath),folder=folderAt(app,action.folder);
 // Templater 2.26 uses getLeaf(false) for open=true, which can replace Home.
 const result=await engine.create_new_note_from_template(file,folder,undefined,false);
 if(!(result instanceof TFile))throw new Error(t('home.aborted'));
 await openNote(app,markdown(app,result.path),newLeaf);
}
export async function createNote(app:App,folder:string,title:string,tag?:string):Promise<TFile>{
 folderAt(app,folder);
 const path=normalizePath(notePath(folder,title));
 if(app.vault.getAbstractFileByPath(path))throw new Error(t('home.exists'));
 if(tag!==undefined&&!validTag(tag))throw new Error(t('home.invalid'));
 const yaml=tag?stringifyYaml({tags:[tag.replace(/^#/u,'')]}).trimEnd():'';
 const file=await app.vault.create(path,yaml?'---\n'+yaml+'\n---\n':'');
 if(tag)trackNewNote(file,tag);
 return file;
}
