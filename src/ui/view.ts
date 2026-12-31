import type {AnswerEditors} from '../agency/answer-editors';
import {CompanionPanel} from '../companion/panel';
import type {CompanionService} from '../companion/service';
import {TetradPanel} from '../tetrad/panel';
import {defaultTetradFormat} from '../tetrad/preferences';
import type {TetradStore} from '../tetrad/patterns';
import {t as tr} from '../i18n';
import {ItemView, Notice, type WorkspaceLeaf, type Menu} from 'obsidian';
import {OperationalStatusModal} from './operational-status';
import {settleSteps} from '../cleanup';
import type {EmergenceController} from '../controller';
import {registerGraphOpening} from './graph-opening';
import {GraphPanel} from './graph-panel';
import {initialPanelState, type PanelContext, type Tab} from './panel';
import {renderAnalysis} from './panels/analysis';
import {SearchPanel} from './search-panel';
import {errorMessage} from '../util';
import {DisclosureState} from './disclosure-state';
import {ArgdownPanel} from '../argdown/panel';
import {MermaidPanel} from '../mermaid/panel';
import type {MermaidLibrary} from '../mermaid/library';
import {featureEnabled,featureForTab} from '../features';
import {LEGACY_VIEW_TYPE,workspaceViewType,workspaceLabel,workspaceIcon} from './workspace-model';
import {newViewSession,type ViewSession} from './view-session';

