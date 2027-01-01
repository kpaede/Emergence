import {companionPathForDocument} from './document-context';
import {addFreeThoughtsVisibilityItem} from './workbench-menu';
import {freeThoughts} from './workbench';
import {Component,Modal,Menu,type WorkspaceLeaf,type App} from 'obsidian';
import {t} from '../i18n';
import {settleSteps} from '../cleanup';
import {nameWithoutTooltip} from '../ui/accessibility';
import {iconButton,relabelIcon} from '../ui/panel';
import {FilePicker,StorageModal,RecoveryModal} from './dialogs';
import {CompanionSplit} from './split';
import {CompanionNavigation} from './navigation';
import {companionFilePreparation} from './desktop-file-preparation';
import type {CompanionFilePreparation} from './file-preparation';
import {CompanionDragActivity} from './drag-activity';
import {companionDropText} from './drop-text';
import {OutlineSizeDisplay} from './outline-size-display';
import {OutlineTotal} from './outline-total';
import {CharacterTargetModal} from './target-dialog';
import {OutlineRulesModal} from './outline-rules-dialog';
import type {NavigationHeading} from './model';
import {NativeCompanionView} from './native-view';
import {HierarchyReader} from './hierarchy-reader';
import {renderCompanionLanding,type LandingState} from './landing';
import {MissingSectionFileError} from './problems';
import {MissingFilesModal} from './missing-files-dialog';
import {renderChapterFileProblem} from './chapter-file-problem';
import {ChapterFileDialog} from './chapter-file-dialog';
import type {ChapterFilePlan} from './chapter-recovery';
import {companionViews,type CompanionViewMode} from './native-types';
import type {CompanionDocument,CompanionSection,StorageOptions} from './model';
import type {CompanionService} from './service';

