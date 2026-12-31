import type {Workspace,WorkspaceLeaf} from 'obsidian';
import {t} from '../i18n';
import type {HomeSettings} from './model';

export const HOME='emergence-home';
type Options=Pick<HomeSettings,'enabled'|'openOnStartup'>;

/** A single flight for restored tabs, cold startup and the command palette. */
export class HomeActivation {
 private opening?:Promise<void>;
 private handled=false;
 private disposed=false;
 private manual=false;
 private navigated=false;
 private target?:WorkspaceLeaf;
 private stopWatching?:()=>void;
 constructor(private workspace:Workspace,private settings:()=>Options|undefined,private mounted:(leaf:WorkspaceLeaf)=>boolean){}
 dispose(){
  this.disposed=true;this.stopWatching?.();
 }
 startup(coldLayout:boolean):Promise<void>{
  if(this.handled)return Promise.resolve();
  this.handled=true;
  if(!coldLayout||!this.settings()?.openOnStartup)return Promise.resolve();
  return this.activate(false);
 }
 open():Promise<void>{return this.activate(true);}
 private activate(manual:boolean):Promise<void>{
  if(this.disposed||!this.settings()?.enabled)return Promise.resolve();
  if(manual)this.manual=true;
  if(!this.opening){
   if(!manual)this.watch();
   // Publish the promise before workspace callbacks can re-enter this service.
   this.opening=Promise.resolve().then(()=>this.load()).finally(()=>{
    this.stopWatching?.();this.target=undefined;this.manual=false;this.opening=undefined;
   });
  }
  return this.opening;
 }
 private watch(){
  const w=this.workspace;
  const active=w.on('active-leaf-change',next=>{if(next&&next!==this.target)this.navigated=true;});
  const file=w.on('file-open',next=>{if(next)this.navigated=true;});
  this.stopWatching=()=>{w.offref(active);w.offref(file);this.stopWatching=undefined;};
 }
 private central(){
  const w=this.workspace,homes=new Set(w.getLeavesOfType(HOME)),leaves:WorkspaceLeaf[]=[];
  w.iterateRootLeaves(leaf=>{if(homes.has(leaf)&&leaf.getRoot()===w.rootSplit)leaves.push(leaf);});
  return leaves;
 }
 private async load(){
  const w=this.workspace;
  const valid=()=>!this.disposed&&this.settings()?.enabled&&(this.manual||!this.navigated&&this.settings()?.openOnStartup);
  if(!valid())return;
  const homes=this.central(),recent=w.getMostRecentLeaf(w.rootSplit);
  const existing=recent&&homes.includes(recent)?recent:homes.find(l=>l.view.containerEl.isShown())??homes[0];
  const leaf=this.target=existing??w.getLeaf('tab');
  // Create in the background on startup. Only focus after the navigation guard passes.
  if(!existing)await leaf.setViewState({type:HOME,active:this.manual});
  if(!valid()||!this.central().includes(leaf))return;
  if(leaf.isDeferred){
   await leaf.loadIfDeferred();
   if(!valid()||!this.central().includes(leaf))return;
  }
  await w.revealLeaf(leaf);
  if(!valid()||!this.central().includes(leaf))return;
  if(!this.mounted(leaf))throw new Error(t('settings.viewUnavailable',{view:t('home.title')}));
  w.setActiveLeaf(leaf,{focus:true});
 }
}
