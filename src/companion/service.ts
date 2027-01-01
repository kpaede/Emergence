import type {EomeHost} from '../eome/host';
import {withWorkbench,freeThoughts,assignableSection,type CompanionOrganization,type HeadingAssignment} from './workbench';
import {CalloutOutline} from './callout-outline';
import {StandaloneOutlines} from './standalone-outline';
import {updateNavigation} from './navigation-snapshot';
import {companionLayout,type CompanionLayout} from './layout';
import {CompanionTransactions} from './transactions';
import {storageOptions,readStored,readStoredForView,readStoredOutline,ensureFolder,targetFolder,freePath,planStorage,storageHeader,readStorage,resolveSource,type FileWrite} from './storage';
import {Component,parseYaml,type App,type CachedMetadata,type TFile} from 'obsidian';
import type {ChangeDesc,Text} from '@codemirror/state';
import {t} from '../i18n';
import {featureEnabled} from '../features';
import type {Settings} from '../types';
import {renamedPath} from '../graph/rename';
import {emptyCompanion,parseCompanion,serializeCompanion} from './codec';
import {newId,type CompanionDocument,type PairState,type StorageOptions} from './model';
import {sourceHeadings,outlineKey} from './headings';
import {reconcile} from './reconcile';
import {markThoughts,validateThoughts,clearThoughtCache,applyThought,restoreThought,type ThoughtOperation,type OperationResult} from './thoughts';
import {readNote,validPath,sourceEditor} from './repository';
import {mapAnchors} from './live';
import {companionStorageDefaults,validStorage,defaultCompanionView,companionOutlineSizeMode,companionCountOptions} from './preferences';
import {clearStoredParse} from './stored-parse';
import {withCharacterTarget} from './character-target';
import {defaultOutlineRules,defaultCharacterTarget,markerHeadingLevel,markerRefreshSeconds} from './outline-preferences';
import {withOutlineRules,navigationOutline,documentOutline} from './outline-rules';
import {outlineMarkerPositions,type OutlineMarkerPositions} from './outline-marker-position';
import {checkboxPreferences} from './checkbox-preferences';
import {CheckboxMarkerCache} from './outline-checkboxes';
import type {OutlineRules} from './model';
import {CharacterCountCache,type CharacterCount,type CharacterCountOptions} from './character-count';
import {outlineSizes,type OutlineSizes,type OutlineSizeMode} from './outline-size';
import {cachedOutline,liveOutline} from './native-outline';
import type {SourceHeading} from './model';
import {mergeNativeOutline,type WorkshopPlacements} from './native-projection';
import type {CompanionViewMode,NativeOption,NativeKind} from './native-types';
import {sessionThoughts,needsCompanionCleanup} from './thought-session';
import {prepareChapterFile as prepareChapter,type ChapterFilePlan} from './chapter-recovery';

