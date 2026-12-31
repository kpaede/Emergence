import {HomeEditor,sections,pageTitle} from './home/settings';
import {workspaceTabs,workspaceLabel,configuredWorkspaceTabs} from './ui/workspace-model';
import {shortcutSettings} from './shortcuts/settings';
import {validateShortcuts,type ShortcutAction} from './shortcuts/model';
import {Notice, PluginSettingTab, type App, type Setting, type SettingDefinitionItem} from 'obsidian';
import type EmergencePlugin from './main';
import type {Settings} from './types';
import {locale,t as tr, type InterfaceLanguage} from './i18n';
import {graphSettings} from './ui/settings/features';
import {validateSettings} from './config';
import {clone, errorMessage} from './util';
import {button} from './ui/helpers';
import {modelSettings} from './ui/settings/model';
import {relationSettings} from './ui/settings/relations';
import {profileSettings, defaultProfileEditor} from './ui/settings/profiles';
import {dataSettings} from './ui/settings/data';
import type {SettingsContext} from './ui/settings/context';
import {settingsDefinitions, type SettingsSection} from './ui/settings/definitions';
import {validTemplateFolder,type TemplateKind} from './diagrams/template-notes';
import {features,featureEnabled,type Feature} from './features';
import {companionStorageDefaults,validStorage,defaultCompanionView,validCompanionView,companionOutlineSizeMode,companionCountOptions} from './companion/preferences';
import {outlineSettingDefinitions} from './companion/outline-settings';
import {isOutlineControl,outlineControlValue,outlineControlChange,type OutlineControlKey} from './companion/outline-preferences';
import {validOutlineSizeMode} from './companion/outline-size';
import {companionViews} from './companion/native-types';
import {defaultTetradFormat,validTetradFormat} from './tetrad/preferences';
import {appearanceDefinitions,displayField,setDisplayValue} from './tetrad/appearance-settings';
interface EditorMount {section:SettingsSection;body:HTMLElement;message:HTMLElement;saveButton:HTMLButtonElement;discardButton:HTMLButtonElement;cleanups:(()=>void)[]}
export class EmergenceSettingsTab extends PluginSettingTab {
 private homeDirty=false;private homeBase?:string;
 private draft?: Settings; private field = '';
 private profileEditor = defaultProfileEditor();
 private outlineSaves:Promise<void>=Promise.resolve();
 private dirty = false; private saving = false; private revision = 0; private mounts = new Set<EditorMount>();
 private shortcutEditors=new Set<()=>void>();
 constructor(app: App, private plugin: EmergencePlugin) {super(app, plugin);}
 getSettingDefinitions(): SettingDefinitionItem[] {
  const tetradFormats:Record<string,string>={bold:tr('tetrad.formatBold')};for(let level=1;level<=6;level++)tetradFormats['headings-'+level]=tr('tetrad.formatHeading',{level:'#'.repeat(level)});
  // Called for search indexing before the tab opens: no draft changes, I/O or model requests.
  return settingsDefinitions((setting, section) => this.renderEditor(setting, section),
   this.plugin.controller.graph.snapshot.fields, this.plugin.settings.profiles.map(profile => profile.name), {
    home:[
     {name:tr('home.enabled'),control:{type:'toggle',key:'home_enabled',defaultValue:false,disabled:()=>this.saving}},
     {name:tr('home.startup'),control:{type:'toggle',key:'home_openOnStartup',defaultValue:false,disabled:()=>this.saving}},
     ...sections.map(section=>({type:'page' as const,name:pageTitle(section),items:[{name:pageTitle(section),aliases:['Home','OpenTodo','Templater','Notebook Navigator'],render:(setting:Setting)=>this.renderEditor(setting,section)}]})),
    ],
    workspace:workspaceTabs.map(tab=>({name:workspaceLabel(tab),aliases:['Cmd+P','Ctrl+P','Tabs','Ansichten','Open views'],control:{type:'toggle',key:'openView_'+tab,defaultValue:['companion','graph','analysis'].includes(tab),disabled:()=>this.saving}})),
    notation:{name:locale()==='de'?'Standardnotation der Argumentationswerkstatt':'Default argument workshop notation',control:{type:'dropdown',key:'eomeNotation',defaultValue:'de',options:{de:'Deutsch',en:'English'},disabled:()=>this.saving}},
    language: {name:tr('settings.language'),desc:tr('settings.languageDescription'),aliases:['Sprache','Language','Deutsch','English'],control:{type:'dropdown',key:'uiLanguage',defaultValue:'auto',options:{auto:tr('settings.languageAutomatic'),de:'Deutsch',en:'English'},disabled:()=>this.saving}},
    graph:[this.enableDefinition('graph'),{name:tr('settings.graphEditor'),aliases:[...this.plugin.controller.graph.snapshot.fields,tr('settings.graphLabel'),tr('settings.graphPosition'),tr('settings.graphDepth'),tr('settings.hideCompanionBacklinks'),'Bases','Markdown',tr('settings.hideDuplicateBacklinks'),tr('settings.showTags'),tr('settings.tagRoots'),'Notebook Navigator'],render:setting=>this.renderEditor(setting,'graph')}],
    fieldIdeas:[this.enableDefinition('fieldIdeas'),{name:tr('shortcuts.title'),aliases:['Shortcuts','Kurzbefehle','iOS','iPad'],render:setting=>this.renderShortcutEditor(setting)}],
    mermaid:this.diagramDefinitions('mermaid'),
    argdown:this.diagramDefinitions('argdown'),
    tetrad:[this.enableDefinition('tetrad'),{name:tr('tetrad.title'),desc:tr('tetrad.editorHelp')},
     {name:tr('tetrad.defaultFormat'),desc:tr('tetrad.defaultFormatHelp'),control:{type:'dropdown',key:'tetrad_format',defaultValue:'headings-2',options:tetradFormats,disabled:()=>this.saving}},...appearanceDefinitions(()=>this.saving)],
    companion:this.companionDefinitions(),
    search:[this.enableDefinition('search'),{name:tr('settings.search'),desc:tr('settings.searchPreferences')}],
   });
 }
 private enableDefinition(feature:Feature):SettingDefinitionItem{return {name:tr('settings.featureEnabled'),desc:tr('settings.featureEnabledHelp'),control:{type:'toggle',key:'feature_'+feature,defaultValue:true,disabled:()=>this.saving}};}
 private companionDefinitions():SettingDefinitionItem[]{return [this.enableDefinition('companion'),
  {name:tr('companion.defaultView'),desc:tr('companion.defaultViewHelp'),control:{type:'dropdown',key:'companion_defaultView',defaultValue:'reader',options:Object.fromEntries(companionViews.map(mode=>[mode,tr(`companion.${mode}`)])),disabled:()=>this.saving}},
  {name:tr('companion.outlineSizes'),desc:tr('companion.outlineSizesHelp'),aliases:['Zeichen','Balken','Abschnittslänge','Character count','Section size'],control:{type:'dropdown',key:'companion_outlineSizes',defaultValue:'off',options:{off:tr('companion.outlineSizesOff'),section:tr('companion.outlineSizesSection'),subtree:tr('companion.outlineSizesSubtree')},disabled:()=>this.saving}},
  {name:tr('companion.countWhitespace'),desc:tr('companion.countWhitespaceHelp'),control:{type:'toggle',key:'companion_countWhitespace',defaultValue:true,disabled:()=>this.saving}},
  {name:tr('companion.countFootnotes'),desc:tr('companion.countFootnotesHelp'),control:{type:'toggle',key:'companion_countFootnotes',defaultValue:true,disabled:()=>this.saving}},
  ...outlineSettingDefinitions(this.plugin.settings,()=>this.saving),
  {name:tr('companion.storageDefaults'),desc:tr('companion.defaultsHelp')},
  {name:tr('companion.storageMode'),control:{type:'dropdown',key:'companion_mode',defaultValue:'document',options:{document:tr('companion.oneDocument'),sections:tr('companion.perHeading')},disabled:()=>this.saving}},
  {name:tr('companion.storageLocation'),control:{type:'dropdown',key:'companion_location',defaultValue:'subfolder',options:{beside:tr('companion.beside'),subfolder:tr('companion.subfolder'),folder:tr('companion.separateFolder')},disabled:()=>this.saving}},
  {name:tr('companion.subfolderName'),desc:tr('companion.subfolderHelp'),control:{type:'text',key:'companion_subfolder',defaultValue:'Companions',disabled:()=>this.saving}},
  {name:tr('companion.folder'),desc:tr('companion.folderHelp'),control:{type:'folder',key:'companion_folder',defaultValue:'Companions',includeRoot:true,filter:folder=>validTemplateFolder(folder.path,this.app.vault.configDir),disabled:()=>this.saving}},
 ];}
 private diagramDefinitions(kind:TemplateKind):SettingDefinitionItem[]{
  const library=kind==='mermaid'?this.plugin.mermaidLibrary:this.plugin.argdownLibrary;
  return [this.enableDefinition(kind),{name:tr(`settings.${kind}`),desc:tr('settings.diagramPreferences')},{name:tr('labels.templates'),desc:tr('settings.templates',{count:library.list().length})},
   {name:tr('settings.templateFolder'),desc:tr('settings.templateFolderHelp'),control:{type:'folder',key:kind+'TemplateFolder',defaultValue:'',includeRoot:false,filter:folder=>validTemplateFolder(folder.path,this.app.vault.configDir),disabled:()=>this.saving}},
   {name:tr('settings.templateFolderRefresh'),desc:library.folderStatus||tr('settings.templateFolderCount',{count:library.list().filter(item=>item.path).length}),render:setting=>{setting.addButton(button=>button.setButtonText(tr('settings.templateFolderRefresh')).onClick(()=>{void this.plugin.controller.run(async()=>{await library.refresh();this.update();});}));}}];
 }
 override getControlValue(key:string):unknown{if(key==='home_enabled'||key==='home_openOnStartup')return this.plugin.settings.home?.[key==='home_enabled'?'enabled':'openOnStartup']??false;if(key==='eomeNotation')return this.plugin.settings.eomeNotation??'de';const tab=workspaceTabs.find(tab=>key==='openView_'+tab);if(tab)return configuredWorkspaceTabs(this.plugin.settings).includes(tab);if(isOutlineControl(key))return outlineControlValue(this.plugin.settings,key);if(key==='hideCompanionBacklinks')return this.plugin.settings.hideCompanionBacklinks!==false;const display=displayField(key);if(display)return this.plugin.tetradStore.display[display];const feature=features.find(feature=>key==='feature_'+feature);if(feature)return featureEnabled(this.plugin.settings,feature);if(key==='tetrad_format')return defaultTetradFormat(this.plugin.settings);if(key==='companion_defaultView')return defaultCompanionView(this.plugin.settings);if(key==='companion_outlineSizes')return companionOutlineSizeMode(this.plugin.settings);if(key==='companion_countWhitespace')return companionCountOptions(this.plugin.settings).whitespace;if(key==='companion_countFootnotes')return companionCountOptions(this.plugin.settings).footnotes;if(key.startsWith('companion_'))return companionStorageDefaults(this.plugin.settings)[key.slice(10) as keyof import('./companion/model').StorageOptions];if(key==='mermaidTemplateFolder'||key==='argdownTemplateFolder')return this.plugin.settings.templateFolders?.[key==='mermaidTemplateFolder'?'mermaid':'argdown']??'';return super.getControlValue(key);}
 private async setTemplateFolder(kind:TemplateKind,path:string):Promise<void>{
  path=path.trim().replace(/\/+$/u,'');if(!validTemplateFolder(path,this.app.vault.configDir))throw new Error(tr('settings.invalidTemplateFolder'));
  const previous=this.plugin.settings.templateFolders;this.saving=true;this.updateSave();this.refreshDomState();
  try{this.plugin.settings.templateFolders={...previous,[kind]:path};await this.plugin.saveSettings();if(this.draft)this.draft.templateFolders={...this.draft.templateFolders,[kind]:path};}
  catch(error){this.plugin.settings.templateFolders=previous;throw error;}
  finally{this.saving=false;this.updateSave();this.refreshDomState();}
  await this.plugin.templateFolders.refresh(kind);
 }
 async flushPreferences():Promise<void>{await this.outlineSaves;}
 private saveOutlinePreference(key:OutlineControlKey,value:unknown):Promise<void>{
  const save=this.outlineSaves.then(async()=>{
   const previous=this.plugin.settings.companion,change=outlineControlChange(this.plugin.settings,key,value);this.plugin.settings.companion=change.companion;
   try{await this.plugin.saveSettings();if(this.draft)this.draft.companion=clone(this.plugin.settings.companion);}
   catch(error){if(this.plugin.settings.companion===change.companion)this.plugin.settings.companion=previous;else if(this.plugin.settings.companion?.[change.field]===change.value)this.plugin.settings.companion={...this.plugin.settings.companion,[change.field]:change.previous};throw error;}
   if(key==='companion_showCompletedCheckboxes'||key==='companion_openCheckboxColor'||key==='companion_completedCheckboxColor')for(const view of this.plugin.workspaces?.views()??[])view.companionPanel?.refreshCheckboxMarkers();
   if(key==='companion_markerRefreshSeconds')for(const view of this.plugin.workspaces?.views()??[])view.companionPanel?.refreshOutlineSizes();
  });this.outlineSaves=save.catch(()=>{});return save;
 }
 override async setControlValue(key:string,value:unknown):Promise<void> {
  if(key==='home_enabled'||key==='home_openOnStartup'){
   if(this.saving||typeof value!=='boolean')return;
   const field=key==='home_enabled'?'enabled':'openOnStartup',previous=this.plugin.settings.home!;
   this.saving=true;this.refreshDomState();
   try{
    this.plugin.settings.home={...previous,[field]:value};await this.plugin.saveSettings();
    if(this.draft?.home)this.draft.home[field]=value;
    if(this.homeBase===JSON.stringify(previous))this.homeBase=JSON.stringify(this.plugin.settings.home);
    this.plugin.home.refresh();
   }catch(error){this.plugin.settings.home=previous;throw error;}
   finally{this.saving=false;this.refreshDomState();}
   return;
  }
  const tab=workspaceTabs.find(tab=>key==='openView_'+tab);
  if(tab&&typeof value==='boolean'&&!this.saving){
   const previous=this.plugin.settings.workspaceViews,selected=new Set(configuredWorkspaceTabs(this.plugin.settings));if(value)selected.add(tab);else selected.delete(tab);
   this.saving=true;this.updateSave();this.refreshDomState();
   try{this.plugin.settings.workspaceViews=workspaceTabs.filter(tab=>selected.has(tab));await this.plugin.saveSettings();if(this.draft)this.draft.workspaceViews=[...this.plugin.settings.workspaceViews];}
   catch(error){this.plugin.settings.workspaceViews=previous;throw error;}finally{this.saving=false;this.updateSave();this.refreshDomState();}return;
  }
  if(isOutlineControl(key))return this.saveOutlinePreference(key,value);
  await this.flushPreferences();
  if(key==='hideCompanionBacklinks'&&!this.saving){
   if(typeof value!=='boolean')throw new Error(tr('settings.invalidBacklinkFilter'));const previous=this.plugin.settings.hideCompanionBacklinks;this.saving=true;this.updateSave();this.refreshDomState();
   try{this.plugin.settings.hideCompanionBacklinks=value;await this.plugin.saveSettings();if(this.draft)this.draft.hideCompanionBacklinks=value;}catch(error){this.plugin.settings.hideCompanionBacklinks=previous;throw error;}finally{this.saving=false;this.updateSave();this.refreshDomState();}
   for(const view of this.plugin.workspaces?.views()??[])view.refreshBacklinks();return;
  }
  if((key==='companion_countWhitespace'||key==='companion_countFootnotes')&&!this.saving){
   if(typeof value!=='boolean')throw new Error(tr('companion.invalidCountOption'));const previous=this.plugin.settings.companion,field=key==='companion_countWhitespace'?'countWhitespace':'countFootnotes';this.saving=true;this.updateSave();this.refreshDomState();
   try{this.plugin.settings.companion={...previous,storage:companionStorageDefaults(this.plugin.settings),[field]:value};await this.plugin.saveSettings();if(this.draft)this.draft.companion=clone(this.plugin.settings.companion);}catch(error){this.plugin.settings.companion=previous;throw error;}finally{this.saving=false;this.updateSave();this.refreshDomState();}
   for(const view of this.plugin.workspaces?.views()??[])view.companionPanel?.refreshOutlineSizes();return;
  }
  const display=displayField(key);if(display&&!this.saving){
   this.saving=true;this.updateSave();this.refreshDomState();
   try{await setDisplayValue(this.plugin.tetradStore,display,value);}finally{this.saving=false;this.updateSave();this.refreshDomState();}return;
  }
  if(key==='tetrad_format'&&!this.saving){
   if(!validTetradFormat(value))throw new Error(tr('tetrad.invalidFormat'));const previous=this.plugin.settings.tetrad;this.saving=true;this.updateSave();this.refreshDomState();
   try{this.plugin.settings.tetrad={format:value};await this.plugin.saveSettings();if(this.draft)this.draft.tetrad={format:value};}catch(error){this.plugin.settings.tetrad=previous;throw error;}finally{this.saving=false;this.updateSave();this.refreshDomState();}
   for(const view of this.plugin.workspaces?.views()??[])await view.tetradPanel?.updateDefaultFormat();return;
  }
  if(key.startsWith('companion_')&&typeof value==='string'&&!this.saving){
   if(key==='companion_outlineSizes'){
    if(!validOutlineSizeMode(value))throw new Error(tr('companion.invalidOutlineSizes'));const previous=this.plugin.settings.companion;this.saving=true;this.updateSave();this.refreshDomState();
    try{this.plugin.settings.companion={...previous,storage:companionStorageDefaults(this.plugin.settings),outlineSizes:value};await this.plugin.saveSettings();if(this.draft)this.draft.companion=clone(this.plugin.settings.companion);}catch(error){this.plugin.settings.companion=previous;throw error;}finally{this.saving=false;this.updateSave();this.refreshDomState();}
    for(const view of this.plugin.workspaces?.views()??[])view.companionPanel?.refreshOutlineSizes();return;
   }
   if(key==='companion_defaultView'){
    if(!validCompanionView(value))throw new Error(tr('companion.invalidView'));const previous=this.plugin.settings.companion;this.saving=true;this.updateSave();this.refreshDomState();
    try{this.plugin.settings.companion={...previous,storage:companionStorageDefaults(this.plugin.settings),defaultView:value};await this.plugin.saveSettings();if(this.draft)this.draft.companion=clone(this.plugin.settings.companion);}catch(error){this.plugin.settings.companion=previous;throw error;}finally{this.saving=false;this.updateSave();this.refreshDomState();}return;
   }
   const field=key.slice(10);if(!['mode','location','folder','subfolder'].includes(field))return;
   const storage={...companionStorageDefaults(this.plugin.settings),[field]:value.trim()};if(!validStorage(storage))throw new Error(tr('companion.invalidStorage'));
   const previous=this.plugin.settings.companion;this.saving=true;this.updateSave();this.refreshDomState();
   try{this.plugin.settings.companion={...previous,storage};await this.plugin.saveSettings();if(this.draft)this.draft.companion=clone(this.plugin.settings.companion);}catch(error){this.plugin.settings.companion=previous;throw error;}finally{this.saving=false;this.updateSave();this.refreshDomState();}return;
  }
  const feature=features.find(feature=>key==='feature_'+feature);
  if(feature&&typeof value==='boolean'&&!this.saving){
   this.saving=true;this.updateSave();this.refreshDomState();const previous=this.plugin.settings.features;
   try{if(!value)await this.plugin.flushFeature(feature);this.plugin.settings.features={...previous,[feature]:value};await this.plugin.saveSettings();if(this.draft)this.draft.features={...this.draft.features,[feature]:value};}
   catch(error){this.plugin.settings.features=previous;throw error;}
   finally{this.saving=false;this.updateSave();this.refreshDomState();}
   this.plugin.applyFeatures();if(feature==='mermaid'||feature==='argdown')await this.plugin.templateFolders.refresh(feature);this.update();return;
  }
  if((key==='mermaidTemplateFolder'||key==='argdownTemplateFolder')&&typeof value==='string'&&!this.saving){await this.setTemplateFolder(key==='mermaidTemplateFolder'?'mermaid':'argdown',value);return;}
  if(key==='eomeNotation' && (value==='de'||value==='en')&&!this.saving){
   const previous=this.plugin.settings.eomeNotation;this.saving=true;
   try{this.plugin.settings.eomeNotation=value;await this.plugin.saveSettings();this.plugin.setEomeNotation(value);if(this.draft)this.draft.eomeNotation=value;}
   catch(error){this.plugin.settings.eomeNotation=previous;throw error;}
   finally{this.saving=false;this.refreshDomState();}
   return;
  }
  if(key!=='uiLanguage'||typeof value!=='string'||!['auto','de','en'].includes(value)||this.saving)return;
  const previous=this.plugin.settings.uiLanguage;this.saving=true;this.updateSave();this.refreshDomState();
  try {this.plugin.settings.uiLanguage=value as InterfaceLanguage;await this.plugin.saveSettings();if(this.draft)this.draft.uiLanguage=this.plugin.settings.uiLanguage;}
  catch(error){this.plugin.settings.uiLanguage=previous;throw error;}
  finally{this.saving=false;this.updateSave();this.refreshDomState();}
  this.plugin.applyLanguage();this.update();new Notice(tr('settings.languageSaved'));
 }
 // Obsidian also hides the tab during native sub-page navigation. Only explicit Save/Discard ends the draft.
 hide(): void {for(const mount of this.mounts)this.cleanup(mount);this.mounts.clear();for(const dispose of this.shortcutEditors)dispose();this.shortcutEditors.clear();}
 private renderShortcutEditor(setting:Setting):()=>void{
  const host=setting.settingEl;host.empty();host.removeClass('setting-item');host.addClass('em-settings','em-settings-editor');
  const cleanup=shortcutSettings({host,actions:()=>this.plugin.settings.shortcuts??[],save:actions=>this.saveShortcuts(actions)});
  const dispose=()=>{cleanup();this.shortcutEditors.delete(dispose);};this.shortcutEditors.add(dispose);return dispose;
 }
 private async saveShortcuts(actions:ShortcutAction[]):Promise<void>{
  if(this.saving)throw new Error(tr('common.a_write_operation_is_already_running'));
  validateShortcuts(actions);this.saving=true;this.updateSave();this.refreshDomState();
  const previous=this.plugin.settings.shortcuts;
  try{
   this.plugin.settings.shortcuts=clone(actions);await this.plugin.saveSettings();
   // Keep unrelated profile/model drafts; saving them later must not restore old shortcuts.
   if(this.draft){this.draft.shortcuts=clone(actions);this.dirty=JSON.stringify(this.draft)!==JSON.stringify(this.plugin.settings);this.revision++;}
   this.plugin.controller.notify();
  }catch(error){this.plugin.settings.shortcuts=previous;throw error;}
  finally{this.saving=false;this.updateSave();this.refreshDomState();}
 }
 private cleanup(mount:EditorMount):void{for(const dispose of mount.cleanups)dispose();mount.cleanups=[];}
 private renderEditor(setting: Setting, section: SettingsSection): () => void {
  this.draft ??= clone(this.plugin.settings);
  if(!this.homeDirty&&this.plugin.settings.home){this.draft.home=clone(this.plugin.settings.home);this.homeBase=JSON.stringify(this.draft.home);}
  // Children are native Setting rows; the composite editor must not add another row frame.
  const host = setting.settingEl; host.empty(); host.removeClass('setting-item'); host.addClass('em-settings', 'em-settings-editor');
  const body = host.createDiv({cls: 'em-settings-body'}),footer = host.createDiv({cls: 'em-settings-footer'});
  const message = footer.createDiv({cls: 'em-muted', attr: {role: 'status', 'aria-live': 'polite'}}),actions = footer.createDiv({cls: 'em-actions'});
  const discardButton=button(actions, tr("settings.discard_draft"), () => {if(this.saving)return;this.draft = clone(this.plugin.settings);this.homeDirty=false;this.homeBase=JSON.stringify(this.draft.home);this.revision++;this.dirty = false; this.refreshEditors(); this.report(tr("settings.draft_discarded")); this.updateSave();},this.saving);
  const saveButton = button(actions, tr("settings.save_changes"), () => {void this.save();}, this.saving||!this.dirty); saveButton.addClass('mod-cta');
  const mount:EditorMount={section,body,message,saveButton,discardButton,cleanups:[]};this.mounts.add(mount);this.renderBody(mount);
  // Search can mount several editors together. Each owns its body and lifecycle.
  return () => {this.cleanup(mount);this.mounts.delete(mount);};
 }
 private refreshEditors():void {for(const mount of this.mounts)this.renderBody(mount);}
 private renderBody(mount:EditorMount): void {
  if (!this.draft || !this.mounts.has(mount)) return;
  this.cleanup(mount);mount.body.empty(); mount.body.scrollTop = 0;
  const context: SettingsContext = {host: mount.body, draft: this.draft, controller: this.plugin.controller,
   changed: () => {if(!this.mounts.has(mount))return;this.dirty = true;this.revision++; this.updateSave(); this.report(tr("settings.unsaved_changes"));},
   refresh: () => this.refreshEditors(),report: (message, error = false) => {if(this.mounts.has(mount))this.report(message,error,mount);},
   register:cleanup=>mount.cleanups.push(cleanup),
  };
  const home=sections.find(key=>key===mount.section);
  if(home)new HomeEditor({...context,changed:()=>{this.homeDirty=true;context.changed();}},home).render();
  if (mount.section === 'graph') graphSettings(context);
  if (mount.section === 'model') modelSettings(context);
  if (mount.section === 'relations') relationSettings(context, this.field, field => {this.field = field; this.renderBody(mount);});
  if (mount.section === 'profiles') profileSettings(context, this.profileEditor);
  if (mount.section === 'data') dataSettings(context);
 }
 private report(message:string,error=false,only?:EditorMount):void {
  for(const mount of only?[only]:this.mounts){mount.message.setText(message);mount.message.toggleClass('em-error',error);mount.message.setAttribute('role',error?'alert':'status');}
 }
 private updateSave():void {for(const mount of this.mounts){mount.saveButton.disabled=this.saving||!this.dirty;mount.discardButton.disabled=this.saving;}}
 private async save(): Promise<void> {
  if (!this.draft||this.saving) return;
  await this.flushPreferences();
  try {
   const currentDraft=this.draft,revision=this.revision;
   validateSettings(this.draft);
   const next = clone(this.draft);
   if(!this.homeDirty)next.home=this.plugin.settings.home;
   else if(this.homeBase!==JSON.stringify(this.plugin.settings.home))throw new Error(tr('home.changed'));
   // This editor does not edit per-note checkbox choices; keep choices made since it opened.
   next.assignment.fieldsByNote = {...next.assignment.fieldsByNote, ...this.plugin.settings.assignment.fieldsByNote};
   for (const profile of next.profiles) {const old = this.plugin.settings.profiles.find(p => p.id === profile.id); if (old && JSON.stringify(old) !== JSON.stringify(profile)) profile.version = Math.max(old.version, profile.version) + 1;}
   this.saving=true;this.updateSave();
   const previous = this.plugin.settings; this.plugin.settings = next;
   try {await this.plugin.saveSettings();} catch (error) {this.plugin.settings = previous; throw error;}
   if(this.homeDirty){this.homeBase=JSON.stringify(next.home);this.plugin.home.refresh();}
   if(this.draft===currentDraft&&this.revision===revision){this.draft=clone(next);this.dirty=false;this.homeDirty=false;}
   if (JSON.stringify([previous.assignment, previous.conceptFolders, previous.fieldDescriptions, previous.rules, previous.profiles,previous.endpoint,previous.model,previous.numCtx,previous.think]) !== JSON.stringify([next.assignment, next.conceptFolders, next.fieldDescriptions, next.rules, next.profiles,next.endpoint,next.model,next.numCtx,next.think])) this.plugin.controller.invalidateAssignments();
   this.plugin.controller.writer.invalidate();
   if(JSON.stringify([previous.rules,previous.fieldDescriptions])!==JSON.stringify([next.rules,next.fieldDescriptions]))await this.plugin.controller.graph.rebuild('settings');
   else this.plugin.controller.notify();
   if(previous.hideCompanionBacklinks!==next.hideCompanionBacklinks||JSON.stringify(previous.synopsis)!==JSON.stringify(next.synopsis))for(const view of this.plugin.workspaces?.views()??[])view.refreshBacklinks();
   this.refreshEditors(); this.report(this.dirty?tr("settings.saved_further_changes_are_still_unsaved"):tr("settings.changes_saved"));
  } catch (error) {this.report(errorMessage(error), true);} finally {this.saving=false;this.updateSave();}
 }
}