export const VIEW_TYPE=LEGACY_VIEW_TYPE;
export interface ViewOptions {tab?:Tab;type?:string;session?:ViewSession;navigate?:(tab:Tab)=>Promise<EmergenceView|undefined>}
export class EmergenceView extends ItemView {
 private tab: Tab = 'graph';
 private empty?:HTMLElement;
 private searchPanel?: SearchPanel;
 private graphPanel?: GraphPanel;
 mermaidPanel?: MermaidPanel;
 argdownPanel?: ArgdownPanel;
 tetradPanel?: TetradPanel;
 companionPanel?:CompanionPanel;
 private answerEditors?:AnswerEditors;
 private panels = new Map<Tab, HTMLElement>();
 private operationalStatus?:OperationalStatusModal;
 private panelAbort=new AbortController();
 private unsubscribe?: () => void;
 private state = initialPanelState();
 private errors = new Map<Tab, string>();
 private renderGeneration = 0;
 private fingerprint = '';
 private closed=false;private ready=false;private visible?:boolean;private session:ViewSession;
 private disclosures = new Map<Tab, DisclosureState>();
 private interactionHeld = false; private dragging = false; private updatePending = false; private forcePending = false; private updateFrame?: number;
 constructor(leaf: WorkspaceLeaf, readonly controller: EmergenceController, private mermaidLibrary: MermaidLibrary, private argdownLibrary: MermaidLibrary, private tetradStore:TetradStore,private companionService:CompanionService,private options:ViewOptions={}) {super(leaf);this.tab=options.tab??'graph';this.session=options.session??newViewSession();this.state=this.session.panel;}
 exploreGraphNote(path:string):boolean{if(!this.graphPanel)return false;this.graphPanel.exploreNote(path);return true;}
 onNoteRename(oldPath:string,newPath:string):void{this.graphPanel?.onNoteRename(oldPath,newPath);this.fingerprint='';}
 get usesKnowledgeGraph():boolean{return this.isVisible()&&(this.tab==='graph'||this.tab==='analysis'||this.tab==='search');}
 private isVisible():boolean{return !this.closed&&(!this.contentEl||this.contentEl.isShown());}
 private syncVisibility():void{if(!this.ready)return;const visible=this.isVisible(),changed=visible!==this.visible;this.visible=visible;if(changed)this.companionPanel?.setVisible(visible);if(changed&&this.usesKnowledgeGraph)this.controller.knowledgeViewOpened?.();if(visible&&this.panels.size){this.update(true);this.graphPanel?.resize();if(changed&&this.tab==='companion')void this.companionPanel?.activate();}}
 getViewType(): string {return this.options?.type??workspaceViewType(this.tab??'graph');}
 getDisplayText(): string {return workspaceLabel(this.tab??'graph');}
 getState():Record<string,unknown>{return {tab:this.tab};}
 getIcon(): string {return workspaceIcon(this.tab??'graph');}
 onPaneMenu(menu:Menu,source:string):void{
  super.onPaneMenu(menu,source);
  menu.addItem(item=>item.setTitle(tr('common.show_operational_status')).setIcon('bug').onClick(()=>{
   this.operationalStatus??=new OperationalStatusModal(this.app,this.controller);this.operationalStatus.open();
  }));
 }
 async onOpen(): Promise<void> {
  await this.session.closing;this.closed=false;
  if(this.tab==='analysis'){const {AnswerEditors}=await import('../agency/answer-editors');this.answerEditors=this.addChild(new AnswerEditors(this.app));}
  this.contentEl.empty();this.contentEl.addClass('em-workspace');this.contentEl.dataset.emView=this.tab;
  const body=this.contentEl.createDiv({cls:'em-body'});
  this.panels.set(this.tab,body.createDiv({cls:'em-panel em-panel-'+this.tab,attr:{role:'region','aria-label':this.getDisplayText()}}));
  this.empty=body.createDiv({cls:'em-message',text:tr('settings.featureDisabled')});this.applyFeatures();
  const diagram=this.mermaidPanel??this.argdownPanel??this.tetradPanel;
  if(diagram&&this.session.diagram)await diagram.restoreSession(this.session.diagram);
  if(this.companionPanel&&this.session.companion)this.companionPanel.restoreSession(this.session.companion);
  this.panels.get(this.tab)!.scrollTop=this.session.scroll??0;
  this.registerEvent(this.app.workspace.on('layout-change',()=>this.syncVisibility()));
  const doc = this.contentEl.ownerDocument, win = doc.defaultView ?? window;
  this.registerDomEvent(this.contentEl, 'pointerdown', () => {this.interactionHeld = true;}, {capture: true});
  this.registerDomEvent(this.contentEl, 'keydown', event => {
   if ((event.key === 'Enter' || event.key === ' ') && event.target instanceof HTMLElement && event.target.closest('button, summary, select, input[type=checkbox]')) this.interactionHeld = true;
  }, {capture: true});
  const release = () => {
   if (this.dragging) return;
   this.interactionHeld = false;
   if (!this.updatePending || this.updateFrame !== undefined) return;
   this.updateFrame = win.requestAnimationFrame(() => {this.updateFrame = undefined; const force = this.forcePending; this.updatePending = this.forcePending = false; this.update(force);});
  };
  this.registerDomEvent(this.contentEl, 'dragstart', event => {
   this.dragging = true; this.interactionHeld = true;
   queueMicrotask(() => {if (event.defaultPrevented) {this.dragging = false; release();}});
  }, {capture: true});
  const endDrag = () => {this.dragging = false; release();};
  this.registerDomEvent(doc, 'dragend', endDrag,{capture:true});
  this.registerDomEvent(doc, 'drop', endDrag,{capture:true});
  this.registerDomEvent(doc, 'pointerup', release, {capture: true});
  this.registerDomEvent(doc, 'pointercancel', release, {capture: true});
  this.registerDomEvent(doc, 'keyup', release, {capture: true});
  this.registerDomEvent(this.contentEl, 'change', release, {capture: true});
  this.registerDomEvent(win, 'blur', endDrag);
  this.register(() => {if (this.updateFrame !== undefined) win.cancelAnimationFrame(this.updateFrame);});
  this.unsubscribe = this.controller.subscribe(() => this.update());this.ready=true;this.switchTab(this.tab);
 }
 /** Cross-feature navigation opens the corresponding native Obsidian leaf. */
 switchTab(tab:Tab):void{
  if(tab!==this.tab){void this.controller.run(()=>this.options.navigate?.(tab));return;}
  if(this.usesKnowledgeGraph)this.controller.knowledgeViewOpened?.();this.fingerprint='';this.update();
  if(tab==='graph')this.graphPanel?.resize();
  if(tab==='mermaid')void this.mermaidPanel?.activate();if(tab==='argdown')void this.argdownPanel?.activate();if(tab==='tetrad')void this.tetradPanel?.activate();
  if(tab==='companion')this.syncVisibility();
 }
 applyFeatures():void{
  if(!this.empty)return;const settings=this.controller.settings();
  if(this.tab==='graph'&&featureEnabled(settings,'graph')&&!this.graphPanel){this.graphPanel=new GraphPanel(this.controller,this.panels.get('graph')!,this.leaf);this.graphPanel.mount();
   registerGraphOpening(this,(file,opening)=>{
    if(this.ready&&this.isVisible()&&!this.dragging)void this.controller.run(()=>this.graphPanel?.previewOpening(file,opening));
   });
  }
  if(this.tab==='search'&&featureEnabled(settings,'search')&&!this.searchPanel){this.searchPanel=new SearchPanel(this.controller,this.panels.get('search')!,()=>this.state.search,path=>{if(featureEnabled(this.controller.settings(),'graph'))void this.controller.run(async()=>{const view=await this.options.navigate?.('graph');view?.graphPanel?.exploreNote(path);});});this.searchPanel.mount();}
  if(this.tab==='mermaid'&&featureEnabled(settings,'mermaid')&&!this.mermaidPanel)this.mermaidPanel=this.addChild(new MermaidPanel(this.app,this.panels.get('mermaid')!,()=>this.app.vault.getFileByPath(this.controller.activePath)??undefined,this.mermaidLibrary));
  if(this.tab==='argdown'&&featureEnabled(settings,'argdown')&&!this.argdownPanel)this.argdownPanel=this.addChild(new ArgdownPanel(this.app,this.panels.get('argdown')!,()=>this.app.vault.getFileByPath(this.controller.activePath)??undefined,this.argdownLibrary));
  if(this.tab==='tetrad'&&featureEnabled(settings,'tetrad')&&!this.tetradPanel)this.tetradPanel=this.addChild(new TetradPanel(this.app,this.panels.get('tetrad')!,()=>this.app.vault.getFileByPath(this.controller.activePath)??undefined,this.tetradStore,()=>defaultTetradFormat(this.controller.settings())));
  if(this.tab==='companion'&&featureEnabled(settings,'companion')&&!this.companionPanel)this.companionPanel=this.addChild(new CompanionPanel(this.app,this.panels.get('companion')!,this.companionService,()=>this.controller.activePath,this.leaf));
  this.companionPanel?.setEnabled(featureEnabled(settings,'companion'));
  this.tetradPanel?.setEnabled(featureEnabled(settings,'tetrad'));
  this.graphPanel?.setEnabled(featureEnabled(settings,'graph'));this.searchPanel?.setEnabled(featureEnabled(settings,'search'));this.mermaidPanel?.setEnabled(featureEnabled(settings,'mermaid'));this.argdownPanel?.setEnabled(featureEnabled(settings,'argdown'));
  const enabled=featureEnabled(settings,featureForTab(this.tab));this.empty.hidden=enabled;
  this.panels.get(this.tab)!.hidden=!enabled;if(enabled&&this.ready)this.switchTab(this.tab);
 }
 private update(force = false): void {
  if(this.ready===false||!this.isVisible())return;
  // Never replace a pressed control between pointer/key down and its click.
  if (this.interactionHeld||this.companionPanel?.draggingEntries) {this.updatePending = true; this.forcePending ||= force; return;}
  const c = this.controller, g = c.graph.snapshot;
  if(this.tab==='graph')this.graphPanel?.update();if(this.tab==='search')this.searchPanel?.update();if(this.tab==='companion'){this.companionPanel?.context();return;} if(this.tab==='tetrad'){this.tetradPanel?.context();return;} if (this.tab === 'argdown') {this.argdownPanel?.context(); return;} if (this.tab === 'mermaid') {void this.mermaidPanel?.context(); return;} if (this.tab === 'graph' || this.tab === 'search') return;
  if(!featureEnabled(c.settings(),featureForTab(this.tab)))return;
  const fingerprint = JSON.stringify([this.tab, g.version, c.review.revision, c.activePath, c.status, !!c.abort, c.applyingIdea, !!c.profilePromptSave, c.settings().activeProfile,c.settings().shortcuts,c.shortcutRuns?.revision]);
  if (!force && fingerprint === this.fingerprint) return; this.fingerprint = fingerprint;
  const panel = this.panels.get(this.tab)!, focused = panel.ownerDocument.activeElement;
  const editable = focused instanceof HTMLInputElement || focused instanceof HTMLTextAreaElement || focused instanceof HTMLSelectElement ? focused : undefined;
  const key = focused instanceof HTMLElement && panel.contains(focused) ? focused.dataset.emFocus : undefined;
  const selection = editable instanceof HTMLInputElement || editable instanceof HTMLTextAreaElement ? [editable.selectionStart, editable.selectionEnd] : undefined;
  const expanded = this.disclosures.get(this.tab) ?? new DisclosureState(); this.disclosures.set(this.tab, expanded); expanded.capture(panel);
  const scroll = panel.scrollTop;this.answerEditors?.park(); panel.empty(); const generation = ++this.renderGeneration, tab = this.tab;
  const context: PanelContext = {host: panel, controller: c, state: this.state, navigate: next => this.switchTab(next), repaint: () => this.update(true),
   signal:this.panelAbort.signal,answers:this.answerEditors,
   isCurrent: () => !this.closed&&this.tab === tab && this.renderGeneration === generation,
   run: async action => {try {this.errors.delete(tab); await action();} catch (error) {this.errors.set(tab, errorMessage(error));} if (this.tab === tab) this.update(true);},
  };
  const error = this.errors.get(tab); if (error) panel.createDiv({text: error, cls: 'em-message em-error', attr: {role: 'alert'}});
  if (tab === 'analysis') renderAnalysis(context);
  const restore = () => {
   if (!context.isCurrent()) return;
   expanded.restore(panel);
   if (key) {
    let replacement = Array.from(panel.querySelectorAll<HTMLElement>('[data-em-focus]')).find(el => el.dataset.emFocus === key);
    if (!replacement && key.startsWith('idea-')) replacement = panel.querySelector<HTMLElement>('.em-idea-accept:not(:disabled), .em-idea-undo button:not(:disabled)') ?? undefined;
    if (replacement instanceof HTMLButtonElement && replacement.disabled) replacement = panel.querySelector<HTMLElement>('.em-suggestion[data-decision="pending"] button:not(:disabled), .em-finalize button:not(:disabled)') ?? undefined;
    replacement?.focus({preventScroll: true});
    if (selection && (replacement instanceof HTMLInputElement || replacement instanceof HTMLTextAreaElement)) try {replacement.setSelectionRange(selection[0] ?? 0, selection[1] ?? 0);} catch { /* Non-text input. */ }
   }
   panel.scrollTop = scroll;
  };
  restore();
 }
 onResize(): void {this.syncVisibility();}
 refreshTheme(): void {this.graphPanel?.refreshTheme();}
 refreshBacklinks():void{this.graphPanel?.refreshBacklinks();}
 refreshLanguage():void{
  this.empty?.setText(tr('settings.featureDisabled'));
  this.panels.get(this.tab)?.setAttribute('aria-label',this.getDisplayText());
  void this.controller.run(()=>this.leaf.setViewState({type:this.getViewType(),state:this.getState()}));
  this.graphPanel?.refreshLanguage();this.searchPanel?.refreshLanguage();this.mermaidPanel?.refreshLanguage();this.argdownPanel?.refreshLanguage();this.tetradPanel?.refreshLanguage();this.companionPanel?.refreshLanguage();this.fingerprint='';this.update(true);
 }
 async onClose():Promise<void>{
  this.closed=true;if(this.session){this.session.panel=this.state;this.session.scroll=this.panels.get(this.tab)?.scrollTop;}
  const closing=this.closePanels();if(this.session)this.session.closing=closing;await closing;
 }
 private async closePanels():Promise<void>{
  const errors=await settleSteps([
   ()=>this.unsubscribe?.(),
   ()=>this.operationalStatus?.close(),
   ()=>this.answerEditors?.shutdown(),
   ()=>this.panelAbort?.abort(),
   ()=>{if(this.updateFrame!==undefined)this.contentEl.ownerDocument.defaultView?.cancelAnimationFrame(this.updateFrame);this.updateFrame=undefined;this.updatePending=false;this.forcePending=false;},
   ()=>this.mermaidPanel?.flush(),()=>this.argdownPanel?.flush(),()=>this.tetradPanel?.flush(),
   ()=>{if(this.session){const diagram=this.mermaidPanel??this.argdownPanel??this.tetradPanel;if(diagram)this.session.diagram=diagram.snapshotSession();if(this.companionPanel)this.session.companion=this.companionPanel.snapshotSession();}},
   ()=>this.companionPanel?.shutdown(),()=>this.searchPanel?.destroy(),()=>this.graphPanel?.destroy(),()=>this.contentEl.empty(),
  ]);
  if(errors.length)new Notice(tr('common.workspace_close_failed',{details:errors.map(errorMessage).join(' · ')}),12000);
 }
}