interface Runtime extends PairState {checkboxCache?:CheckboxMarkerCache;headings?:SourceHeading[];queue:Promise<void>;timer?:number;anchors:Map<string,number>;liveDoc?:Text;anchorDoc?:Text;anchorSource?:string;countCache?:CharacterCountCache;undo:HistoryAction[];redo:HistoryAction[];document?:CompanionDocument;documentRevision?:number;members?:Set<string>;viewRead?:{revision:number;promise:Promise<CompanionDocument>};working:boolean;outlineDirty?:boolean;outlineSource?:'editor'|'cache'|'fallback';relocation?:Promise<void>}
type HistoryAction={operation:ThoughtOperation}|{restore:NonNullable<OperationResult['restore']>}|{batch:HistoryAction[]};
export class CompanionService extends Component {
 private outlines:StandaloneOutlines;
 private callouts=new WeakMap<object,CalloutOutline>();
 private layout:CompanionLayout=companionLayout(undefined);
 private thoughtSelection=new Map<string,string>();
 private moved=new Map<string,string>();private creating=new Map<string,Promise<unknown>>();
 private pairs=new Map<string,Runtime>();private listeners=new Set<()=>void>();private writing=new Set<string>();private saveTimer?:number;private started=false;private disposed=false;
 private writeObservers=new Set<(path:string)=>void>();
 private transactions:CompanionTransactions;private writeEvents=new Map<string,number>();
 private outlineCache=new Map<string,{source:string;headings:SourceHeading[]}>();private positions=new Map<string,number>();private positionListeners=new Set<(source:string,line:number)=>void>();
 private nativeOptions=new Map<string,NativeOption>();private viewModes=new Map<string,CompanionViewMode>();
 private sizeListeners=new Set<(source:string)=>void>();
 private outlineTimers=new Map<string,number>();
 readonly metrics={sourceAnalyses:0,writes:0,liveEvents:0,sizeCalculations:0,characterScans:0,readCalls:0,readMs:0,mutationMs:0,planMs:0,transactionMs:0,commitReadMs:0,verificationMs:0,beforeCallbackMs:0,afterCallbackMs:0,queueWaitMs:0};
 constructor(readonly app:App,data:unknown,private settings:()=>Settings,private persist:()=>Promise<void>,readonly eome?:Pick<EomeHost,'createSectionEditor'|'workshopPlacements'> & Partial<Pick<EomeHost,'updateSectionLinks'>>){
  super();const saved=data&&typeof data==='object'?data as {outlines?:unknown;pairs?:PairState[];pending?:unknown;layout?:unknown;nativeOptions?:NativeOption[];viewModes?:[string,CompanionViewMode][]}:{};
  this.layout=companionLayout(saved.layout);
  this.outlines=new StandaloneOutlines(app,saved.outlines,()=>this.outlineDefaults(),()=>this.notify(),()=>this.saveSoon());
  this.transactions=new CompanionTransactions(app,persist,saved.pending,path=>[...this.pairs.values()].some(pair=>pair.source===path),this.metrics,path=>{for(const observe of this.writeObservers)try{observe(path);}catch{/* Observers cannot reject a file operation. */}});
  for(const p of Array.isArray(saved.pairs)?saved.pairs:[])if(p&&validPath(p.path)&&validPath(p.source))this.registerPair(p.path,p.source);
  for(const item of Array.isArray(saved.nativeOptions)?saved.nativeOptions:[])if(item&&validPath(item.path)&&typeof item.section==='string'&&['eome','workshop','lineage'].includes(item.kind)&&typeof item.header==='string')this.nativeOptions.set(this.nativeKey(item.path,item.section,item.kind),item);
  for(const item of Array.isArray(saved.viewModes)?saved.viewModes:[])if(Array.isArray(item)&&validPath(item[0])&&['eome','workshop','lineage','reader'].includes(item[1]))this.viewModes.set(item[0],item[1]);
 }
 observeFileProcess(observe:(path:string)=>void):()=>void{this.writeObservers.add(observe);return()=>this.writeObservers.delete(observe);}
 enabled():boolean{return featureEnabled(this.settings(),'companion');}
 onload():void{
  this.registerEvent(this.app.metadataCache.on('changed',(file,data,cache)=>this.metadata(file,data,cache)));
  // Invalidate at the filesystem event, not only after Obsidian reparses metadata.
  const invalidate=(file:{path:string})=>{this.outlines.invalidate(file.path);if(this.writing.has(file.path)){const count=this.writeEvents.get(file.path);if(count!==undefined)this.writeEvents.set(file.path,count+1);return;}for(const p of this.pairs.values())if(p.path===file.path||p.members?.has(file.path)||Object.values(p.document?.files??{}).includes(file.path)){p.revision++;this.notify();}};
  this.registerEvent(this.app.vault.on('modify',invalidate));this.registerEvent(this.app.vault.on('create',invalidate));
  let editorTimer:number|undefined;this.register(()=>{if(editorTimer)window.clearTimeout(editorTimer);});
  this.registerEvent(this.app.workspace.on('editor-change',(editor,view)=>{const path=view.file?.path;if(!path||sourceEditor(this.app,path)?.editor!==editor)return;const p=([...this.pairs.values()].find(pair=>pair.path===path||Object.values(pair.document?.files??{}).includes(path)));if(!p||this.writing.has(path)||!this.enabled())return;if(editorTimer)window.clearTimeout(editorTimer);editorTimer=window.setTimeout(()=>{p.revision++;this.notify();this.schedule(p.path,100);},250);}));
  this.registerEvent(this.app.vault.on('rename',(file,oldPath)=>{void this.rename(oldPath,file.path);}));
  this.registerEvent(this.app.vault.on('delete',file=>{this.outlines.delete(file.path);for(const p of [...this.pairs.values()])if(p.path===file.path||p.path.startsWith(file.path+'/'))this.forget(p.path);for(const pair of this.pairs.values()){if(pair.source===file.path||pair.source.startsWith(file.path+'/')){pair.missing=true;pair.error=t('companion.sourceMissing');pair.revision++;}if([...pair.members??[],...Object.values(pair.document?.files??{})].some(path=>path===file.path||path.startsWith(file.path+'/')))pair.revision++;}this.notify();}));
  this.register(()=>{this.disposed=true;this.outlines.close();for(const timer of this.outlineTimers.values())window.clearTimeout(timer);this.outlineTimers.clear();this.writeObservers.clear();clearStoredParse(this.app);clearThoughtCache();this.sizeListeners.clear();for(const p of this.pairs.values())if(p.timer)window.clearTimeout(p.timer);if(this.saveTimer)window.clearTimeout(this.saveTimer);});
 }
 start():void{if(this.started)return;this.started=true;for(const [key,item]of this.nativeOptions)if(!this.app.vault.getFileByPath(item.path))this.nativeOptions.delete(key);for(const pair of this.pairs.values())if(!this.app.vault.getFileByPath(pair.path))this.forget(pair.path);for(const file of this.app.vault.getMarkdownFiles()){const cache=this.app.metadataCache.getFileCache(file);if(cache?.frontmatter?.['emergence-companion-id'])this.discover(file,cache);}if(this.enabled())for(const p of this.pairs.values())this.schedule(p.path,20);}
 resume():void{if(!this.enabled())return;if(!this.started){this.start();return;}for(const p of this.pairs.values())this.schedule(p.path,20);}
 snapshot():unknown{return {outlines:this.outlines.snapshot(),layout:{...this.layout},pairs:[...this.pairs.values()].map(({path,source})=>({path,source,revision:0})),pending:[...this.transactions.pending.values()],nativeOptions:[...this.nativeOptions.values()],viewModes:[...this.viewModes]};}
 layoutPreferences():CompanionLayout{return {...this.layout};}
 setLayoutPreferences(value:CompanionLayout):void{this.layout=companionLayout(value);this.saveSoon();}
 /** Read-only lookup. A companion or chapter does not own its source's counter. */
 writingGoal(path:string){
  if(!this.enabled()||this.mainFor(path)!==path)return;
  const pairs=this.forSource(path),pair=pairs[0];
  if(pairs.length>1||pair?.error||pair?.missing)return;
  const key=pair?.path??path;
  const target=pair?this.pairs.get(key)?.document?.targetCharacters:this.outlines.savedTarget(path);
  if(target===undefined)return;
  return {key,target,current:this.sourceCharacters(key)};
 }
 characterTarget(path:string):number|undefined{return this.isStandalone(path)?this.outlines.target(this.canonicalPath(path)):this.pairs.get(this.canonicalPath(path))?.document?.targetCharacters;}
 isStandalone(path:string):boolean{return !!this.outlines.get(this.canonicalPath(path))&&!this.pairs.has(this.canonicalPath(path));}
 outlineRevision(path:string):number|undefined{path=this.canonicalPath(path);return this.pairs.get(path)?.revision??this.outlines.get(path)?.revision;}
 standaloneSnapshot(path:string):CompanionDocument|undefined{const runtime=this.outlines.get(this.canonicalPath(path));return runtime?.document&&!runtime.outlineDirty?structuredClone(runtime.document):undefined;}
 visibleOutline(path:string,document:CompanionDocument){
  path=this.canonicalPath(path);
  const runtime=this.pairs.get(path)??this.outlines.get(path),headings=documentOutline(document);
  if(!runtime)return headings;
  let projection=this.callouts.get(runtime);
  if(!projection){projection=new CalloutOutline();this.callouts.set(runtime,projection);}
  return projection.project(headings,runtime.anchorSource??runtime.anchorDoc??this.outlineCache.get(document.source)?.source,this.settings().companion?.showCalloutHeadings===true);
 }
 navigationSnapshot(path:string){
  path=this.canonicalPath(path);const pair=this.pairs.get(path),runtime=pair??this.outlines.get(path);
  if(!runtime?.document||runtime.outlineDirty||pair&&pair.documentRevision!==pair.revision)return;
  return documentOutline(runtime.document).map(heading=>({...heading}));
 }
 readStandaloneOutline(path:string,cached=false):Promise<CompanionDocument>{path=this.canonicalPath(path);if(this.mainFor(path)!==path||this.pairs.has(path))return Promise.reject(new Error(t('companion.invalidSource')));return this.outlines.read(path,cached).then(document=>{this.sourceSizeChanged(document.source);return document;});}
 setCharacterTarget(path:string,target:number|undefined):Promise<void>{if(this.isStandalone(path)){this.outlines.setTarget(this.canonicalPath(path),target);return this.persist();}return this.enqueue(path,async p=>{const doc=await this.readForView(path),next=withCharacterTarget(doc,target);await this.commit(p,doc.original,next);});}
 outlineDefaults():OutlineRules{return defaultOutlineRules(this.settings());}
 checkboxMarkers(){return checkboxPreferences(this.settings());}
 markerHeadingLevel():number{return markerHeadingLevel(this.settings());}
 markerRefreshMs():number{return markerRefreshSeconds(this.settings())*1000;}
 setOutlineRules(path:string,rules:OutlineRules):Promise<void>{if(this.isStandalone(path)){this.outlines.setRules(this.canonicalPath(path),rules);return this.persist();}return this.enqueue(path,async p=>{const doc=withOutlineRules(await this.readForView(path),rules);await this.synchronize(p,doc,true);});}
 outlineSizeMode():OutlineSizeMode{return companionOutlineSizeMode(this.settings());}
 outlineCountOptions():CharacterCountOptions{return companionCountOptions(this.settings());}
 subscribeSourceSizes(callback:(source:string)=>void):()=>void{this.sizeListeners.add(callback);return()=>this.sizeListeners.delete(callback);}
 /** Obsidian counts the complete Markdown source, not a sum of nested sections. */
 sourceCharacters(path:string):number|undefined{
  const p=this.pairs.get(this.canonicalPath(path))??this.outlines.get(this.canonicalPath(path));if(!this.enabled()||!p?.document||!this.app.vault.getFileByPath(p.document.source))return;
  const source=p.anchorDoc??p.anchorSource;return source===undefined?undefined:this.sourceCount(p,source).count(0,source.length);
 }
 private sourceCount(p:Pick<Runtime,'countCache'>,source:string|Text):CharacterCount{const cache=p.countCache??=new CharacterCountCache(),before=cache.scans,result=cache.get(source,this.outlineCountOptions());this.metrics.characterScans+=cache.scans-before;return result;}
 sectionSizes(path:string,mode:Exclude<OutlineSizeMode,'off'>):OutlineSizes|undefined{
  const p=this.pairs.get(this.canonicalPath(path))??this.outlines.get(this.canonicalPath(path));if(!this.enabled()||!p?.document||!this.app.vault.getFileByPath(p.document.source)||p.outlineDirty)return;
  const source=p.anchorDoc??p.anchorSource;if(source===undefined)return;
  this.metrics.sizeCalculations++;return outlineSizes(p.document.sections,p.anchors,source,mode,this.sourceCount(p,source),p.document.outline,p.document.organization==='free');
 }
 markerPositions(path:string):OutlineMarkerPositions|undefined{
  const p=this.pairs.get(this.canonicalPath(path))??this.outlines.get(this.canonicalPath(path));if(!this.enabled()||!p?.document||!this.app.vault.getFileByPath(p.document.source)||p.outlineDirty)return;
  const source=p.anchorDoc??p.anchorSource;if(source===undefined)return;
  return outlineMarkerPositions(this.visibleOutline(path,p.document),p.anchors,source);
 }
 private sourceSizeChanged(source:string):void{for(const callback of this.sizeListeners)callback(source);}
 viewMode(path:string):CompanionViewMode{return this.viewModes.get(this.canonicalPath(path))??defaultCompanionView(this.settings());}
 setViewMode(path:string,mode:CompanionViewMode):void{this.viewModes.set(this.canonicalPath(path),mode);this.saveSoon();}
 selectedThought(path:string,section:string):string{return this.thoughtSelection.get(JSON.stringify([this.canonicalPath(path),section]))??'';}
 selectThought(path:string,section:string,id:string):void{this.thoughtSelection.set(JSON.stringify([this.canonicalPath(path),section]),id);}
 nativeKey(path:string,section:string,kind:NativeKind):string{return JSON.stringify([this.canonicalPath(path),section,kind]);}
 nativeHeader(path:string,section:string,kind:NativeKind):string{return this.nativeOptions.get(this.nativeKey(path,section,kind))?.header??'';}
 saveNativeHeader(path:string,section:string,kind:NativeKind,header:string):void{if(this.nativeHeader(path,section,kind)===header)return;this.nativeOptions.set(this.nativeKey(path,section,kind),{path:this.canonicalPath(path),section,kind,header});this.saveSoon();}
 replaceNativeSection(path:string,id:string,expected:string,text:string,placements?:WorkshopPlacements):Promise<string>{path=this.canonicalPath(path);return this.enqueue(path,async p=>{const doc=markThoughts(await this.readForView(path)),section=doc.sections.find(section=>section.id===id);if(!section||doc.unavailableFiles?.[id]||section.raw!==expected)throw new Error(t('companion.nativeConflict'));const next=mergeNativeOutline(section,text,placements);if(section.raw!==next){section.raw=next;section.format=2;validateThoughts(doc);await this.commit(p,doc.original,doc);p.undo=[];p.redo=[];}return p.document?.sections.find(section=>section.id===id)?.raw??section.raw;});}
 list():PairState[]{return [...this.pairs.values()].map(({path,source,error,revision,missing})=>({path,source,error,revision,missing}));}
 pair(path:string):PairState|undefined{const p=this.pairs.get(path);return p?{path:p.path,source:p.source,error:p.error,revision:p.revision,missing:p.missing}:undefined;}
 forSource(path:string):PairState[]{return this.list().filter(p=>p.source===path);}
 mainFor(path:string):string|undefined{
  const pair=this.pairs.get(this.canonicalPath(path))??[...this.pairs.values()].find(p=>Object.values(p.document?.files??{}).includes(path));if(pair)return pair.source;
  const file=this.app.vault.getFileByPath(path);if(!file||!validPath(path))return;const metadata=this.app.metadataCache.getFileCache(file)?.frontmatter;
  if(metadata?.['emergence-companion-id']){const link=metadata['emergence-main-document'] as unknown;return typeof link==='string'?resolveSource(this.app,link.replace(/^\[\[/u,'').replace(/\]\]$/u,'').replace(/\.md$/u,'')+'.md',path):undefined;}
  return path;
 }
 existingFiles():TFile[]{return this.app.vault.getMarkdownFiles().filter(file=>{const metadata=this.app.metadataCache.getFileCache(file)?.frontmatter;return (this.pairs.has(file.path)||!!metadata?.['emergence-companion-id'])&&!metadata?.['emergence-parent-companion-id']&&metadata?.['emergence-companion-role']!=='section';});}
 async connect(path:string):Promise<string>{
  const document=await this.readForView(path),metadata=parseYaml(document.header) as Record<string,unknown>;if(metadata['emergence-parent-companion-id']||metadata['emergence-companion-role']==='section')throw new Error(t('companion.selectIndex'));
  const pair=this.registerPair(path,document.source);pair.document=document;pair.missing=!this.app.vault.getFileByPath(document.source);pair.error=pair.missing?t('companion.sourceMissing'):undefined;pair.revision++;this.saveSoon();this.notify();return path;
 }
 storageDefaults():StorageOptions{return companionStorageDefaults(this.settings());}
 subscribePosition(callback:(source:string,line:number)=>void):()=>void{this.positionListeners.add(callback);return()=>this.positionListeners.delete(callback);}
 position(source:string,line:number):void{if(this.positions.get(source)===line)return;this.positions.set(source,line);for(const callback of this.positionListeners)callback(source,line);}
 currentPosition(source:string):number|undefined{return this.positions.get(source)??sourceEditor(this.app,source)?.editor.getCursor().line;}
 sourceLine(path:string,id:string):number|undefined{
  const p=this.pairs.get(path)??this.outlines.get(path),anchor=p?.anchors.get(id);
  if(anchor!==undefined&&p?.liveDoc)return p.liveDoc.lineAt(Math.min(anchor,p.liveDoc.length)).number-1;
  if(!p?.document)return;
  const outline=id.startsWith('callout-')?this.visibleOutline(path,p.document):p.document.outline;
  return outline?.find(h=>h.key===id)?.line??p.document.sections.find(s=>s.id===id)?.base?.line;
 }
 sectionAt(path:string,line:number):string|undefined{
  const p=this.pairs.get(path)??this.outlines.get(path);if(!p?.document)return;
  let selected:string|undefined;
  for(const heading of this.visibleOutline(path,p.document)){
   const anchor=p.anchors.get(heading.key);
   const start=anchor!==undefined&&p.liveDoc?p.liveDoc.lineAt(Math.min(anchor,p.liveDoc.length)).number-1:heading.line;
   if(start>line)break;
   if(heading.calloutEnd!==undefined&&line>heading.calloutEnd+start-heading.line)continue;
   if(heading.kind!=='marker')selected=heading.key;
  }
  return selected;
 }
 subscribe(callback:()=>void):()=>void{this.listeners.add(callback);return()=>this.listeners.delete(callback);}
 private notify():void{if(!this.disposed)for(const callback of this.listeners)callback();}
 private saveSoon():void{if(this.saveTimer)window.clearTimeout(this.saveTimer);this.saveTimer=window.setTimeout(()=>{this.saveTimer=undefined;void this.persist().catch(()=>{});},400);}
 private registerPair(path:string,source:string):Runtime{
  let p=this.pairs.get(path);if(!p){p={path,source,revision:0,queue:Promise.resolve(),anchors:new Map(),undo:[],redo:[],working:false};this.pairs.set(path,p);}else p.source=source;return p;
 }
 private forget(path:string):void{const pair=this.pairs.get(path);if(pair?.timer)window.clearTimeout(pair.timer);this.pairs.delete(path);this.viewModes.delete(path);for(const [key,item]of this.nativeOptions)if(item.path===path)this.nativeOptions.delete(key);this.saveSoon();}
 private discover(file:TFile,cache:CachedMetadata):void{
  if(!this.app.vault.getFileByPath(file.path)||cache.frontmatter?.['emergence-companion-role']==='section'||cache.frontmatter?.['emergence-parent-companion-id'])return;const link=cache.frontmatter?.['emergence-main-document'] as unknown;if(typeof link!=='string')return;const linked=link.replace(/^\[\[/u,'').replace(/\]\]$/u,'').replace(/\.md$/u,'')+'.md';const source=resolveSource(this.app,linked,file.path);if(validPath(source)&&source!==file.path)this.registerPair(file.path,source);
 }
 private metadata(file:TFile,data:string,cache:CachedMetadata):void{
  if(this.tracks(file.path)){
   const headings=cachedOutline(data,cache.headings??[]);this.outlineCache.set(file.path,{source:data,headings});
   let changed=this.outlines.update(file.path,data,headings);const editor=!!sourceEditor(this.app,file.path);
   for(const pair of this.pairs.values())if(pair.source===file.path)changed=updateNavigation(pair,data,headings,editor)||changed;
   if(changed){this.sourceSizeChanged(file.path);this.notify();}
  }
  if(cache.frontmatter?.['emergence-companion-id'])this.discover(file,cache);
  if(!this.started||!this.enabled()||this.writing.has(file.path))return;
  for(const p of this.pairs.values())if(p.document?.files&&Object.values(p.document.files).includes(file.path)&&p.document.fileOriginals?.[file.path]!==data){p.revision++;this.schedule(p.path,350);this.notify();}
  const companion=this.pairs.get(file.path);if(companion&&companion.document?.original!==data){companion.revision++;this.notify();this.schedule(file.path,350);}
  for(const p of this.pairs.values())if(p.source===file.path){if(p.liveDoc?.toString()===data)continue;this.schedule(p.path,350);}
 }
 tracks(path:string):boolean{return this.enabled()&&(!!this.outlines.get(path)||[...this.pairs.values()].some(p=>p.source===path));}
 live(path:string,before:Text,after:Text,changes:ChangeDesc,structural:boolean):void{
  if(!this.enabled())return;this.metrics.liveEvents++;this.outlines.live(path,before,after,changes,structural);
  for(const p of this.pairs.values())if(p.source===path){
   p.countCache?.update(before,after,changes);if(structural)p.outlineDirty=true;
   if(p.anchorDoc?.eq(after)){p.liveDoc=after;if(structural)this.schedule(p.path,280);continue;}
   if(p.anchorDoc&&p.anchorDoc!==before&&!p.anchorDoc.eq(before))p.anchors.clear();
   if(!p.anchorDoc&&p.anchorSource!==undefined){const old=before.toString();if(p.anchorSource!==old){if(p.anchorSource.replace(/\r\n/gu,'\n')===old){const headings=sourceHeadings(old);p.anchors=new Map((p.document?.sections??[]).filter(s=>s.base&&headings[s.base.index]?.title===s.base.title).map(s=>[s.id,headings[s.base!.index]!.from]));}else p.anchors.clear();}}
   p.anchorDoc=after;mapAnchors(p.anchors,changes);p.liveDoc=after;if(structural)this.schedule(p.path,280);}
  this.sourceSizeChanged(path);if(structural)this.scheduleNavigation(path);
 }
 private scheduleNavigation(source:string):void{
  if(this.outlineTimers.has(source)||![...this.pairs.values()].some(pair=>pair.source===source))return;
  this.outlineTimers.set(source,window.setTimeout(()=>{
   this.outlineTimers.delete(source);if(this.disposed||!this.enabled())return;
   const editor=sourceEditor(this.app,source);if(!editor)return;const text=editor.editor.getValue(),headings=liveOutline(this.app,source,text);if(!headings)return;
   let changed=false;for(const pair of this.pairs.values())if(pair.source===source)changed=updateNavigation(pair,text,headings,true)||changed;
   if(changed){this.sourceSizeChanged(source);this.notify();}
  },0));
 }
 private schedule(path:string,delay:number):void{const p=this.pairs.get(path);if(!p||this.disposed||!this.enabled())return;if(p.timer)window.clearTimeout(p.timer);p.timer=window.setTimeout(()=>{p.timer=undefined;void this.sync(path,true).catch(()=>{});},delay);}
 private enqueue<T>(path:string,action:(p:Runtime)=>Promise<T>):Promise<T>{
  const p=this.pairs.get(path);if(!p)return Promise.reject(new Error(t('companion.fileMissing')));
  const queuedAt=performance.now(),run=p.queue.then(async()=>{this.metrics.queueWaitMs+=performance.now()-queuedAt;if(this.disposed)throw new Error(t('companion.closed'));if(this.pairs.get(path)!==p||!this.app.vault.getFileByPath(path))throw new Error(t('companion.fileMissing'));p.working=true;const revision=p.revision,previousError=p.error;try{const result=await action(p);p.error=undefined;return result;}catch(error){p.documentRevision=undefined;p.error=error instanceof Error?error.message:String(error);throw error;}finally{p.working=false;if(p.revision!==revision||p.error!==previousError)this.notify();}});p.queue=run.then(()=>{},()=>{});return run;
 }
 async read(path:string):Promise<CompanionDocument>{return this.readWorking(path,false);}
 async readForView(path:string):Promise<CompanionDocument>{return this.readWorking(path,true);}
 private async readWorking(path:string,partial:boolean):Promise<CompanionDocument>{
  const runtime=this.pairs.get(path),revision=runtime?.revision,started=performance.now();
  const members=(doc:CompanionDocument)=>{if(runtime)runtime.members=new Set(Object.values(doc.files??{}));};
  const stored=await (partial?readStoredForView(this.app,path,undefined,members):readStored(this.app,path,members)),doc=this.decorateOutline(sessionThoughts(stored,runtime?.document),runtime);
  this.metrics.readCalls++;this.metrics.readMs+=performance.now()-started;if(runtime&&runtime.revision===revision){runtime.document=doc;runtime.documentRevision=revision;}return doc;
 }
 async readOutline(path:string):Promise<CompanionDocument>{const p=this.pairs.get(path);return p?.document&&p.documentRevision===p.revision?structuredClone(p.document):this.decorateOutline(await readStoredOutline(this.app,path),p);}
 private decorateOutline(doc:CompanionDocument,p?:Runtime):CompanionDocument{
  const file=this.app.vault.getFileByPath(doc.source),cache=file?this.app.metadataCache.getFileCache(file)?.headings:undefined;
  const headings=p?.headings??cache?.map(h=>({title:h.heading,level:h.level,from:h.position.start.offset,line:h.position.start.line,parent:-1,body:''}))??doc.sections.filter(s=>s.base&&(s.state==='linked'||s.state==='excluded')).sort((a,b)=>a.base!.index-b.base!.index).map(s=>s.base!);
  doc.outline=navigationOutline(doc,headings,undefined,p?.anchorDoc??p?.anchorSource,p?(p.checkboxCache??=new CheckboxMarkerCache()):undefined);return doc;
 }
 async missingFiles(path:string):Promise<{title:string;path:string}[]>{
  const doc=parseCompanion(await readNote(this.app,path));readStorage(doc);if(doc.storage?.mode!=='sections')return [];
  return doc.sections.filter(section=>!doc.files?.[section.id]||!this.app.vault.getFileByPath(doc.files[section.id]!)).map(section=>({title:section.title,path:doc.files?.[section.id]??t('companion.noFileLink')}));
 }
 async missingChapters(path:string):Promise<{id:string;title:string;path:string}[]>{const doc=await this.readForView(path);return doc.sections.filter(section=>doc.unavailableFiles?.[section.id]?.reason==='missing').map(section=>({id:section.id,title:section.title,path:doc.files?.[section.id]??''}));}
 private async chapterForRepair(path:string,id:string){
  const doc=markThoughts(await this.readForView(path)),section=doc.sections.find(section=>section.id===id);
  if(doc.storage?.mode!=='sections'||!section)throw new Error(t('companion.invalid'));
  const issue=doc.unavailableFiles?.[id];if(!issue)throw new Error(t('companion.chapterAlreadyAvailable'));return {doc,section,issue};
 }
 private checkChapterTarget(doc:CompanionDocument,index:string,id:string,target:string):void{
  if(!validPath(target)||target===index||target===doc.source||[...this.pairs.values()].some(pair=>pair.source===target)||Object.entries(doc.files??{}).some(([other,path])=>other!==id&&path===target))throw new Error(t('companion.chapterFileBelongsElsewhere'));
 }
 async prepareChapterFile(path:string,id:string,target:string):Promise<ChapterFilePlan>{
  path=this.canonicalPath(path);const {doc,section}=await this.chapterForRepair(path,id);this.checkChapterTarget(doc,path,id,target);
  return prepareChapter(path,doc,section,target,await readNote(this.app,target));
 }
 useChapterFile(plan:ChapterFilePlan):Promise<void>{return this.enqueue(plan.index,async p=>{
  const {doc,section}=await this.chapterForRepair(p.path,plan.section);this.checkChapterTarget(doc,p.path,plan.section,plan.path);
  if(await readNote(this.app,plan.path)!==plan.before)throw new Error(t('companion.conflict'));
  const current=prepareChapter(p.path,doc,section,plan.path,plan.before),part=parseCompanion(current.after);section.raw=part.sections[0]!.raw;section.format=part.sections[0]!.format;section.plain=part.sections[0]!.plain;
  doc.files![section.id]=plan.path;doc.fileOriginals![plan.path]=current.after;delete doc.unavailableFiles![section.id];
  const marked=markThoughts(doc);validateThoughts(marked);const writes:FileWrite[]=current.kind==='existing'?[]:[{path:plan.path,before:plan.before,after:current.after,kind:'adopt-chapter'}];
  await this.commit(p,doc.original,marked,writes);p.undo=[];p.redo=[];
 });}
 createChapterFile(path:string,id:string):Promise<void>{return this.enqueue(path,async p=>{
  const {doc,section,issue}=await this.chapterForRepair(p.path,id);if(issue.reason!=='missing')throw new Error(t('companion.invalid'));
  const member=doc.files?.[id]??freePath(this.app,targetFolder(doc.source,doc.storage!),doc.source.split('/').at(-1)!.replace(/\.md$/u,'')+' – '+section.title,new Set(Object.values(doc.files??{})));
  this.checkChapterTarget(doc,p.path,id,member);if(this.app.vault.getAbstractFileByPath(member))throw new Error(t('companion.chapterAlreadyAvailable'));
  await ensureFolder(this.app,member.split('/').slice(0,-1).join('/'));section.raw='';section.format=2;doc.files![id]=member;delete doc.unavailableFiles![id];
  await this.commit(p,doc.original,doc);p.undo=[];p.redo=[];
 });}
 private async commit(p:Runtime,_before:string,doc:CompanionDocument,first:FileWrite[]=[]):Promise<void>{
  const revision=p.revision,current=p.documentRevision===revision;
  if(doc.storage?.location==='folder')await ensureFolder(this.app,doc.storage.folder);
  if(this.eome?.updateSectionLinks)for(const section of doc.sections){
   if(section.format===2 && section.raw.includes('](#^'))section.raw=this.eome.updateSectionLinks(section.raw);
  }
  const planned=performance.now(),plan=[...first,...planStorage(this.app,p.path,doc)];this.metrics.planMs+=performance.now()-planned;for(const item of plan){this.writing.add(item.path);this.writeEvents.set(item.path,0);}
  try{const writing=performance.now();await this.transactions.apply(p.path,plan);this.metrics.transactionMs+=performance.now()-writing;const unchanged=p.revision===revision&&!plan.some(item=>(this.writeEvents.get(item.path)??0)>(sourceEditor(this.app,item.path)?0:1));if(plan.length){this.metrics.writes+=plan.length;p.revision++;}
   // Successful writes already provide the exact stored bytes. Reparse those bytes
   // to retain serializer normalization, without another disk read of every chapter.
   const reading=performance.now(),texts=new Map([[p.path,doc.original],...Object.entries(doc.fileOriginals??{}),...plan.map(w=>[w.path,w.after] as [string,string])]);p.document=this.decorateOutline(sessionThoughts(await readStoredForView(this.app,p.path,texts),doc),p);p.members=new Set(Object.values(p.document.files??{}));p.documentRevision=current&&unchanged?p.revision:undefined;this.metrics.commitReadMs+=performance.now()-reading;p.source=doc.source;
  }finally{for(const item of plan){this.writing.delete(item.path);this.writeEvents.delete(item.path);}}
 }
 recoveryPlan(path:string):unknown{return structuredClone(this.transactions.pending.get(path));}
 acceptRecovery(path:string):Promise<void>{return this.enqueue(path,async p=>{await this.transactions.accept(path,async()=>{await this.read(path);});p.revision++;});}
 recover(path:string):Promise<void>{return this.enqueue(path,async p=>{await this.transactions.recover(path);p.revision++;});}

