import {Home} from './home/register';
import {receiveAgencyResult} from './agency/execution';
import {ShortcutRuns} from './shortcuts/runs';
import {registerShortcutCallbacks} from './shortcuts/register';
import {CompanionService} from './companion/service';
import {registerCompanionLive} from './companion/live';
import {registerCompanionCommands} from './companion/register';
import {TetradStore} from './tetrad/patterns';
import {registerTetrad} from './tetrad/register';
import {defaultTetradFormat} from './tetrad/preferences';
import type {TetradProcessor} from './tetrad/processor';
import {t as tr} from './i18n';
import {getLanguage, Notice, setTooltip, type Command} from 'obsidian';
import {registerActiveDocument} from './active-document';
import type {JournalEntry, Settings} from './types';
import {migrateSettings} from './config';
import {registerGraphBases} from './graph/bases';
import {renamedPath} from './graph/rename';
import {EmergenceController} from './controller';
import {EmergenceSettingsTab} from './settings';
import type {EmergenceView} from './ui/view';
import {WorkspaceViews} from './ui/workspace-views';
import type {Tab} from './ui/panel';
import {registerMermaidNoteControls,refreshDiagramControls} from './mermaid/note-controls';
import {registerArgdown} from './argdown/note-controls';
import {ARGDOWN_EXAMPLES} from './argdown/blocks';
import {MermaidLibrary} from './mermaid/library';
import {EomeHost} from './eome/host';
import {initializeLanguage,locale,type TranslationKey} from './i18n';
import {TemplateFolders} from './diagrams/template-folders';
import {featureEnabled,anyFeatureEnabled,knowledgeFeaturesEnabled,type Feature} from './features';
import {localizedCommand,refreshCommandLanguage} from './i18n/commands';

