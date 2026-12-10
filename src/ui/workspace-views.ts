import {registerWorkspaceIcons} from './workspace-icons';
import type {Plugin,WorkspaceLeaf} from 'obsidian';
import type {EmergenceController} from '../controller';
import type {MermaidLibrary} from '../mermaid/library';
import type {TetradStore} from '../tetrad/patterns';
import type {CompanionService} from '../companion/service';
import {featureEnabled,featureForTab} from '../features';
import {assert} from '../util';
import {t} from '../i18n';
import {localizedCommand} from '../i18n/commands';
import type {Tab} from './panel';
import {EmergenceView} from './view';
import {LEGACY_VIEW_TYPE,workspaceTabs,workspaceViewType,openingWorkspaceTabs,workspaceLabel,workspaceIcon} from './workspace-model';
import {newViewSession,type ViewSession} from './view-session';

/** Obsidian owns tab groups and layout persistence; keep only lightweight closed-editor sessions. */
export class WorkspaceViews {
 private sessions=new Map<Tab,ViewSession>();
 private opening=new Map<Tab,Promise<EmergenceView|undefined>>();
 constructor(private plugin:Plugin,private controller:EmergenceController,private mermaid:MermaidLibrary,private argdown:MermaidLibrary,private tetrad:TetradStore,private companion:CompanionService){}
 register():void{
  registerWorkspaceIcons(this.plugin);
  for(const tab of workspaceTabs)this.plugin.registerView(workspaceViewType(tab),leaf=>this.create(leaf,tab));
  this.plugin.registerView(LEGACY_VIEW_TYPE,leaf=>this.create(leaf,'graph',LEGACY_VIEW_TYPE));
  // Keep released command IDs; the other entry points already belong to their feature modules.
  for(const tab of ['graph','analysis','search'] as const)localizedCommand(this.plugin,tab==='graph'?'settings.openGraph':tab==='analysis'?'settings.openAgency':'settings.openSearch',{
   id:tab==='analysis'?'open-agency':'open-'+tab,
   checkCallback:checking=>{if(!featureEnabled(this.controller.settings(),featureForTab(tab)))return false;if(!checking)void this.controller.run(()=>this.open(tab));return true;},
  });
 }
 private create(leaf:WorkspaceLeaf,tab:Tab,type=workspaceViewType(tab)):EmergenceView{
  const session=this.session(tab);
  // Obsidian calls these virtual methods inside ItemView's constructor, before instance fields exist.
  class NativeView extends EmergenceView {
   getViewType():string{return type;}getDisplayText():string{return workspaceLabel(tab);}getIcon():string{return workspaceIcon(tab);}
   getState():Record<string,unknown>{return {tab};}
  }
  return new NativeView(leaf,this.controller,this.mermaid,this.argdown,this.tetrad,this.companion,{tab,type,session,navigate:next=>this.open(next)});
 }
 session(tab:Tab):ViewSession{let session=this.sessions.get(tab);if(!session){session=newViewSession();this.sessions.set(tab,session);}return session;}
 views():EmergenceView[]{return [LEGACY_VIEW_TYPE,...workspaceTabs.map(workspaceViewType)].flatMap(type=>this.plugin.app.workspace.getLeavesOfType(type)).map(leaf=>leaf.view).filter((view):view is EmergenceView=>view instanceof EmergenceView);}
 async migrate():Promise<void>{
  for(const leaf of this.plugin.app.workspace.getLeavesOfType(LEGACY_VIEW_TYPE)){if(this.plugin.app.workspace.getLeavesOfType(workspaceViewType('graph')).length)leaf.detach();else await leaf.setViewState({type:workspaceViewType('graph'),active:false});}
 }
 async open(tab?:Tab):Promise<EmergenceView|undefined>{
  this.controller.captureActive();
  const tabs=tab?[tab]:openingWorkspaceTabs(this.controller.settings());
  assert(tabs.length,t('settings.noOpeningViews'));
  let first:EmergenceView|undefined;
  for(const id of tabs){assert(featureEnabled(this.controller.settings(),featureForTab(id)),t('settings.featureDisabled'));const view=await this.ensure(id);first??=view;}
  if(first)await this.plugin.app.workspace.revealLeaf(first.leaf);
  return first;
 }
 private ensure(tab:Tab):Promise<EmergenceView|undefined>{
  const pending=this.opening.get(tab);if(pending)return pending;
  const operation=this.load(tab).finally(()=>{if(this.opening.get(tab)===operation)this.opening.delete(tab);});
  this.opening.set(tab,operation);return operation;
 }
 private async load(tab:Tab):Promise<EmergenceView|undefined>{
  const workspace=this.plugin.app.workspace,type=workspaceViewType(tab);
  let leaf=workspace.getLeavesOfType(type)[0];
  if(!leaf){leaf=workspace.getRightLeaf(false)??undefined;assert(leaf,t('settings.viewUnavailable',{view:workspaceLabel(tab)}));await leaf.setViewState({type,active:false});}
  await leaf.loadIfDeferred();assert(leaf.view instanceof EmergenceView,t('settings.viewUnavailable',{view:workspaceLabel(tab)}));return leaf.view;
 }
}
