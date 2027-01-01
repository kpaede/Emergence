import {setIcon,Component,ItemView,Keymap,Menu,TFile,type WorkspaceLeaf} from 'obsidian';
import {locale,t} from '../i18n';
import {featureEnabled} from '../features';
import type EmergencePlugin from '../main';
import {iconAction,emptyState,sectionHeader} from './controls';
import {button} from '../ui/helpers';
import {recent,TagIndex} from './collections';
import {actionName,collectionName,portalName} from './model';
import {openNote,portal,reveal} from './navigation';
import {addToCollection,useTemplate} from './note-actions';
import {progress} from './progress';
import {folders,configure,NameModal,Picker,type Page} from './settings';
import {Scratch} from './scratch';
import {createScratch} from './new-scratch';
import {Widgets} from './widgets';

import {HOME} from './activation';
export class HomeView extends ItemView {
 private dashboard?:Dashboard;
 constructor(leaf:WorkspaceLeaf,private plugin:EmergencePlugin){super(leaf);}
 getIcon(){return 'house';}
 getDisplayText(){return t('home.title');}
 getViewType(){return HOME;}
 async onOpen(){
  this.contentEl.addClass('em-home');
  await this.refresh();
 }
 async refresh(){
  if(!this.plugin.settings.home?.enabled){
   await this.onClose();
   this.contentEl.setText(t('home.off'));
   button(this.contentEl,t('home.configure'),()=>configure(this.plugin));return;
  }
  if(!this.dashboard){
   this.contentEl.empty();
   this.dashboard=this.addChild(new Dashboard(this.plugin,this.contentEl));
  }
  await this.dashboard.render();
 }
 async onClose(){
  const dashboard=this.dashboard;this.dashboard=undefined;
  if(dashboard){await dashboard.finish();this.removeChild(dashboard);}
  this.contentEl.empty();
 }
}
class Dashboard extends Component {
 private index:TagIndex;
 private timer?:number;
 private widgets?:Widgets;
 private widgetKey='';
 private areasPending=false;
 private recentPending=false;
 private scratch?:Scratch;
 private creatingScratch=false;
 private focusScratch?:TFile;
 private top:HTMLElement;private cards:HTMLElement;private actions:HTMLElement;
 private links:HTMLElement;private pad:HTMLElement;
 private todo:HTMLElement;private read:HTMLElement;private recent:HTMLElement;
 private visible=false;
 private indexed=false;
 private closed=false;
 private revision=0;
 private setup=(page:Page)=>configure(this.plugin,page);
 private get h(){return this.plugin.settings.home!;}
 private run=(action:()=>unknown)=>{void this.plugin.controller.run(action);};
 constructor(private plugin:EmergencePlugin,private host:HTMLElement){
  super();
  const app=plugin.app;
  this.index=new TagIndex(app);
  const page=host.createDiv({cls:'em-home-page'});
  this.top=page.createEl('section',{cls:'em-home-schedule'});
  this.cards=page.createEl('section');
  const middle=page.createDiv({cls:'em-home-middle'});
  const left=middle.createDiv({cls:'em-home-tools'});
  this.actions=left.createEl('section',{cls:'em-home-new'});
  this.links=left.createEl('section',{cls:'em-home-portals'});
  this.pad=middle.createEl('section',{cls:'em-home-pad'});
  const bottom=page.createDiv({cls:'em-home-bottom'});
  this.todo=bottom.createEl('section');this.read=bottom.createEl('section');this.recent=bottom.createEl('section');
  app.workspace.onLayoutReady(()=>{
   if(this.closed)return;
   const win=host.ownerDocument.win;
   let files:TFile[]|undefined,offset=0;
   const chunk=()=>{
    if(this.closed)return;
    files??=app.vault.getMarkdownFiles();
    const end=Math.min(files.length,offset+500);
    for(;offset<end;offset++){
     const file=files[offset]!;
     if(app.vault.getFileByPath(file.path)===file)this.index.update(file);
    }
    if(offset<files.length)frame=win.requestAnimationFrame(chunk);
    else{files=undefined;this.indexed=true;this.schedule();}
   };
   let frame=win.requestAnimationFrame(chunk);
   this.register(()=>win.cancelAnimationFrame(frame));
  });
  const update=(file:TFile)=>{this.index.update(file);this.schedule();};
  const remove=(file:TFile)=>{this.index.remove(file);this.schedule();};
  this.registerEvent(app.metadataCache.on('changed',update));
  this.registerEvent(app.metadataCache.on('deleted',remove));
  this.registerEvent(app.metadataCache.on('resolved',()=>{this.index.resolve();this.schedule();}));
  this.registerEvent(app.vault.on('create',file=>{
   if(file instanceof TFile)update(file);
   if(file.path===this.h.scratchPath&&!this.scratch)this.run(()=>this.render());
  }));
  this.registerEvent(app.vault.on('delete',file=>{
   if(file instanceof TFile)remove(file);
   if(this.scratch?.file===file)this.run(()=>this.render());
   this.showRecent();
  }));
  this.registerEvent(app.vault.on('rename',file=>{
   if(file instanceof TFile)update(file);else this.schedule();
   this.showRecent();
  }));
  // A file event while navigating by keyboard must not leave the list stale.
  this.registerDomEvent(this.cards,'focusout',()=>{if(this.areasPending)this.schedule();});
  this.registerDomEvent(this.recent,'focusout',()=>{if(this.recentPending)queueMicrotask(()=>{if(!this.closed)this.showRecent();});});
  this.registerEvent(app.workspace.on('file-open',()=>this.showRecent()));
  this.registerEvent(app.workspace.on('active-leaf-change',()=>this.visibility()));
  this.registerEvent(app.workspace.on('layout-change',()=>this.visibility()));
  this.registerDomEvent(host.ownerDocument,'visibilitychange',()=>this.visibility());
  this.registerDomEvent(host.ownerDocument.win,'focus',()=>this.widgets?.refresh());
  const observer=new IntersectionObserver(()=>this.visibility());observer.observe(host);
  this.register(()=>{this.closed=true;observer.disconnect();window.clearTimeout(this.timer);});
  this.register(plugin.companionService.subscribeSourceSizes(()=>this.schedule()));
  this.register(plugin.companionService.subscribe(()=>this.schedule()));
 }
 private visibility(){
  const show=this.host.isShown()&&!this.host.ownerDocument.hidden;
  if(this.visible===show)return;
  this.visible=show;this.widgets?.visible(show);
  if(show){this.showRecent();this.schedule();}
  else void this.scratch?.save();
 }
 private schedule(){
  if(!this.visible||this.timer!==undefined)return;
  this.timer=window.setTimeout(()=>{this.timer=undefined;if(!this.closed&&this.visible)this.areas();},160);
 }
 async render(){
  const rev=++this.revision;
  const file=this.h.scratchPath?this.plugin.app.vault.getFileByPath(this.h.scratchPath):null;
  if(this.scratch&&(this.scratch.file!==file||this.scratch.closing)){
   const old=this.scratch;await old.finish();if(this.closed||rev!==this.revision)return;
   this.removeChild(old);this.scratch=undefined;
  }
  this.pad.setCssProps({'--em-scratch-lines':String(this.h.scratchLines)});
  if(this.scratch)this.scratch.refreshLabels();
  else{
   this.pad.empty();
   if(file?.extension==='md'){
    this.scratch=this.addChild(new Scratch(this.plugin.app,this.pad,file,header=>this.scratchAction(header,true),file===this.focusScratch));
    this.focusScratch=undefined;
   }
   else{
    sectionHeader(this.pad,t('home.scratch'));
    if(!this.h.scratchPath)emptyState(this.pad,t('home.scratchHint'));
    if(this.h.scratchPath)this.pad.createDiv({cls:'em-home-muted',text:t('home.missing')});
    button(this.pad,t('home.choose'),()=>this.setup('scratch'));
    this.scratchAction(this.pad,false);
   }
  }
  const key=JSON.stringify([locale(),this.h.todo,this.h.schedule,this.h.read]);
  if(!this.widgets||key!==this.widgetKey){
   if(this.widgets)this.removeChild(this.widgets);
   this.top.empty();this.todo.empty();this.read.empty();
   this.widgets=this.addChild(new Widgets(this.plugin.app,this.h,this.top,this.todo,this.read,this.setup));
   this.widgetKey=key;
  }
  this.visibility();this.widgets.visible(this.visible);
  this.areas();this.showRecent();this.portals();this.quick();
 }
 private scratchAction(host:HTMLElement,compact:boolean){
  const app=this.plugin.app,create=()=>this.run(()=>this.newScratch());
  const control=compact?iconAction(host,'file-plus',t('home.new'),create):button(host,t('home.new'),create);
  control.oncontextmenu=event=>{
   event.preventDefault();
   const menu=new Menu();
   menu.addItem(item=>item.setTitle(t('home.namedScratch')).setIcon('folder-plus').onClick(()=>{
    new Picker(app,folders(app),folder=>new NameModal(app,folder,name=>this.newScratch({folder,name})).open()).open();
   }));
   menu.showAtMouseEvent(event);
  };
  return control;
 }
 private async newScratch(custom?:{folder:string;name:string}){
  if(this.closed||this.creatingScratch)return;
  this.creatingScratch=true;
  try{
   await this.scratch?.beforeSwitch();
   if(this.closed)return;
   const settings=this.h,previous=settings.scratchPath;
   const note=await createScratch(this.plugin.app,this.scratch?.file.path??'',custom);
   if(this.h!==settings||settings.scratchPath!==previous)throw new Error(t('home.changed'));
   settings.scratchPath=note.path;
   try{await this.plugin.saveSettings();}
   catch(error){if(settings.scratchPath===note.path)settings.scratchPath=previous;throw error;}
   this.focusScratch=note;
   this.plugin.home.refresh();
  }finally{this.creatingScratch=false;}
 }
 private showRecent(){
  this.recentPending=this.recent.contains(this.host.ownerDocument.activeElement);
  if(this.recentPending)return;
  this.recent.empty();
  sectionHeader(this.recent,t('home.recent'));
  const files=recent(this.plugin.app,this.h.recentLimit);
  if(!files.length)emptyState(this.recent,t('home.recentEmpty'));
  for(const file of files)this.row(this.recent,file,false);
 }
 private row(parent:HTMLElement,file:TFile,meter:boolean){
  const row=parent.createDiv({cls:'em-home-row'});
  const open=row.createEl('button',{cls:'em-home-item',attr:{'aria-label':file.path}});
  open.setText(file.basename);open.title=file.path;
  open.onclick=e=>this.run(()=>openNote(this.plugin.app,file,Keymap.isModEvent(e)));
  if(meter)void progress(this.plugin,file.path,row).catch(()=>{ /* A moved or conflicting file has no reliable count. */ });
  if(!featureEnabled(this.plugin.settings,'graph'))return;
  const explore=(newLeaf=false)=>this.run(()=>portal(this.plugin,file.path,newLeaf));
  open.oncontextmenu=e=>{
   e.preventDefault();const menu=new Menu();
   menu.addItem(i=>i.setTitle(t('home.explore')).setIcon('network').onClick(()=>explore()));menu.showAtMouseEvent(e);
  };
  iconAction(row,'network',t('home.explore')+' · '+file.basename,e=>explore(!!Keymap.isModEvent(e))).addClass('em-home-context');
 }
 private areas(){
  this.areasPending=this.cards.contains(this.host.ownerDocument.activeElement);
  if(this.areasPending)return;
  this.cards.empty();
  sectionHeader(this.cards,t('home.areas'));
  const grid=this.cards.createDiv({cls:'em-home-grid'});
  if(!this.h.collections.length)button(grid,t('home.add'),()=>this.setup('areas'));
  for(const c of this.h.collections){
   const panel=grid.createEl('section',{cls:'em-home-card'}),head=panel.createDiv({cls:'em-home-line em-home-header'});
   const files=this.index.select(c),name=collectionName(c);
   head.createEl('strong',{text:name,attr:{'aria-label':c.tag||name}});
   head.createSpan({text:String(files.length),cls:'em-home-muted'});
   iconAction(head,'plus',t('home.new')+' · '+name,()=>addToCollection(this.plugin,c)).disabled=!c.tag;
   const list=panel.createDiv({cls:'em-home-list'});
   const footer=panel.createDiv({cls:'em-home-foot'});
   if(!c.tag){
    emptyState(list,t('home.noTag'));
    button(list,t('home.chooseTag'),()=>this.setup('areas'));
    footer.setText(t('home.notConfigured'));continue;
   }
   for(const file of files.slice(0,c.limit))this.row(list,file,c.showProgress);
   if(!files.length)emptyState(list,t(this.indexed?'home.areaEmpty':'home.loading'));
   const label=t(files.length===1?'home.navigatorSingle':'home.navigator',{count:files.length});
   const nav=button(footer,label,()=>this.run(()=>reveal(this.plugin.app,c.tag)));
   nav.addClass('em-home-link');
   nav.title=t('home.navigatorHint')+' · '+name;
   nav.setAttribute('aria-label',label+' · '+name);
  }
 }
 private portals(){
  this.links.empty();
  const head=sectionHeader(this.links,t('home.portals'));
  if(!featureEnabled(this.plugin.settings,'graph')){emptyState(this.links,t('home.noGraph'));return;}
  const def=this.h.portals.find(p=>p.id===this.h.defaultPortalId);
  if(def)iconAction(head,'network',t('home.graph')+' · '+portalName(def),()=>this.run(()=>portal(this.plugin,def.notePath)));
  const chips=this.links.createDiv({cls:'em-home-line em-home-actions'});
  for(const p of this.h.portals){
   const b=chips.createEl('button',{text:portalName(p),attr:{'aria-label':portalName(p)+' · '+p.notePath,title:p.notePath}});
   b.onclick=e=>this.run(()=>portal(this.plugin,p.notePath,Keymap.isModEvent(e)));
  }
  if(!this.h.portals.length)button(chips,t('home.add'),()=>this.setup('portals'));
 }
 private quick(){
  this.actions.empty();
  sectionHeader(this.actions,t('home.templates'));
  const actions=this.actions.createDiv({cls:'em-home-line em-home-actions'});
  const enabled=this.h.quickActions.filter(item=>item.enabled);
  if(!enabled.length)button(actions,t('home.add'),()=>this.setup('templates'));
  for(const a of enabled){
   const configured=a.templatePath&&this.plugin.app.vault.getFileByPath(a.templatePath);
   const name=actionName(a);
   const b=actions.createEl('button',{type:'button',text:configured?name:name+' …'});
   if(!configured)b.title=t('home.templateSetup',{name});
   b.onclick=event=>{if(configured)useTemplate(this.plugin,a,b,event);else this.setup('templates');};
   const icon=b.createSpan({attr:{'aria-hidden':'true'}});setIcon(icon,'plus');b.prepend(icon);
  }
 }
 async finish(){this.closed=true;this.widgets?.visible(false);await this.scratch?.finish();}
}