export class CompanionPanel extends Component {
 readonly root:HTMLElement;path='';selected='';pinned=false;
 private document?:CompanionDocument;private native:NativeCompanionView;private reader:HierarchyReader;private readerHost:HTMLElement;private viewPick:HTMLSelectElement;private nativeHost:HTMLElement;private mode:CompanionViewMode='reader';private navigation:CompanionNavigation;private split:CompanionSplit;private followCursor=true;private cursorTimer?:number;private sections:HTMLElement;private review:HTMLElement;private message:HTMLElement;private status:HTMLElement;
 private sourcePath='';private splitHost:HTMLElement;private thoughtTools:HTMLElement;private layoutLabel:HTMLElement;private sectionProblem:HTMLElement;private creationMode?:StorageOptions['mode'];
 private empty:HTMLElement;private editorHost:HTMLElement;private generation=0;private fingerprint='';private active=false;private readPath='';private readRevision=-1;private enabled=true;private held=false;private dragging=false;private pending=false;private loading?:Promise<void>;private loadingPath='';private loadingRevision?:number;private refreshTimer?:number;private relabel:()=>void;private updateControls:()=>void=()=>{};
 private fullscreen?:Modal;private dialogs=new Set<Modal>();
 private viewChange=0;private pendingViewFocus?:{request:number;path:string;mode:CompanionViewMode};
 private contextPending?:Promise<void>;private documentChoices=new Map<string,string>();
 private thoughtRenderRequest=0;private navigationRequest=0;private navigating=false;
 private openingSources=new Map<string,{leaf:WorkspaceLeaf;ready:Promise<void>}>();
 private outlineSizes:OutlineSizeDisplay;
 private outlineDocument?:CompanionDocument;private filePreparation?:CompanionFilePreparation;
 snapshotSession(){return {path:this.path,sourcePath:this.sourcePath,creationMode:this.creationMode,mode:this.mode,followCursor:this.followCursor,selected:this.selected,pinned:this.pinned};}
 restoreSession(snapshot:ReturnType<CompanionPanel['snapshotSession']>):void{Object.assign(this,snapshot);}
 constructor(readonly app:App,host:HTMLElement,readonly service:CompanionService,private currentFile:()=>string,private ownerLeaf:WorkspaceLeaf){
  super();this.filePreparation=companionFilePreparation(app);this.root=host.createDiv({cls:'em-companion'});const header=this.root.createDiv({cls:'em-companion-header'}),tools=header.createDiv({cls:'em-companion-tools'});
  const pin=iconButton(tools,'pin',t('companion.pin'),()=>{this.pinned=!this.pinned;this.context();});pin.setAttribute('aria-pressed','false');
  const sync=iconButton(tools,'refresh-cw',t('companion.refresh'),()=>{void this.run(()=>this.service.isStandalone(this.path)?this.refresh(true):this.service.sync(this.path));});
  const full=iconButton(tools,'maximize',t('companion.fullscreen'),()=>this.toggleFullscreen());
  this.status=header.createDiv({cls:'em-mm-status',attr:{role:'status'}});
  const actions=header.createDiv({cls:'em-companion-tools'});
  const more=iconButton(tools,'ellipsis',t('companion.documentActions'),()=>{
   const menu=new Menu();if(this.app.vault.getFileByPath(this.path))menu.addItem(item=>item.setTitle(t(this.document?.outlineOnly?'companion.openMainSource':'companion.openSource')).setIcon('file-text').onClick(()=>this.openMarkdown()));
   menu.addItem(item=>item.setTitle(t('companion.outlineRules')).setIcon('list-filter').onClick(()=>this.editOutlineRules()));menu.addItem(item=>item.setTitle(t('companion.characterTarget')).setIcon('goal').onClick(()=>this.editCharacterTarget()));menu.addSeparator();menu.addItem(item=>item.setTitle(t(this.document?.outlineOnly?'companion.create':'companion.createAnother')).setIcon('file-plus').onClick(()=>this.newCompanion()));menu.addItem(item=>item.setTitle(t('companion.selectAnother')).setIcon('folder-open').onClick(()=>this.chooseExisting()));
   if(this.document&&!this.document.outlineOnly&&this.document.organization!=='free')menu.addItem(item=>item.setTitle(t('companion.enableFreeThoughts')).setIcon('layers').onClick(()=>this.addFreeThoughts()));
   if(this.document){const path=this.path;addFreeThoughtsVisibilityItem(menu,this.document,visible=>{void this.run(async()=>{await this.flushThoughts();await this.service.setFreeThoughtsVisible(path,visible);});});}
   if(!this.document?.outlineOnly){menu.addSeparator();menu.addItem(item=>item.setTitle(t('companion.rebind')).setIcon('link').onClick(()=>this.rebind()));}menu.showAtPosition({x:more.getBoundingClientRect().right,y:more.getBoundingClientRect().bottom});
  });
  const recover=actions.createEl('button',{text:t('companion.recoverWrites')});recover.onclick=()=>{const path=this.path;void this.run(async()=>{try{await this.service.recover(path);}catch{this.dialog(new RecoveryModal(this.app,this.service,path));}});};

  this.message=this.root.createDiv({cls:'em-companion-message em-error',attr:{role:'status'}});
  this.empty=this.root.createDiv({cls:'em-companion-start'});

  const split=this.splitHost=this.root.createDiv({cls:'em-companion-split'}),nav=split.createDiv({cls:'em-companion-nav-pane'}),navHeader=nav.createDiv({cls:'em-companion-nav-heading'});const title=navHeader.createSpan({cls:'em-companion-nav-title'}),titleText=title.createSpan({text:t('companion.outline')});
  const total=this.addChild(new OutlineTotal(navHeader,()=>this.editCharacterTarget()));
  const follow=iconButton(navHeader,'crosshair',t('companion.followCursor'),()=>{this.followCursor=!this.followCursor;follow.setAttribute('aria-pressed',String(this.followCursor));if(this.followCursor)this.followPosition();});follow.setAttribute('aria-pressed','true');
  const toggle=iconButton(navHeader,'panel-top-close',t('companion.showOutline'),()=>{nav.toggleClass('is-collapsed',!nav.hasClass('is-collapsed'));this.split.setCollapsed(nav.hasClass('is-collapsed'));toggle.setAttribute('aria-expanded',String(!nav.hasClass('is-collapsed')));});toggle.setAttribute('aria-expanded','true');
  this.sections=nav.createDiv({cls:'em-companion-sections'});this.editorHost=split.createDiv({cls:'em-companion-content'});const thoughtTools=this.thoughtTools=this.editorHost.createDiv({cls:'em-companion-thought-tools'});const viewLabel=thoughtTools.createEl('label',{cls:'em-companion-view-label'});viewLabel.createSpan({text:t('companion.viewMode')});this.viewPick=viewLabel.createEl('select');for(const mode of companionViews)this.viewPick.createEl('option',{value:mode,text:t(`companion.${mode}`)});this.viewPick.onchange=()=>{void this.chooseView(this.viewPick.value as CompanionViewMode);};this.review=this.editorHost.createDiv({cls:'em-companion-review'});this.nativeHost=this.editorHost.createDiv({cls:'em-companion-native-host'});this.readerHost=this.editorHost.createDiv({cls:'em-companion-native-host'});this.readerHost.hidden=true;this.reader=this.addChild(new HierarchyReader(app,this.readerHost,service,()=>this.message.empty()));
  this.sectionProblem=this.editorHost.createDiv({cls:'em-companion-section-problem'});this.editorHost.insertBefore(this.sectionProblem,this.nativeHost);this.sectionProblem.hidden=true;this.layoutLabel=thoughtTools.createSpan({cls:'em-companion-layout-label'});
  this.split=this.addChild(new CompanionSplit(split,this.editorHost,service.layoutPreferences(),value=>service.setLayoutPreferences(value)));
  this.navigation=this.addChild(new CompanionNavigation(this.sections,{visibleOutline:(path,doc)=>service.visibleOutline(path,doc),navigate:heading=>{void this.run(()=>this.chooseHeading(heading));},prepare:id=>this.prepareHoveredFile(id),choose:section=>{void this.run(()=>this.chooseSection(section));},apply:(operations,path,assignment)=>this.run(()=>this.service.executeOutlineMany(path,operations,assignment)),openFile:section=>this.openChapter(section),externalText:(event,destination)=>companionDropText(event,app,destination),nativeDrag:event=>this.native?.takeDrag(event),history:(redo,path)=>{void this.run(()=>this.service.history(path,redo));},error:reason=>this.showError(reason)}));
  this.navigation.setCheckboxMarkers(service.checkboxMarkers());
  this.outlineSizes=this.addChild(new OutlineSizeDisplay(service,this.navigation,(characters,target)=>total.render(characters,target,service.outlineCountOptions())));
  this.native=this.addChild(new NativeCompanionView(app,this.nativeHost,service,this.ownerLeaf,()=>{const file=this.app.vault.getFileByPath(this.document?.files?.[this.selected]??this.path);if(file)void this.app.workspace.getLeaf('tab').openFile(file);},()=>this.refresh(true)));
  this.register(service.subscribePosition((source)=>{if(source!==this.document?.source||!this.followCursor||!this.active||this.navigating)return;if(this.cursorTimer)window.clearTimeout(this.cursorTimer);this.cursorTimer=window.setTimeout(()=>{this.cursorTimer=undefined;const line=this.service.currentPosition(source),next=line===undefined?undefined:this.service.sectionAt(this.path,line);if(!next||next===this.selected)return;void this.flushThoughts().then(()=>this.followPosition()).catch((error:unknown)=>this.showError(error));},70);}));
  this.register(service.subscribe(()=>{this.refreshNavigation();this.fingerprint='';this.context();if(this.active){void this.refresh();}}));
  this.registerDomEvent(this.root,'pointerdown',()=>{this.held=true;},{capture:true});
  const release=()=>{this.held=false;if(this.pending&&!this.dragging){this.pending=false;this.refreshTimer??=window.setTimeout(()=>{this.refreshTimer=undefined;if(this.root.isConnected)void this.refresh(true);},0);}};
  this.registerDomEvent(this.root.ownerDocument,'pointerup',release);this.registerDomEvent(this.root.ownerDocument,'pointercancel',release);this.addChild(new CompanionDragActivity(this.root,()=>this.active&&this.enabled,active=>{this.dragging=active;if(active)this.filePreparation?.beginDrag();if(!active)release();}));
  for(const host of [this.readerHost,this.nativeHost])this.registerDomEvent(host,'dragenter',()=>this.prepareHoveredFile(this.selected));
  this.register(()=>{this.filePreparation?.close();this.active=false;this.enabled=false;this.pending=false;this.generation++;if(this.cursorTimer)window.clearTimeout(this.cursorTimer);if(this.refreshTimer!==undefined)window.clearTimeout(this.refreshTimer);this.fullscreen?.close();for(const modal of this.dialogs)modal.close();this.root.remove();});
  this.updateControls=()=>{pin.setAttribute('aria-pressed',String(this.pinned));relabelIcon(pin,t(this.pinned?'companion.unpin':'companion.pin'));more.hidden=!this.document||this.readPath!==this.path;recover.hidden=!this.service.needsRecovery(this.path);sync.disabled=(!this.document&&!this.service.pair(this.path))||!this.app.vault.getFileByPath(this.path);};
  this.registerEvent(this.app.workspace.on('active-leaf-change',()=>this.updateControls()));this.registerEvent(this.app.workspace.on('file-open',()=>this.updateControls()));
  this.relabel=()=>{titleText.setText(t('companion.outline'));relabelIcon(pin,t('companion.pin'));relabelIcon(sync,t('companion.refresh'));relabelIcon(full,t('companion.fullscreen'));relabelIcon(follow,t('companion.followCursor'));relabelIcon(toggle,t('companion.showOutline'));relabelIcon(more,t('companion.documentActions'));recover.setText(t('companion.recoverWrites'));viewLabel.querySelector('span')?.setText(t('companion.viewMode'));for(const option of this.viewPick.options)option.text=t(`companion.${option.value as CompanionViewMode}`);nameWithoutTooltip(this.sections,t('companion.sections'),this.root);};this.context();
 }
 setVisible(visible:boolean):void{this.active=visible;this.refreshOutlineSizes();if(!visible){this.filePreparation?.close();this.viewChange++;this.pendingViewFocus=undefined;this.navigationRequest++;this.navigating=false;void this.closeThoughts().catch((error:unknown)=>this.showError(error));}}
 setEnabled(enabled:boolean):void{this.enabled=enabled;this.refreshOutlineSizes();if(!enabled){this.filePreparation?.close();this.viewChange++;this.pendingViewFocus=undefined;void this.closeThoughts().catch((error:unknown)=>this.showError(error));this.fullscreen?.close();for(const modal of this.dialogs)modal.close();}}
 refreshCalloutHeadings():void{
  const doc=this.outlineDocument??this.document;
  if(doc&&this.readPath===this.path){
   if(doc.outlineOnly){this.selectPosition(doc);this.paint(doc);return;}
   this.navigation.render(doc,this.selected,this.path,!!this.outlineDocument&&doc.storage?.mode==='sections');
  }
  this.refreshOutlineSizes();
 }
 refreshCheckboxMarkers():void{this.navigation.setCheckboxMarkers(this.service.checkboxMarkers());if(this.document&&this.readPath===this.path)this.navigation.render(this.document,this.selected,this.path);this.refreshOutlineSizes();}
 refreshOutlineSizes():void{this.outlineSizes.render(this.document&&this.readPath===this.path?this.path:'',this.active&&this.enabled);}
 private refreshNavigation():void{
  if(!this.active||!this.enabled||!this.document||this.readPath!==this.path)return;
  if(this.held||this.dragging){this.pending=true;return;}
  const outline=this.service.navigationSnapshot(this.path);if(!outline)return;
  this.document.outline=outline;this.navigation.render(this.document,this.selected,this.path);this.refreshOutlineSizes();
 }
 get draggingEntries():boolean{return this.active&&this.enabled&&this.dragging;}
 refreshLanguage():void{this.relabel();this.split.refreshLanguage();this.reader.refreshLanguage();this.fingerprint='';this.context();if(this.active)void this.refresh(true);}
 async activate():Promise<void>{if(!this.enabled)return;this.active=true;this.service.start();await this.refresh(true);}
 context():void{
  this.path=this.service.canonicalPath(this.path);
  const file=this.currentFile(),pairs=this.service.list(),source=this.service.mainFor(file);
  if(!this.pinned&&!this.dragging&&!this.dialogs.size){const next=companionPathForDocument({file,source,pairs,current:this.path,previousSource:this.sourcePath,remembered:source?this.documentChoices.get(source):undefined});let deferred=false;if(next!==undefined&&next!==this.path){if(this.reader.pending||this.native.pending){this.deferContext();deferred=true;}else{this.viewChange++;this.pendingViewFocus=undefined;this.path=next;this.selected='';this.fingerprint='';}}if(source&&!deferred)this.sourcePath=source;}
  const outlineSource=this.service.pair(this.path)?.source??this.service.mainFor(this.path)??source??this.sourcePath;
  this.updateControls();const pair=this.service.pair(this.path);if(pair)this.sourcePath=pair.source;else if(this.service.mainFor(this.path)===this.path)this.sourcePath=this.path;
  this.status.setText(pair?.missing?t('companion.sourceMissing'):pair?t('companion.following'):this.path&&this.path===outlineSource?t('companion.outlineFollowing'):t('companion.empty'));this.message.setText(pair?.error??'');
  this.refreshOutlineSizes();if(this.active&&!this.held&&!this.dragging)void this.refresh();
 }
 async refresh(force=false):Promise<void>{
  if(!this.active||!this.enabled)return;if(this.held||this.dragging){this.pending=true;return;}if(this.loading){if(force||this.loadingPath!==this.path||this.loadingRevision!==this.service.outlineRevision(this.path))this.pending=true;return this.loading;}
  this.loadingPath=this.path;this.loadingRevision=this.service.outlineRevision(this.path);this.loading=this.loadDocument(force).finally(()=>{this.loading=undefined;this.loadingPath='';this.loadingRevision=undefined;if(this.pending){this.pending=false;void this.refresh(true);}});return this.loading;
 }
 private async loadDocument(force:boolean):Promise<void>{
  const path=this.path,generation=++this.generation;
  if(!path){const source=this.actionSource(),choices=this.service.forSource(source);this.showLanding(choices.length>1?'multiple':source?'empty':'noSource');return;}
  if(!this.app.vault.getFileByPath(path)){this.showLanding('missing');return;}
  if(!force&&this.readPath===path&&this.readRevision===this.service.outlineRevision(path))return;
  try{
   if(!this.service.pair(path)&&this.service.mainFor(path)===path){
    let document=await this.service.readStandaloneOutline(path,!force);
    if(generation!==this.generation||path!==this.path||!this.active||!this.enabled)return;
    if(this.held||this.dragging){this.pending=true;return;}
    if(this.readPath!==path||!this.document?.outlineOnly)await this.closeThoughts();
    if(generation!==this.generation||path!==this.path||!this.active||!this.enabled)return;
    if(this.held||this.dragging){this.pending=true;return;}
    const snapshot=this.service.standaloneSnapshot(path);if(snapshot)document=snapshot;
    this.outlineDocument=undefined;this.document=document;this.sourcePath=document.source;this.readPath=path;this.readRevision=this.service.outlineRevision(path)??-1;this.empty.hidden=true;this.splitHost.hidden=false;this.message.empty();this.selectPosition(document);this.paint(document);this.updateControls();return;
   }
   if(this.readPath!==path){
    const outline=await this.service.readOutline(path);
    if(generation!==this.generation||path!==this.path||!this.active||!this.enabled)return;
    if(!this.held&&!this.dragging)this.showOutline(outline,path);
   }
   if(!this.service.pair(path))await this.service.connect(path);const revision=this.service.pair(path)?.revision,document=await this.service.viewDocument(path);if(revision!==this.service.pair(path)?.revision){this.pending=true;return;}if(generation!==this.generation||path!==this.path)return;if(!this.active||!this.enabled||this.held||this.dragging){this.pending=true;return;}
   const latestOutline=this.service.navigationSnapshot(path);if(latestOutline)document.outline=latestOutline;
   const fingerprint=String(this.service.pair(path)?.revision)+this.selected;if(!force&&fingerprint===this.fingerprint)return;this.fingerprint=fingerprint;const suppressed=document.sections.find(s=>s.id===this.selected&&s.state==='excluded');if(suppressed&&this.document?.sections.find(s=>s.id===this.selected)?.state!=='excluded'){const target=document.outline?.find(h=>h.section===suppressed.id);this.selected=target?.kind==='excluded'?target.key:document.sections.find(s=>s.state==='linked')?.id??'';}this.outlineDocument=undefined;this.document=document;this.sourcePath=document.source;this.readPath=path;this.readRevision=this.service.pair(path)?.revision??-1;this.empty.hidden=true;this.splitHost.hidden=false;this.thoughtTools.hidden=false;this.message.setText(this.service.pair(path)?.error??'');this.selectPosition(document);this.paint(document);this.updateControls();if(!this.app.vault.getFileByPath(document.source)){this.message.setText(t('companion.sourceMissing'));this.message.createEl('button',{text:t('companion.rebind')}).onclick=()=>this.rebind();}
  }catch(error){if(generation===this.generation&&path===this.path)this.showLanding(!this.app.vault.getFileByPath(path)?'missing':error instanceof MissingSectionFileError?'missingSection':'unreadable',String(error));}
 }
 /** Show navigation before chapter bodies arrive; no placeholder entries are created. */
 private prepareFiles(document:CompanionDocument,path:string):void{if(this.active&&this.enabled)this.filePreparation?.set([path,...Object.entries(document.files??{}).filter(([id])=>!document.unavailableFiles?.[id]).map(([,file])=>file)],document.files?.[this.selected]??path);}
 private prepareHoveredFile(id:string):void{const document=this.outlineDocument??this.document;if(document&&!document.unavailableFiles?.[id])this.filePreparation?.hover(document.files?.[id]??this.path);}
 private showOutline(document:CompanionDocument,path:string):void{
  this.splitHost.removeClass('is-outline-only');this.editorHost.hidden=false;
  this.prepareFiles(document,path);
  this.outlineDocument=document;
  this.empty.hidden=true;this.splitHost.hidden=false;this.thoughtTools.hidden=true;
  this.nativeHost.hidden=true;this.readerHost.hidden=true;this.sectionProblem.hidden=true;
  if(!document.sections.some(s=>s.id===this.selected)&&!document.outline?.some(h=>h.key===this.selected))this.selected=freeThoughts(document)?.id??document.sections.find(s=>s.state==='linked')?.id??document.sections[0]?.id??'';
  this.navigation.render(document,this.selected,path,document.storage?.mode==='sections');
 }
 private actionSource():string{return (this.pinned?this.service.pair(this.path)?.source??this.sourcePath:undefined)??this.service.mainFor(this.currentFile())??this.sourcePath;}
 private deferContext():void{
  if(this.contextPending)return;const path=this.path;
  this.contextPending=this.flushThoughts().then(()=>{this.contextPending=undefined;if(this.active&&this.enabled&&this.root.isConnected)this.context();}).catch((error:unknown)=>{this.contextPending=undefined;if(this.path===path)this.showError(error);});
 }
 private async chooseView(mode:CompanionViewMode):Promise<void>{
  const request=++this.viewChange,path=this.path;this.pendingViewFocus=undefined;
  try{await this.closeThoughts();if(request!==this.viewChange||path!==this.path||!this.active||!this.enabled)return;this.service.setViewMode(path,mode);this.mode=mode;this.pendingViewFocus={request,path,mode};this.message.empty();this.fingerprint='';await this.refresh(true);}
  catch(error){if(request===this.viewChange&&path===this.path){this.pendingViewFocus=undefined;this.viewPick.value=this.mode;this.showError(error);}}
 }
 private focusChosenView():void{
  const pending=this.pendingViewFocus;if(!pending||pending.request!==this.viewChange||pending.path!==this.path||pending.mode!==this.mode||!this.active||!this.enabled)return;this.pendingViewFocus=undefined;
  if(this.root.ownerDocument.activeElement!==this.viewPick)return;
  if(!this.sectionProblem.hidden){this.sectionProblem.querySelector<HTMLElement>('button')?.focus({preventScroll:true});return;}
  if(this.mode==='reader')this.reader.focus();else this.native.focus();
 }
 private async selectCompanion(path:string):Promise<void>{this.viewChange++;this.pendingViewFocus=undefined;this.navigationRequest++;this.navigating=false;await this.closeThoughts();this.path=path;this.selected='';if(path){this.sourcePath=this.service.pair(path)?.source??this.service.mainFor(path)??this.sourcePath;this.documentChoices.set(this.sourcePath,path);}this.context();}
 private editCharacterTarget():void{if(!this.document||this.readPath!==this.path)return;const path=this.path;this.dialog(new CharacterTargetModal(this.app,this.service.characterTarget(path),async target=>{await this.service.setCharacterTarget(path,target);if(path===this.path)await this.refresh(true);}));}
 private editOutlineRules():void{if(!this.document||this.readPath!==this.path)return;const path=this.path;this.dialog(new OutlineRulesModal(this.app,this.document.outlineRules??{ignore:[],markers:[]},async rules=>{await this.flushThoughts();await this.service.setOutlineRules(path,rules);if(path===this.path)await this.refresh(true);},!!this.document.outlineOnly));}
 private addFreeThoughts():void{const path=this.path;void this.run(async()=>{await this.closeThoughts();const id=await this.service.enableWorkbench(path);if(this.path===path)this.selected=id;});}
 private newCompanion():void{
  const open=(source:string)=>this.dialog(new StorageModal(this.app,async(options,rules,organization)=>{await this.closeThoughts();const path=await this.service.create(source,options,rules,organization);this.creationMode=options.mode;this.sourcePath=source;await this.selectCompanion(path);await this.refresh(true);},()=>{const defaults=this.service.storageDefaults();return {...defaults,mode:this.creationMode??defaults.mode};},source,()=>this.service.outlineDefaults())),source=this.actionSource();
  if(source&&this.app.vault.getFileByPath(source))open(source);else this.dialog(new FilePicker(this.app,()=>this.app.vault.getMarkdownFiles().filter(file=>this.service.mainFor(file.path)===file.path),file=>open(file.path)));
 }
 private chooseExisting():void{this.dialog(new FilePicker(this.app,()=>this.service.existingFiles().filter(file=>this.service.mainFor(file.path)===this.actionSource()),file=>{void this.run(()=>this.selectCompanion(file.path));},t('companion.selectExisting')));}
 private chooseChapterFile(id:string):void{
  const path=this.path;this.dialog(new FilePicker(this.app,()=>this.app.vault.getMarkdownFiles().filter(file=>file.path!==path&&!this.service.list().some(pair=>pair.source===file.path)),file=>{void this.run(async()=>{
   const plan=await this.service.prepareChapterFile(path,id,file.path);if(plan.kind==='existing')await this.useChapterFile(plan);else this.dialog(new ChapterFileDialog(this.app,plan,()=>this.useChapterFile(plan)));
  });},t('companion.chooseChapterFile')));
 }
 private async useChapterFile(plan:ChapterFilePlan):Promise<void>{await this.service.useChapterFile(plan);await this.showRepairedChapter(plan.index,plan.section);}
 private createChapterFile(id:string):Promise<void>{const path=this.path;return this.run(async()=>{await this.service.createChapterFile(path,id);await this.showRepairedChapter(path,id);});}
 private async showRepairedChapter(path:string,id:string):Promise<void>{if(path!==this.path||!this.active)return;this.document=await this.service.readForView(path);const section=this.document.sections.find(section=>section.id===id);if(section)await this.chooseSection(section);await this.refresh(true);}
 private showMissingFiles():void{const path=this.path;this.dialog(new MissingFilesModal(this.app,()=>this.service.missingChapters(path),()=>{void this.refresh(true);},id=>this.chooseChapterFile(id),id=>{void this.createChapterFile(id);}));}
 private rebind():void{const path=this.path;this.dialog(new FilePicker(this.app,()=>this.app.vault.getMarkdownFiles().filter(file=>this.service.mainFor(file.path)===file.path),file=>{void this.run(async()=>{await this.closeThoughts();await this.service.rebind(path,file.path);this.sourcePath=file.path;await this.service.sync(path);});}));}
 private openMarkdown():void{this.openFile(this.document?.files?.[this.selected]??this.path);}
 private openChapter(section:CompanionSection):void{this.openFile(this.document?.files?.[section.id]??'');}
 private openFile(path:string):void{
  const file=this.app.vault.getFileByPath(path);if(!file){void this.refresh(true);return;}const existing=this.app.workspace.getLeavesOfType('markdown').find(leaf=>(leaf.view as {file?:{path:string}}).file?.path===path);
  if(existing)this.app.workspace.setActiveLeaf(existing,{focus:true});else void this.app.workspace.getLeaf('tab').openFile(file).catch((error:unknown)=>this.showError(error));
 }
 private showLanding(state:LandingState,detail?:string):void{this.filePreparation?.close();this.pendingViewFocus=undefined;this.thoughtRenderRequest++;
  this.outlineDocument=undefined;
  this.sourcePath=this.service.pair(this.path)?.source??this.actionSource();this.document=undefined;this.refreshOutlineSizes();this.fingerprint='';this.readPath='';this.readRevision=-1;this.empty.hidden=false;this.splitHost.hidden=true;this.thoughtTools.hidden=true;this.sections.empty();this.review.empty();this.message.empty();this.updateControls();
  const source=this.actionSource(),choices=this.service.forSource(source).filter(pair=>pair.path!==this.path&&!!this.app.vault.getFileByPath(pair.path));
  renderCompanionLanding(this.empty,state,source,this.path,choices,{create:()=>this.newCompanion(),choose:()=>this.chooseExisting(),retry:()=>{void this.refresh(true);},open:()=>this.openMarkdown(),missingFiles:()=>this.showMissingFiles(),select:path=>{void this.run(()=>this.selectCompanion(path));},changeLayout:mode=>{this.creationMode=mode;}},this.creationMode??this.service.storageDefaults().mode,!!this.app.vault.getFileByPath(this.path),detail);
  void (state==='missing'||state==='unreadable'||state==='missingSection'?this.retireThoughts():this.closeThoughts()).catch((error:unknown)=>{this.showError(error);});
 }
 private paint(document:CompanionDocument):void{
  const visible=this.service.visibleOutline?.(this.path,document)??document.outline;
  this.splitHost.toggleClass('is-outline-only',!!document.outlineOnly);this.editorHost.hidden=!!document.outlineOnly;
  if(document.outlineOnly){this.filePreparation?.close();this.review.empty();this.thoughtTools.hidden=true;this.nativeHost.hidden=true;this.readerHost.hidden=true;this.sectionProblem.hidden=true;if(!visible?.some(heading=>heading.key===this.selected))this.selected=visible?.find(heading=>heading.kind!=='marker')?.key??'';this.navigation.render(document,this.selected,this.path);this.refreshOutlineSizes();return;}
  this.prepareFiles(document,this.path);
  this.review.empty();
  const mode=document.storage?.mode??'document';this.layoutLabel.dataset.companionLayout=mode;this.layoutLabel.setText(t(mode==='sections'?'companion.layoutBadgeSections':'companion.layoutBadgeSingle'));this.layoutLabel.removeAttribute('title');
  if(!document.sections.some(s=>s.id===this.selected)&&!visible?.some(h=>h.key===this.selected))this.selected=freeThoughts(document)?.id??document.sections.find(s=>s.state==='linked'||s.state==='general')?.id??document.sections[0]?.id??'';
  this.navigation.render(document,this.selected,this.path);this.refreshOutlineSizes();
  const selected=document.sections.find(s=>s.id===this.selected);this.mode=this.service.viewMode(this.path);this.viewPick.value=this.mode;
  const issue=selected?document.unavailableFiles?.[selected.id]:undefined;this.sectionProblem.hidden=!issue;this.nativeHost.hidden=!!issue||this.mode==='reader';this.readerHost.hidden=!!issue||this.mode!=='reader';this.sectionProblem.empty();
  const navigation=visible?.find(h=>h.key===this.selected),excluded=navigation&&navigation.kind==='excluded';this.thoughtTools.hidden=!!excluded;
  if(!selected&&navigation?.kind==='section'&&document.organization==='free'){
   this.showUnassigned(document,navigation);
   return;
  }
  if(excluded){this.sectionProblem.hidden=false;this.nativeHost.hidden=true;this.readerHost.hidden=true;this.sectionProblem.createEl('p',{text:t('companion.excludedHeading')});void this.retireThoughts().catch((error:unknown)=>this.showError(error));return;}
  if(issue&&selected){renderChapterFileProblem(this.sectionProblem,issue,{retry:()=>{void this.refresh(true);},choose:()=>this.chooseChapterFile(selected.id),create:()=>this.createChapterFile(selected.id),open:()=>this.openChapter(selected)});void this.retireThoughts().then(()=>this.focusChosenView()).catch((error:unknown)=>this.showError(error));return;}
  if(selected){void this.renderThoughts(document,selected).catch((error:unknown)=>this.showError(error));if(selected.state==='review')this.reviewSection(document,selected);}else{this.nativeHost.hidden=true;this.readerHost.hidden=true;this.thoughtTools.hidden=true;this.sectionProblem.hidden=false;this.sectionProblem.createEl('p',{text:t('companion.noCompanionSections')});void this.retireThoughts().catch((error:unknown)=>this.showError(error));}
 }
 private showUnassigned(document:CompanionDocument,heading:NavigationHeading):void{
  const path=this.path;
  this.thoughtRenderRequest++;
  this.sectionProblem.hidden=false;
  this.nativeHost.hidden=true;
  this.readerHost.hidden=true;
  this.sectionProblem.createEl('h3',{text:heading.title||t('companion.untitled')});
  const button=this.sectionProblem.createEl('button',{text:t('companion.startSection'),attr:{type:'button','data-companion-action':'start-section'}});
  const closing=this.closeThoughts();
  void closing.catch((error:unknown)=>this.showError(error));
  button.onclick=()=>{
   button.disabled=true;
   const request=this.navigationRequest;
   const active=()=>this.active&&this.enabled&&path===this.path&&request===this.navigationRequest;
   void this.run(async()=>{
    await closing;
    if(!active()||this.selected!==heading.key)return;
    const id=await this.service.ensureHeadingSection(path,{source:document.source,heading});
    if(!active())return;
    this.selected=id;
    if(this.mode==='reader')this.startReader={path,id,request};
    await this.refresh(true);
   }).finally(()=>{button.disabled=false;});
  };
  this.focusChosenView();
 }
 private startReader?:{path:string;id:string;request:number};
 private get editing():boolean{return this.native.editing||this.reader.editing;}
 private async flushThoughts():Promise<void>{if(this.mode==='reader')await this.reader.flush();else await this.native.flush();}
 private async closeThoughts():Promise<void>{if(this.mode==='reader')await this.reader.close();else{await this.native.flush();await this.native.rememberSelection();await this.native.close();}}
 private async retireThoughts():Promise<void>{this.reader.retire();await this.native.retire();}
 private async shutdownThoughts():Promise<void>{await this.reader.close();await this.native.shutdown();}
 private async renderThoughts(document:CompanionDocument,section:CompanionSection):Promise<void>{
  const mode=this.mode,path=this.path,request=++this.thoughtRenderRequest,revision=this.readPath===path?this.readRevision:this.service.pair(path)?.revision;
  const current=()=>request===this.thoughtRenderRequest&&this.path===path&&this.mode===mode&&this.selected===section.id;
  const fresh=()=>{if(this.held||this.dragging){this.pending=true;return false;}if(revision===this.service.pair(path)?.revision)return true;this.fingerprint='';void this.refresh(true);return false;};
  if(mode==='reader'){await this.native.close();if(this.reader.editing&&this.reader.isShowing(path,section.id))return;await this.reader.flush();if(current()&&fresh()){this.reader.render(path,document,section);this.focusChosenView();
   const start=this.startReader;
   this.startReader=undefined;
   if(start&&start.request===this.navigationRequest&&start.path===path&&start.id===section.id&&!section.raw.trim())this.reader.add();}}
  else{await this.reader.close();if(current()&&fresh()){await this.native.render(path,document,section,mode);if(current())this.focusChosenView();}}
 }
 private selectPosition(document:CompanionDocument):void{
  if(!this.followCursor||this.editing||this.held||this.dragging||this.navigating)return;if(document.organization==='free'&&(!this.selected||this.selected===freeThoughts(document)?.id))return;const line=this.service.currentPosition(document.source);if(line===undefined)return;const selected=this.service.sectionAt(this.path,line)??document.sections.filter(section=>section.state==='linked'&&section.base&&section.base.line<=line).at(-1)?.id;if(selected)this.selected=selected;
 }
 private followPosition():void{if(!this.document||!this.active||!this.followCursor||this.editing||this.held||this.dragging||this.navigating)return;const before=this.selected;this.selectPosition(this.document);if(before!==this.selected){this.paint(this.document);this.navigation.reveal(this.selected);}}
 private async chooseSection(section:CompanionSection):Promise<void>{
  const request=++this.navigationRequest,path=this.path;this.navigating=true;if(this.cursorTimer)window.clearTimeout(this.cursorTimer);this.cursorTimer=undefined;
  try{if(this.document?.unavailableFiles?.[this.selected])await this.retireThoughts();else await this.flushThoughts();if(request!==this.navigationRequest||path!==this.path||!this.active)return;this.selected=section.id;if(this.outlineDocument)this.navigation.render(this.outlineDocument,this.selected,path,this.outlineDocument.storage?.mode==='sections');else if(this.document)this.paint(this.document);await this.goToSource(section,request);}
  finally{if(request===this.navigationRequest)this.navigating=false;}
 }
 private async chooseHeading(heading:NavigationHeading):Promise<void>{
  const request=++this.navigationRequest,path=this.path;this.navigating=true;try{await this.flushThoughts();if(request!==this.navigationRequest||path!==this.path||!this.active)return;const selected=heading.kind==='marker'?this.service.sectionAt(path,this.service.sourceLine(path,heading.key)??heading.line):heading.key;if(selected){this.selected=selected;if(this.outlineDocument)this.navigation.render(this.outlineDocument,this.selected,path,this.outlineDocument.storage?.mode==='sections');else if(this.document)this.paint(this.document);}await this.goToHeading(heading.key,heading.line,request);}finally{if(request===this.navigationRequest)this.navigating=false;}
 }
 private async goToSource(section:CompanionSection,request=this.navigationRequest):Promise<void>{
  if(section.state!=='linked'||!section.base)return;await this.goToHeading(section.id,section.base.line,request);
 }
 private async goToHeading(key:string,fallback:number,request=this.navigationRequest):Promise<void>{
  const document=this.outlineDocument??this.document;if(!document)return;const path=this.path,source=document.source,line=this.service.sourceLine(path,key)??fallback;
  this.service.position(source,line);const file=this.app.vault.getFileByPath(source);if(!file)return;
  let opening=this.openingSources.get(source),leaf=opening?.leaf??this.app.workspace.getLeavesOfType('markdown').find(leaf=>(leaf.view as {file?:{path:string}}).file?.path===file.path);
  if(!leaf){leaf=this.app.workspace.getLeaf('tab');opening={leaf,ready:leaf.openFile(file,{active:false})};this.openingSources.set(source,opening);}
  if(opening){try{await opening.ready;}finally{if(this.openingSources.get(source)===opening)this.openingSources.delete(source);}}else await leaf.loadIfDeferred();
  if(path!==this.path||request!==this.navigationRequest)return;const view=leaf.view as import('obsidian').MarkdownView;
  if(view.getMode()==='preview')view.setEphemeralState({line});else{view.editor.setCursor({line,ch:0});view.editor.scrollIntoView({from:{line,ch:0},to:{line,ch:0}},true);}this.service.position(source,line);
 }
 private reviewSection(document:CompanionDocument,section:CompanionSection):void{
  this.review.createDiv({text:t('companion.reviewHelp')});const select=this.review.createEl('select',{attr:{'aria-label':t('companion.assignTo')}});select.createEl('option',{value:'',text:t('companion.detached')});for(const candidate of document.sections.filter(s=>s.state==='linked'))select.createEl('option',{value:candidate.id,text:candidate.title});const apply=this.review.createEl('button',{text:t('companion.resolve')});apply.onclick=()=>{void this.run(()=>this.service.resolve(this.path,section.id,select.value||undefined));};
 }
 private showError(error:unknown):void{if(this.mode==='reader'&&this.reader.reports(error)||this.mode!=='reader'&&this.native.reports(error))this.message.empty();else this.message.setText(String(error));}
 async run(action:()=>unknown):Promise<void>{try{await action();this.message.empty();this.fingerprint='';await this.refresh();}catch(error){this.showError(error);}}
 async flush():Promise<void>{await this.navigation.flush();await this.flushThoughts();await this.service.flush();}
 async shutdown():Promise<void>{await this.navigation.flush();const errors=await settleSteps([()=>this.shutdownThoughts(),()=>this.service.flush()]);if(errors.length)throw new AggregateError(errors,t('companion.closeFailed'));}
 private dialog(modal:Modal):void{this.dialogs.add(modal);const close=modal.onClose.bind(modal);modal.onClose=()=>{this.dialogs.delete(modal);close();};modal.open();}
 toggleFullscreen():void{if(this.fullscreen){this.fullscreen.close();return;}const parent=this.root.parentElement!,next=this.root.nextSibling,modal=this.fullscreen=new Modal(this.app);modal.setTitle(t('companion.title'));modal.modalEl.addClass('em-mm-fullscreen');modal.onOpen=()=>modal.contentEl.append(this.root);modal.onClose=()=>{parent.insertBefore(this.root,next?.parentNode===parent?next:null);this.fullscreen=undefined;};modal.open();}
}