export default class EmergencePlugin extends EomeHost {
 settings!: Settings;
 controller!: EmergenceController;
 mermaidLibrary!: MermaidLibrary;
 argdownLibrary!: MermaidLibrary;
 tetradStore!:TetradStore;
 companionService!:CompanionService;
 shortcutRuns!:ShortcutRuns;
 home!:Home;
 workspaces!:WorkspaceViews;
 private saves:Promise<void>=Promise.resolve();
 private tetradProcessor?:TetradProcessor;
 templateFolders!:TemplateFolders;
 private journal: JournalEntry[] = [];
 private ribbon?:HTMLElement;
 private knowledgeActive?:boolean;
 async onload(): Promise<void> {
  const coldLayout=!this.app.workspace.layoutReady;
  let disposed=false;this.register(()=>{disposed=true;});
  const loaded: unknown = await this.loadData();
  if(disposed)return;
  const data = loaded && typeof loaded === 'object' ? loaded as {settings?: unknown; journal?: JournalEntry[]; mermaidLibrary?: unknown; argdownLibrary?: unknown; tetrader?:unknown;companion?:unknown;shortcutRuns?:unknown} : {};
  this.settings = migrateSettings(data.settings);
  initializeLanguage(this.settings.uiLanguage ?? 'auto', getLanguage());
  this.setEomeNotation(this.settings.eomeNotation??'de');
  this.initializeEome(locale());
  this.journal = Array.isArray(data.journal) ? data.journal : [];
  this.mermaidLibrary = new MermaidLibrary(data.mermaidLibrary, () => this.saveSettings());
  this.argdownLibrary = new MermaidLibrary(data.argdownLibrary, () => this.saveSettings(), ARGDOWN_EXAMPLES);
  this.tetradStore=new TetradStore(data.tetrader,()=>this.saveSettings());
  this.companionService=this.addChild(new CompanionService(this.app,data.companion,()=>this.settings,()=>this.saveSettings(),this));
  registerCompanionLive(this,this.companionService);
  registerCompanionCommands(this,this.companionService,()=>this.open('companion'));
  this.templateFolders=this.addChild(new TemplateFolders(this.app,()=>this.settings,{mermaid:this.mermaidLibrary,argdown:this.argdownLibrary}));
  this.controller = new EmergenceController(this.app, () => this.settings, async entries => {this.journal = entries; await this.saveSettings();}, this.journal, () => this.saveSettings());
  registerGraphBases(this);
  const c = this.controller;
  this.shortcutRuns=new ShortcutRuns(data.shortcutRuns,()=>this.saveSettings(),()=>c.notify());c.shortcutRuns=this.shortcutRuns;
  // Remove chat records written by older versions, including interrupted requests.
  if(Array.isArray(data.shortcutRuns)&&data.shortcutRuns.length!==this.shortcutRuns.items.length){
   await this.saveData({...data,shortcutRuns:this.shortcutRuns.snapshot()});
  }
  this.shortcutRuns.resultReceived=run=>receiveAgencyResult(c,run);
  registerShortcutCallbacks(this,this.shortcutRuns,async()=>{await this.open('analysis');});
  this.registerHoverLinkSource('emergence-synopsis',{display:tr("common.emergence_context"),defaultMod:true});
  this.workspaces=new WorkspaceViews(this,c,this.mermaidLibrary,this.argdownLibrary,this.tetradStore,this.companionService);this.workspaces.register();
  this.home=new Home(this);
  registerMermaidNoteControls(this, async (file, index) => {if(!featureEnabled(this.settings,'mermaid'))return;const view = await this.open('mermaid'); if (view) { await view.mermaidPanel?.openBlock(file, index);}}, error => new Notice(error instanceof Error ? error.message : String(error)),()=>featureEnabled(this.settings,'mermaid'));
  registerArgdown(this, async (file, index) => {if(!featureEnabled(this.settings,'argdown'))return;const view = await this.open('argdown'); if (view) { await view.argdownPanel?.openBlock(file, index);}}, error => new Notice(error instanceof Error ? error.message : String(error)),()=>featureEnabled(this.settings,'argdown'));
  this.tetradProcessor=registerTetrad(this,this.tetradStore,()=>featureEnabled(this.settings,'tetrad'),async(file,index)=>{const view=await this.open('tetrad');if(view){await view.tetradPanel?.openBlock(file,index);}},()=>this.open('tetrad'),()=>defaultTetradFormat(this.settings));
  this.addSettingTab(new EmergenceSettingsTab(this.app, this));
  this.ribbon=this.addRibbonIcon('network', tr("common.open_emergence"), () => {void c.run(() => this.open());});
  this.ribbon.addClass('em-ribbon');
  this.localizedCommand("common.open_knowledge_graph_and_analysis",{id: 'open-workspace', callback: () => {c.captureActive(); void c.run(() => this.open());}});
  this.localizedCommand("common.open_argdown_editor",{id: 'open-argdown-editor', callback: () => {void c.run(async () => {await this.open('argdown');});}});
  this.localizedCommand("common.open_mermaid_editor",{id: 'open-mermaid-editor', callback: () => {void c.run(async () => {await this.open('mermaid');});}});
  this.localizedCommand("common.classify_current_note_locally",{id: 'analyze-current-note', editorCallback: (editor, view) => {
   if (!view.file) return; c.activePath = view.file.path; c.selection = editor.getSelection();
   void c.run(async () => {await this.open('analysis'); await c.analyze();});
  }});
  this.localizedCommand("common.cancel_running_model_request",{id: 'cancel-analysis', callback: () => c.cancel()});
  this.localizedCommand("common.refresh_breadcrumbs_and_graph",{id: 'refresh-graph', callback: () => {void c.run(async () => {await c.refreshKnowledgeGraph(true);});}});
  this.applyFeatures();
  const views=()=>this.workspaces.views();
  const graph=c.graph,refresh=graph.refresh;
  graph.enabled=()=>knowledgeFeaturesEnabled(this.settings);
  graph.visible=()=>views().some(view=>view.usesKnowledgeGraph);
  graph.interacting=()=>c.applyingIdea||views().some(view=>!!view.companionPanel?.draggingEntries);
  graph.onError=reason=>{void c.run(()=>{throw reason;});};
  this.registerEvent(this.app.workspace.on('active-leaf-change',()=>{if(graph.visible())graph.checkIntegration();}));
  // Breadcrumbs does not publish group-change events. Compare its small
  // descriptor list only while a visible graph references a group.
  this.registerInterval(window.setInterval(()=>{
   if(!graph.refresh.active&&graph.visible()&&Object.values(this.settings.synopsis?.sources??{}).some(src=>src&&'group' in src&&src.group))graph.checkIntegration();
  },3000));
  c.knowledgeViewOpened=()=>{graph.checkIntegration();refresh.show();};
  c.refreshKnowledgeGraph=force=>{graph.checkIntegration();return refresh.flush(force);};
  this.registerEvent(this.app.metadataCache.on('changed',(file,text)=>{refresh.metadataStarted();graph.fileChanged(file,text);}));
  this.registerEvent(this.app.metadataCache.on('resolve',file=>refresh.invalidate(false,'resolve',file.path)));
  this.registerEvent(this.app.metadataCache.on('resolved',()=>{graph.resolved=true;graph.checkIntegration();refresh.metadataResolved();}));
  this.registerEvent(this.app.vault.on('rename',(file,oldPath)=>{
   c.activePath=renamedPath(c.activePath,oldPath,file.path);
   for(const view of views())view.onNoteRename(oldPath,file.path);
   refresh.invalidate(false,'rename');
  }));
  this.registerEvent(this.app.vault.on('delete',()=>refresh.invalidate(false,'delete')));
  this.registerEvent(this.app.vault.on('create',()=>refresh.invalidate(false,'create')));
  registerActiveDocument(this,view=>{const {activePath,selection}=c;c.captureActive(view);if(activePath!==c.activePath||selection!==c.selection)c.notify();});
  this.registerEvent(this.app.workspace.on('css-change', () => {
   for(const view of views())view.refreshTheme();
  }));
  this.app.workspace.onLayoutReady(() => {
   if(disposed)return;
   void c.run(()=>this.home.activation.startup(coldLayout));
   this.companionService.start();void c.run(()=>this.workspaces.migrate());c.captureActive();
   if(knowledgeFeaturesEnabled(this.settings))void c.run(()=>graph.rebuild('startup'));
   void this.templateFolders.refresh('mermaid');void this.templateFolders.refresh('argdown');
  });
 }
 private localizedCommand(key:TranslationKey,definition:Omit<Command,'name'>):void{
  const gated:Record<string,Feature>={'open-mermaid-editor':'mermaid','open-argdown-editor':'argdown','analyze-current-note':'fieldIdeas','refresh-graph':'graph'},feature=gated[definition.id];
  const available=()=>feature?featureEnabled(this.settings,feature):definition.id==='open-workspace'?anyFeatureEnabled(this.settings):definition.id==='cancel-analysis'?!!this.controller.abort:true;
  if(definition.callback){const callback=definition.callback;definition={...definition,callback:undefined,checkCallback:checking=>{if(!available())return false;if(!checking)callback();return true;}};}
  else if(definition.editorCallback){const callback=definition.editorCallback;definition={...definition,editorCallback:undefined,editorCheckCallback:(checking,editor,view)=>{if(!available())return false;if(!checking)callback(editor,view);return true;}};}
  localizedCommand(this,key,definition);
 }
 async flushFeature(feature:Feature):Promise<void>{if(feature==='companion')await this.companionService.flush();for(const view of this.workspaces.views()){if(feature==='mermaid')await view.mermaidPanel?.flush();if(feature==='argdown')await view.argdownPanel?.flush();if(feature==='tetrad')await view.tetradPanel?.flush();if(feature==='companion')await view.companionPanel?.flush();}if(feature==='companion')await this.companionService.flush();}
 applyFeatures():void{
  const knowledge=knowledgeFeaturesEnabled(this.settings);if(this.knowledgeActive===false&&knowledge)void this.controller.run(()=>this.controller.graph.rebuild('enable'));this.knowledgeActive=knowledge;
  if(this.ribbon)this.ribbon.hidden=!anyFeatureEnabled(this.settings);
  for(const view of this.workspaces.views())view.applyFeatures();
  this.home?.refresh();
  if(featureEnabled(this.settings,'companion'))this.app.workspace.onLayoutReady(()=>this.companionService.resume());
  refreshDiagramControls(this);this.tetradProcessor?.update();
  for(const kind of ['mermaid','argdown'] as const)if(!featureEnabled(this.settings,kind))this.templateFolders.pause(kind);
 }
 applyLanguage():void{
  initializeLanguage(this.settings.uiLanguage??'auto',getLanguage());
  this.setEomeNotation(this.settings.eomeNotation??'de');
  this.setEomeLanguage(locale());
  this.home?.refresh();refreshCommandLanguage(this);this.tetradProcessor?.update();
  if(this.ribbon)setTooltip(this.ribbon,tr('common.open_emergence'));
  for(const view of this.workspaces.views())view.refreshLanguage();
  for(const leaf of this.app.workspace.getLeavesOfType('markdown'))for(const button of leaf.view.containerEl.querySelectorAll<HTMLElement>('.em-mm-open')){const label=button.dataset.emDiagramKind==='argdown'?tr('argdown.edit_in_argdown'):button.dataset.emDiagramKind==='tetrad'?tr('tetrad.edit'):tr('mermaid.edit_in_mermaid');button.setAttribute('aria-label',label);button.removeAttribute('title');}
 }
 async open(tab?:Tab):Promise<EmergenceView|undefined>{return this.workspaces.open(tab);}
 async saveSettings(): Promise<void> {const save=this.saves.then(()=>this.saveData({settings: this.settings, journal: this.journal, mermaidLibrary: this.mermaidLibrary.snapshot(), argdownLibrary: this.argdownLibrary.snapshot(), tetrader:this.tetradStore.snapshot(),companion:this.companionService.snapshot(),shortcutRuns:this.shortcutRuns?.snapshot()}));this.saves=save.catch(()=>{});await save;}
 onunload(): void {this.controller?.dispose();}
}
