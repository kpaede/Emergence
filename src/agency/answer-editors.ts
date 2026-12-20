import {Component,type App} from 'obsidian';
import {Compartment,EditorState,Prec} from '@codemirror/state';
import {EditorView} from '@codemirror/view';
import {MermaidMarkdownEditor} from '../mermaid/markdown-editor';
import type {PanelContext} from '../ui/panel';
import type {ShortcutRun} from '../shortcuts/runs';
import {errorMessage} from '../util';
import {t} from '../i18n';

export type AnswerMode='live'|'source'|'read';
import {answerText,originalAnswer} from './answer-text';

/** One native, fileless Obsidian editor; keep its DOM, selection and undo across panel refreshes. */
export class AnswerEditors extends Component {
 private root?:HTMLElement;private editor?:MermaidMarkdownEditor;private run?:ShortcutRun;private context?:PanelContext;
 private readonly permissions=new Compartment();private mode:AnswerMode='live';private editable=false;
 private focused=false;private selection?:Range;private timer?:number;private pending:Promise<void>=Promise.resolve();private disposed=false;private dirty=false;
 constructor(private app:App){super();this.register(()=>{this.disposed=true;this.release();});}
 park():void {
  if(!this.root)return;
  this.focused=this.root.contains(this.root.ownerDocument.activeElement);
  const selection=this.root.ownerDocument.getSelection();
  this.selection=selection?.rangeCount&&this.root.contains(selection.anchorNode)?selection.getRangeAt(0).cloneRange():undefined;
  if(this.focused)this.editor?.native.cm.contentDOM.blur();
  this.root.remove();
 }
 render(host:HTMLElement,run:ShortcutRun,mode:AnswerMode,ctx:PanelContext):void {
  if(this.disposed)return;
  if(this.run?.id!==run.id){this.release();this.run=run;}
  this.context=ctx;
  if(!this.root)this.root=host.createDiv({cls:'em-agency-answer em-agency-markdown'});else host.append(this.root);
  const text=answerText(run),editable=mode!=='read'&&run.status==='complete';
  if(!this.editor){
   try{
    this.editor=this.addChild(new MermaidMarkdownEditor(this.app,this.root,text,undefined,this.app.scope,()=>{},()=>{},{
     inline:true,onEnter:()=>false,onEscape:()=>false,onChange:view=>this.changed(view.state.doc.toString()),onBlur:()=>{void this.flush();},
     extensions:[Prec.highest(this.permissions.of([EditorState.readOnly.of(!editable),EditorView.editable.of(mode!=='read'),EditorView.contentAttributes.of({contenteditable:String(mode!=='read')})])),
      Prec.highest(EditorView.domEventHandlers({paste:event=>{if(event.clipboardData?.files.length){event.preventDefault();return true;}return false;},drop:event=>{if(event.dataTransfer?.files.length){event.preventDefault();return true;}return false;}}))],
    }));
    this.root.setAttribute('data-native-answer-editor','');
   }catch(error){
    this.root.empty();const fallback=this.root.createEl('textarea',{attr:{'aria-label':t('agency.answerSource')}});fallback.value=text;
    fallback.oninput=()=>this.changed(fallback.value);fallback.readOnly=run.status!=='complete'||mode==='read';
    this.root.createDiv({text:t('agency.nativeEditorUnavailable',{reason:errorMessage(error)}),cls:'em-muted'});return;
   }
  }
  const native=this.editor.native,source=mode==='source';
  if(native.sourceMode!==source)native.toggleSource();
  if(this.editable!==editable||this.mode!==mode)native.cm.dispatch({effects:this.permissions.reconfigure([EditorState.readOnly.of(!editable),EditorView.editable.of(mode!=='read'),EditorView.contentAttributes.of({contenteditable:String(mode!=='read')})])});
  this.editable=editable;this.mode=mode;this.root.dataset.answerMode=mode;
  if(native.cm.state.doc.toString()!==text){
   const current=native.cm.state.doc.toString(),append=text.startsWith(current);
   native.cm.dispatch({changes:append?{from:current.length,insert:text.slice(current.length)}:{from:0,to:current.length,insert:text}});
  }
  native.cm.requestMeasure();
  if(this.focused&&mode!=='read')this.editor.focus();
  else if(this.selection){const selection=host.ownerDocument.getSelection();selection?.removeAllRanges();selection?.addRange(this.selection);}
  this.focused=false;this.selection=undefined;
 }
 private changed(text:string):void {
  const run=this.run;if(!run||run.status!=='complete')return;
  const next=text===originalAnswer(run)?undefined:text;if(run.answerEdit===next)return;
  run.answerEdit=next;this.dirty=true;
  if(this.timer)window.clearTimeout(this.timer);
  this.timer=window.setTimeout(()=>{this.timer=undefined;void this.flush();},500);
 }
 async flush():Promise<void>{
  if(this.timer){window.clearTimeout(this.timer);this.timer=undefined;}
  if(!this.dirty){await this.pending.catch(()=>{});return;}
  const store=this.context?.controller.shortcutRuns,run=this.run;if(!store||!run)return;this.dirty=false;
  this.pending=this.pending.catch(()=>{}).then(()=>store.saveEdits(run));
  try{await this.pending;}catch(error){this.dirty=true;if(this.root?.isConnected)this.root.createDiv({text:errorMessage(error),cls:'em-error',attr:{role:'alert'}});}
 }
 private release():void {
  if(this.timer){window.clearTimeout(this.timer);this.timer=undefined;void this.flush();}
  if(this.editor)this.removeChild(this.editor);this.editor=undefined;
  this.root?.remove();this.root=undefined;this.run=undefined;this.focused=false;this.selection=undefined;
 }
 clear():void{this.release();}
 async shutdown():Promise<void>{await this.flush();this.unload();}
}
