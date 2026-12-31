import {t as tr} from '../i18n';
import {Keymap, type TFile, type WorkspaceLeaf} from 'obsidian';
import type {EmergenceController} from '../controller';
import {button} from './helpers';
import {disclosure, iconButton, labelWithoutTooltip, relabelIcon} from './panel';
import {RelationsSynopsis} from './relations-synopsis';
import {createTagEditor} from './synopsis-tag-add';
import {SynopsisAddModal} from './synopsis-add';
import {synopsisSourceSettings,type SynopsisSourceControls} from './synopsis-settings';
import {GraphHistory,type GraphDirection} from './graph-history';
import {openSynopsisNote} from './graph-navigation';
import type {SynopsisNote, SynopsisRelation} from '../graph/synopsis-types';
import {formatZotlitReference} from '../graph/zotlit-bibliography';
import {NativeViews} from './native-views';
import {renamedPath} from '../graph/rename';
import {documentTags, navigateToTag} from '../graph/synopsis-tags';
import {graphBacklinkSources} from '../graph/companion-backlinks';
import {literatureActions} from '../graph/zotlit-actions';

/** The synopse and original plugin views share one scrollable side panel. */
export class GraphPanel {
 private semantic!:RelationsSynopsis;private semanticHost!:HTMLElement;private canvas!:HTMLElement;private details!:HTMLElement;
 private addModal?:SynopsisAddModal;private nativeViews!:NativeViews;private refreshSources?:SynopsisSourceControls;private observer?:ResizeObserver;
 private explore=false;private exploreBox!:HTMLInputElement;private focusPath='';private lastActive='';private follow=true;private version=-1;
 private opening?:{file:TFile};
 private readonly history=new GraphHistory();
 private back!:HTMLButtonElement;
 private forward!:HTMLButtonElement;
 private selectedView='synopsis';private viewSelect!:HTMLSelectElement;private synopsisControls!:HTMLElement;private nativeHost!:HTMLElement;private viewChoices='';
 private relabel:()=>void=()=>{};
 private enabled=true;
 constructor(private controller:EmergenceController,private host:HTMLElement,private leaf:WorkspaceLeaf){}
 mount():void{
  const c=this.controller,label=this.host.createEl('label',{cls:'em-field'});label.createSpan({text:tr("graph.view")});this.viewSelect=label.createEl('select',{attr:{'aria-label':tr("graph.graph_view")}});this.viewSelect.onchange=()=>{this.refreshSources?.closeMenu();this.selectedView=this.viewSelect.value;if(this.selectedView!=='synopsis')this.semantic.suspend();this.version=-1;this.update();this.resize();};
  this.synopsisControls=this.host.createDiv({cls:'em-synopsis-controls'});const heading=this.synopsisControls.createDiv({cls:'em-synopsis-heading'});
  const row=heading.createEl('label',{cls:'em-check-row em-graph-explore'});this.exploreBox=row.createEl('input',{type:'checkbox'});row.appendText(tr("graph.explore_in_graph"));
  const navigation=heading.createDiv({cls:'em-graph-navigation'});
  this.back=iconButton(navigation,'arrow-left',tr('graph.back'),()=>this.navigate(-1));
  this.forward=iconButton(navigation,'arrow-right',tr('graph.forward'),()=>this.navigate(1));
  this.back.disabled=this.forward.disabled=true;
  const locate=iconButton(navigation,'locate-fixed',tr('labels.go_to_current_note'),()=>{this.follow=true;this.focus(c.activePath);this.semantic.center();});
  this.exploreBox.onchange=()=>{this.explore=this.exploreBox.checked;if(!this.explore){this.follow=true;this.focus(c.activePath);}};
  const controls=disclosure(this.synopsisControls,tr("graph.fields_and_sources"));controls.addEventListener('toggle',()=>this.resize());this.refreshSources=synopsisSourceSettings(controls,c,()=>{this.semantic.invalidate();this.renderStructure();});
  this.canvas=this.host.createDiv({cls:'em-graph em-synopsis-canvas',attr:{role:'region'}});labelWithoutTooltip(this.canvas,tr("graph.context"));
  this.semanticHost=this.canvas.createDiv();
  this.semantic=new RelationsSynopsis(this.semanticHost,c.settings,{
   referenceActions:(reference,source)=>literatureActions(c.app,reference,source),
   run:action=>{void c.run(action);},
   tags:path=>documentTags(c.app,path),
   tagEditor:path=>createTagEditor(c,path),
   openTag:tag=>{void c.run(()=>navigateToTag(c.app,tag));},
   backlinks:path=>graphBacklinkSources(c.app,path,c.settings().hideCompanionBacklinks!==false,c.graph.backlinkSources?.(path)),
   bibliography:(reference,source)=>formatZotlitReference(c.app,source,reference),
   activate:(note,event)=>this.activateSynopsisNote(note,event),inspect:note=>this.inspectSynopsisNote(note),
   literature:target=>{void c.run(()=>import('../graph/zotlit').then(m=>m.openZotlitLibrary(c.app,target)));},
   hover:(note,event,anchor)=>c.app.workspace.trigger('hover-link',{event,source:'emergence-synopsis',hoverParent:{hoverPopover:null},targetEl:anchor,linktext:note.linktext,sourcePath:note.sourcePath}),
   app:c.app,
  },(relation,source)=>this.add(relation,source),(field,source)=>this.add('examples',source,field),{
   ready:()=>!c.applyingIdea&&!c.abort&&!c.profilePromptSave,
   move:(focus,source,target,fields,property)=>{void c.run(()=>c.moveSynopsisLink(focus,source,target,fields,property));},
  });
  this.details=this.host.createDiv({cls:'em-details'});this.details.hidden=true;
  this.nativeHost=this.host.createDiv({cls:'em-native-views'});this.nativeViews=new NativeViews(c.app,this.leaf,this.nativeHost);
  this.observer=new ResizeObserver(()=>this.resize());this.observer.observe(this.canvas);this.observer.observe(this.host);this.update();
  this.relabel=()=>{label.querySelector('span')?.setText(tr('graph.view'));this.viewSelect.setAttribute('aria-label',tr('graph.graph_view'));row.lastChild!.textContent=tr('graph.explore_in_graph');controls.querySelector('summary')?.setText(tr('graph.fields_and_sources'));this.canvas.querySelector('.em-sr-only')?.setText(tr('graph.context'));relabelIcon(this.back,tr('graph.back'));relabelIcon(this.forward,tr('graph.forward'));relabelIcon(locate,tr('labels.go_to_current_note'));this.refreshSources?.refresh();this.version=-1;this.semantic.invalidate();this.update();};
 }
 refreshLanguage():void{this.relabel();}
 refreshBacklinks():void{this.version=-1;this.semantic?.invalidate();this.update();}
 onNoteRename(oldPath:string,newPath:string):void{this.history.rename(oldPath,newPath);this.focusPath=renamedPath(this.focusPath,oldPath,newPath);this.lastActive=renamedPath(this.lastActive,oldPath,newPath);this.version=-1;this.semantic?.invalidate();}
 update():void{
  if(!this.enabled||this.host.hidden)return;
  const c=this.controller,g=c.graph.snapshot;this.refreshSources?.refresh();
  const changed=this.lastActive!==c.activePath;this.lastActive=c.activePath;
  if(!this.focusPath||changed&&this.follow){this.focusPath=c.activePath;this.details.hidden=true;this.version=-1;}
  if(this.selectedView==='synopsis'&&!this.opening)this.history.visit(this.focusPath);
  if(this.version!==g.version){
   const affected=c.graph.affected;
   const redraw=this.version+1!==g.version||!affected||affected.has(this.focusPath)||this.semantic.dependsOn(affected);
   this.version=g.version;if(redraw)this.renderStructure();
  }
  const choices=[{type:'synopsis',label:tr("graph.context")},...this.nativeViews.choices(c.activePath)],fingerprint=JSON.stringify(choices);
  if(fingerprint!==this.viewChoices){this.viewChoices=fingerprint;this.viewSelect.empty();for(const choice of choices)this.viewSelect.createEl('option',{value:choice.type,text:choice.label});}
  if(!choices.some(choice=>choice.type===this.selectedView)){this.selectedView='synopsis';this.version=-1;this.semantic.invalidate();this.renderStructure();}this.viewSelect.value=this.selectedView;
  const synopsis=this.selectedView==='synopsis';this.synopsisControls.hidden=!synopsis;this.canvas.hidden=!synopsis;this.nativeHost.hidden=synopsis;if(!synopsis)this.details.hidden=true;
  if(synopsis)this.syncHistory();
  this.nativeViews.sync(c.activePath,synopsis?undefined:this.selectedView);
 }
 /** Preview the indexed target while the editor loads. A later navigation owns
  * the panel, even if an earlier read finishes or fails out of order. */
 async previewOpening(file:TFile,opening:Promise<void>):Promise<void>{
  if(!this.enabled||!this.follow||this.selectedView!=='synopsis'||this.host.hidden)return;
  const pending=this.opening={file};
  this.details.hidden=true;
  let loaded=false;
  try{
   this.renderStructure();
   // Obsidian's caller handles the original rejection.
   loaded=await opening.then(()=>true,()=>false);
  }finally{
   if(this.opening===pending){
    this.opening=undefined;
    if(this.follow&&this.enabled&&!this.host.hidden){
     // The leaf can finish before Obsidian emits file-open. Do not briefly
     // paint the old source again between those two notifications.
     const current=loaded&&this.controller.app.workspace.getActiveFile()===file;
     this.focusPath=current?file.path:this.controller.activePath;
     if(!current&&this.focusPath!==file.path)this.renderStructure();
     this.history.visit(this.focusPath);
     this.syncHistory();
    }
   }
  }
 }
 private renderStructure():void{
  if(this.selectedView!=='synopsis')return;
  const path=this.opening?.file.path??this.focusPath;
  const file=this.opening?.file??(path===this.controller.activePath?this.controller.app.vault.getFileByPath(path):null);
  const graph=this.controller.graph;
  this.semantic.render(graph.snapshot,path,file?.basename);
  if(graph.refresh?.active)graph.refresh.active.counts.renders++;
 }
 private add(relation:SynopsisRelation,source:string,field?:string):void{this.addModal?.close();this.addModal=new SynopsisAddModal(this.controller,relation,source,field);this.addModal.open();}
 exploreNote(path:string):void{this.selectedView='synopsis';this.version=-1;this.update();this.explore=true;this.exploreBox.checked=true;this.focus(path);this.follow=false;}
 private available=(path:string):boolean=>{
  return !!this.controller.app.vault.getFileByPath(path)||this.semantic.model?.notes.get(path)?.exists===false;
 };
 private syncHistory():void{
  this.back.disabled=!this.history.canMove(-1,this.available);
  this.forward.disabled=!this.history.canMove(1,this.available);
 }
 private navigate(direction:GraphDirection):void{
  const path=this.history.move(direction,this.available);
  if(path)this.focus(path);
  else this.syncHistory();
 }
 private focus(path:string):void{
  if(!this.available(path))return;
  this.opening=undefined;
  this.focusPath=path;
  this.follow=!this.explore||path===this.controller.activePath;
  this.details.hidden=true;
  this.history.visit(path);
  this.syncHistory();
  this.renderStructure();
 }
 private activateSynopsisNote(note:SynopsisNote,event?:MouseEvent):void{
  if(this.explore&&!event?.metaKey&&!event?.ctrlKey&&event?.button!==1){this.follow=false;this.focus(note.id);return;}
  this.follow=true;void this.controller.run(()=>openSynopsisNote(this.controller,note,event?.button===1?'tab':event?Keymap.isModEvent(event):false,this.explore));
 }
 private inspectSynopsisNote(note:SynopsisNote):void{
  this.details.empty();this.details.hidden=false;const line=this.details.createDiv({cls:'em-details-heading'});line.createEl('h4',{text:note.title});
  iconButton(line,'x',tr("graph.close_details"),()=>{this.details.hidden=true;});this.details.createDiv({text:note.path??note.linktext,cls:'em-path'});
  button(this.details,tr("graph.open_note"),()=>{void this.controller.run(()=>openSynopsisNote(this.controller,note,false,this.explore));});
 }
 resize():void{if(this.host.hidden)return;this.semantic?.refresh();this.nativeViews?.resize();}
 refreshTheme():void{this.resize();}
 setEnabled(value:boolean):void{if(this.enabled===value)return;this.enabled=value;this.version=-1;if(value)this.update();else{this.semantic?.suspend();this.nativeViews.sync(this.controller.activePath,undefined);}}
 async destroy():Promise<void>{this.opening=undefined;this.addModal?.close();this.refreshSources?.destroy();this.observer?.disconnect();this.semantic?.destroy();await this.nativeViews?.destroy();}
}