 sync(path:string,cached=false):Promise<void>{const runtime=this.pairs.get(path);if(runtime?.relocation)return runtime.relocation;return this.enqueue(path,async p=>{
  await this.synchronize(p,cached&&p.document&&p.documentRevision===p.revision?structuredClone(p.document):await this.readForView(path));
 }).then(async()=>{
  const p=runtime;if(!p||!p.document?.storage||p.document.storage.location==='folder'||p.path.split('/').slice(0,-1).join('/')===targetFolder(p.source,p.document.storage))return;
  if(p.relocation)return p.relocation;
  p.relocation=this.relocate(p);try{await p.relocation;p.error=undefined;}catch(error){p.error=String(error);throw error;}finally{p.relocation=undefined;this.notify();}
 });}
 private async synchronize(p:Runtime,doc:CompanionDocument,force=false):Promise<void>{
  if(!this.enabled())return;const revision=p.revision;p.source=doc.source;
  if(!this.app.vault.getFileByPath(doc.source)){p.missing=true;throw new Error(t('companion.sourceMissing'));}p.missing=false;
  const source=await readNote(this.app,doc.source);this.metrics.sourceAnalyses++;
  const cached=this.outlineCache.get(doc.source),native=liveOutline(this.app,doc.source,source),headings=native??(cached?.source===source?cached.headings:undefined)??sourceHeadings(source);p.outlineSource=native?'editor':cached?.source===source?'cache':'fallback';p.headings=headings;
  const result=reconcile(doc,source,p.liveDoc?.toString()===source&&p.anchors.size?p.anchors:undefined,headings);p.anchorSource=source;p.anchorDoc=p.liveDoc?.toString()===source?p.liveDoc:undefined;p.anchors=new Map([...result.document.sections.filter(s=>s.base&&(s.state==='linked'||s.state==='excluded')).map(s=>[s.id,s.base!.from] as [string,number]),...documentOutline(result.document).map(h=>[h.key,h.from] as [string,number])]);
  const marked=markThoughts(result.document),newMarkers=marked.sections.some((s,i)=>s.raw!==result.document.sections[i]?.raw);
  const outlineChanged=outlineKey(documentOutline(doc))!==outlineKey(documentOutline(result.document));
  if(force||result.changed||newMarkers||needsCompanionCleanup(doc)||doc.storageDrift)await this.commit(p,doc.original,marked);else p.document=result.document;
  // Navigation can change without any stored sections changing in a free companion.
  if(outlineChanged&&p.revision===revision){const current=p.documentRevision===revision;p.revision++;if(current)p.documentRevision=p.revision;}
  p.outlineDirty=false;this.sourceSizeChanged(p.source);
 }
 async create(source:string,options:StorageOptions=this.storageDefaults(),rules:OutlineRules=this.outlineDefaults(),organization:CompanionOrganization='headings'):Promise<string>{
  const previous=this.creating.get(source)??Promise.resolve(),run=previous.catch(()=>{}).then(()=>this.createDocument(source,options,rules,organization));this.creating.set(source,run);try{return await run;}finally{if(this.creating.get(source)===run)this.creating.delete(source);}
 }
 private async createDocument(source:string,options:StorageOptions,rules:OutlineRules|undefined,organization:CompanionOrganization):Promise<string>{
  if(!validStorage(options))throw new Error(t('companion.invalidStorage'));
  const file=this.app.vault.getFileByPath(source);
  if(!validPath(source)||!file||this.pairs.has(source)||this.app.metadataCache.getFileCache(file)?.frontmatter?.['emergence-companion-id'])throw new Error(t('companion.invalidSource'));
  const text=await readNote(this.app,source),initial=organization==='free'?withWorkbench(emptyCompanion(source)):emptyCompanion(source),target=defaultCharacterTarget(this.settings()),configured=rules?withOutlineRules(initial,rules):initial,doc=reconcile(target===undefined?configured:withCharacterTarget(configured,target),text).document;for(const section of doc.sections)section.format=2;doc.storage=storageOptions(options);doc.files={};
  if(!doc.sections.length&&!doc.outline?.length)doc.sections.push({id:newId(),title:t('companion.general'),level:1,state:'general',raw:'\n',format:2});
  const folder=targetFolder(source,doc.storage);await ensureFolder(this.app,folder);const path=freePath(this.app,folder,source.split('/').at(-1)!.replace(/\.md$/u,'')+' – '+t('companion.title'));
  if(this.pairs.has(path))this.forget(path);
  const plan=planStorage(this.app,path,doc).map(w=>w.path===path?{...w,before:null}:w);await this.transactions.apply(path,plan);this.registerPair(path,source);await this.persist();
  // Creation is complete. A later reconciliation error belongs to the newly selected file.
  await this.sync(path).catch(error=>{if(!this.app.vault.getFileByPath(path))throw error;});return path;
 }
 /** Display reads never wait behind the write queue or reread a confirmed revision. */
 async viewDocument(path:string):Promise<CompanionDocument>{
  if(this.disposed)throw new Error(t('companion.closed'));
  const p=this.pairs.get(path);if(!p||!this.app.vault.getFileByPath(path))throw new Error(t('companion.fileMissing'));
  if(p.document&&p.documentRevision===p.revision&&!needsCompanionCleanup(p.document))return structuredClone(p.document);
  if(!p.viewRead||p.viewRead.revision!==p.revision){const load={revision:p.revision,promise:this.readForView(path)};p.viewRead=load;void load.promise.then(()=>{if(p.viewRead===load)p.viewRead=undefined;},()=>{if(p.viewRead===load)p.viewRead=undefined;});}
  const load=p.viewRead,doc=await load.promise;
  if(this.pairs.get(path)!==p||!this.app.vault.getFileByPath(path))throw new Error(t('companion.fileMissing'));
  if(p.revision!==load.revision)return this.viewDocument(path);
  if(needsCompanionCleanup(doc))return this.normalize(path);
  return structuredClone(doc);
 }
 normalize(path:string):Promise<CompanionDocument>{return this.enqueue(path,async p=>{const doc=await this.readForView(path);if(needsCompanionCleanup(doc)){await this.commit(p,doc.original,markThoughts(doc));return structuredClone(p.document!);}return doc;});}
 execute(path:string,operation:ThoughtOperation,history=true):Promise<void>{return this.enqueue(path,async p=>{
  const doc=markThoughts(await this.readForView(path)),result=applyThought(doc,operation);await this.commit(p,doc.original,result.document);
  if(history){const inverse=this.inverse(result);if(inverse)p.undo.push(inverse);p.redo=[];if(p.undo.length>100)p.undo.shift();}
 });}
 enableWorkbench(path:string):Promise<string>{return this.enqueue(path,async p=>{const current=await this.readForView(path),next=withWorkbench(current);await this.commit(p,current.original,next);return freeThoughts(next)!.id;});}
 setFreeThoughtsVisible(path:string,visible:boolean):Promise<void>{return this.enqueue(path,async p=>{const current=await this.readForView(path);if(!freeThoughts(current))throw new Error(t('companion.targetMissing'));await this.commit(p,current.original,{...current,freeThoughtsHidden:!visible});});}
 executeMany(path:string,operations:ThoughtOperation[]):Promise<void>{return this.enqueue(path,async p=>this.commitOperations(p,await this.readForView(path),operations));}
 executeOutlineMany(path:string,operations:ThoughtOperation[],assignment?:HeadingAssignment):Promise<void>{
  if(!assignment)return this.executeMany(path,operations);if(!operations.length)return Promise.resolve();
  if(operations.some(operation=>!('section'in operation)||operation.section!==assignment.heading.key||operation.kind!=='add'&&operation.kind!=='move'||operation.target!==undefined))return Promise.reject(new Error(t('companion.assignmentChanged')));
  return this.withHeading(path,assignment,operations).then(()=>{});
 }
 /** Selecting an unassigned heading is read-only. Create its section only
  * on explicit entry or drop, after resolving the live source again. */
 ensureHeadingSection(path:string,assignment:HeadingAssignment):Promise<string>{
  return this.withHeading(path,assignment,[]);
 }
 private withHeading(path:string,assignment:HeadingAssignment,operations:ThoughtOperation[]):Promise<string>{
  return this.enqueue(path,async p=>{
   const current=await this.readForView(path),source=await readNote(this.app,current.source);
   const headings=liveOutline(this.app,current.source,source)??sourceHeadings(source);
   const target=assignableSection(current,headings,assignment,p.anchors);
   if(operations.length){
    await this.commitOperations(p,target.document,operations.map(operation=>({...operation,section:target.section})));
   }else if(!current.sections.some(s=>s.id===target.section)){
    await this.commit(p,current.original,target.document);
   }
   p.headings=headings;p.anchorSource=source;if(p.liveDoc?.toString()!==source)p.liveDoc=undefined;
   p.anchorDoc=p.liveDoc;p.document=this.decorateOutline(p.document!,p);
   p.anchors=new Map(documentOutline(p.document).map(heading=>[heading.key,heading.from]));
   p.outlineDirty=false;this.sourceSizeChanged(current.source);
   return target.section;
  });
 }
 private async commitOperations(p:Runtime,current:CompanionDocument,operations:ThoughtOperation[]):Promise<void>{
  const started=performance.now();let doc=markThoughts(current);const inverse:HistoryAction[]=[];for(const operation of operations){const result=applyThought(doc,operation);doc=result.document;const action=this.inverse(result);if(action)inverse.unshift(action);}this.metrics.mutationMs+=performance.now()-started;await this.commit(p,doc.original,doc);if(inverse.length)p.undo.push({batch:inverse});p.redo=[];if(p.undo.length>100)p.undo.shift();
 }
 private applyHistory(doc:CompanionDocument,action:HistoryAction):{document:CompanionDocument;inverse?:HistoryAction}{
  if('batch'in action){const inverses:HistoryAction[]=[];for(const step of action.batch){const result=this.applyHistory(doc,step);doc=result.document;if(result.inverse)inverses.unshift(result.inverse);}return {document:doc,inverse:{batch:inverses}};}
  const result='operation'in action?applyThought(doc,action.operation):restoreThought(doc,action.restore);return {document:result.document,inverse:this.inverse(result)};
 }
 private inverse(result:OperationResult):HistoryAction|undefined{return result.inverse?{operation:result.inverse}:result.restore?{restore:result.restore}:undefined;}
 history(path:string,redo=false):Promise<void>{return this.enqueue(path,async p=>{
  const from=redo?p.redo:p.undo,to=redo?p.undo:p.redo,action=from[from.length-1];if(!action)return;
  const doc=markThoughts(await this.readForView(path)),result=this.applyHistory(doc,action);await this.commit(p,doc.original,result.document);from.pop();const inverse=result.inverse;if(inverse)to.push(inverse);
 });}
 needsRecovery(path:string):boolean{return this.transactions.pending.has(path);}
 canUndo(path:string):boolean{return !!this.pairs.get(path)?.undo.length;}
 canRedo(path:string):boolean{return !!this.pairs.get(path)?.redo.length;}
 resolve(path:string,sectionId:string,targetId?:string):Promise<void>{return this.enqueue(path,async p=>{
  const doc=markThoughts(await this.readForView(path)),old=doc.sections.find(s=>s.id===sectionId);if(doc.unavailableFiles?.[sectionId]||targetId&&doc.unavailableFiles?.[targetId])throw new Error(t('companion.sectionFileMissing'));if(!old)throw new Error(t('companion.targetMissing'));
  if(targetId){const target=doc.sections.find(s=>s.id===targetId&&s.state==='linked');if(!target||target===old)throw new Error(t('companion.targetMissing'));old.title=target.title;old.level=target.level;old.base=target.base;old.state='linked';old.raw=old.raw+(old.raw.endsWith('\n')?'':doc.newline)+target.raw;doc.sections=doc.sections.flatMap(s=>s===old?[]:s===target?[old]:[s]);}
  else old.state='detached';await this.commit(p,doc.original,doc);
 });}
 rebind(path:string,source:string):Promise<void>{return this.enqueue(path,async p=>{if(!validPath(source)||source===path||this.pairs.has(source))throw new Error(t('companion.invalidSource'));await readNote(this.app,source);const doc=await this.readForView(path);doc.source=source;for(const section of doc.sections)if(section.state==='linked')section.state='review';await this.commit(p,doc.original,doc);this.saveSoon();});}
 canonicalPath(path:string):string{const seen=new Set<string>();while(this.moved.has(path)&&!seen.has(path)){seen.add(path);path=this.moved.get(path)!;}return path;}
 private async rename(oldPath:string,newPath:string):Promise<void>{
  this.transactions.rename(oldPath,newPath);for(const [before,after]of this.outlines.rename(oldPath,newPath))this.moved.set(before,after);
  for(const p of [...this.pairs.values()]){
   const affected=(path:string)=>path===oldPath||path.startsWith(oldPath+'/'),sourceIsNew=p.source===newPath||p.source.startsWith(newPath+'/');if(!sourceIsNew&&!affected(p.path)&&!affected(p.source)&&!Object.values(p.document?.files??{}).some(affected)&&!(p.document?.storage?.folder&&affected(p.document.storage.folder)))continue;
   const path=renamedPath(p.path,oldPath,newPath);if(path!==p.path){if(p.timer)window.clearTimeout(p.timer);this.moved.set(p.path,path);this.pairs.delete(p.path);p.path=path;this.pairs.set(path,p);}
   await this.enqueue(p.path,async pair=>{
    const index=parseCompanion(await readNote(this.app,pair.path));readStorage(index);const before=index.original;
    index.source=renamedPath(resolveSource(this.app,index.source,pair.path),oldPath,newPath);if(index.storage?.location==='folder')index.storage.folder=renamedPath(index.storage.folder,oldPath,newPath);
    for(const [id,file]of Object.entries(index.files??{})){const next=renamedPath(file,oldPath,newPath);index.files![id]=next;if(file!==next)for(const section of index.sections)section.raw=section.raw.replaceAll('[['+file.replace(/\.md$/u,'')+']]', '[['+next.replace(/\.md$/u,'')+']]');}
    storageHeader(index);const after=serializeCompanion(index);this.writing.add(pair.path);try{await this.transactions.apply(pair.path,[{path:pair.path,before,after}].filter(w=>w.before!==w.after));}finally{this.writing.delete(pair.path);}
    pair.source=index.source;const doc=await readStoredForView(this.app,pair.path);await this.commit(pair,doc.original,doc);pair.revision++;
   }).catch(()=>{});
   this.schedule(p.path,0);
  }
  for(const [path,mode]of [...this.viewModes]){const next=this.canonicalPath(renamedPath(path,oldPath,newPath));if(path!==next){this.viewModes.delete(path);this.viewModes.set(next,mode);}}const options=[...this.nativeOptions.values()];this.nativeOptions.clear();for(const item of options){item.path=this.canonicalPath(renamedPath(item.path,oldPath,newPath));this.nativeOptions.set(this.nativeKey(item.path,item.section,item.kind),item);}this.saveSoon();this.notify();
 }
 private async relocate(pair:Runtime):Promise<void>{
  const folder=targetFolder(pair.source,pair.document?.storage??storageOptions(undefined));await ensureFolder(this.app,folder);
  const paths=[...Object.values(pair.document?.files??{}),pair.path];
  for(const old of paths){if(old.split('/').slice(0,-1).join('/')===folder)continue;const file=this.app.vault.getFileByPath(old);if(!file)continue;const target=freePath(this.app,folder,old.split('/').at(-1)!.replace(/\.md$/u,''));await this.app.fileManager.renameFile(file,target);await this.rename(old,target);}
 }

 async flush():Promise<void>{for(const p of this.pairs.values()){if(p.relocation)await p.relocation.catch(()=>{});if(p.timer){window.clearTimeout(p.timer);p.timer=undefined;await this.sync(p.path).catch(()=>{});}await p.queue;}if(this.saveTimer){window.clearTimeout(this.saveTimer);this.saveTimer=undefined;await this.persist();}}
}
