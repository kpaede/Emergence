import {Component,MarkdownView,Modal,TFile,Keymap,setTooltip,type App} from 'obsidian';
import {MermaidMarkdownEditor} from '../mermaid/markdown-editor';
import {iconAction,sectionHeader} from './controls';
import {locale,t} from '../i18n';
import {Draft} from './draft';
import {openNote} from './navigation';

type SaveState='home.pending'|'home.saved'|'home.noEditor'|'home.conflict';

export class Scratch extends Component {
 private draft?:Draft;
 private editor?:MermaidMarkdownEditor;
 private timer?:number;
 private status:HTMLElement;
 private state?:SaveState;
 private body:HTMLElement;
 readonly refreshLabels:()=>void;
 get closing(){return !!this.finishing;}
 private stopped=false;
 private finishing?:Promise<void>;
 private version=0;
 private loading=true;
 constructor(private app:App,host:HTMLElement,readonly file:TFile,addAction:(header:HTMLElement)=>HTMLButtonElement,private autofocus=false){
  super();
  const header=sectionHeader(host,t('home.scratch'));
  const create=addAction(header);
  const mode=iconAction(header,'code-xml',t('agency.answerSource'),()=>{
   if(!this.editor)return;
   this.editor.native.toggleSource();
   mode.setAttribute('aria-pressed',String(this.editor.native.sourceMode));
   const label=t(this.editor.native.sourceMode?'agency.liveAnswer':'agency.answerSource');
   mode.setAttribute('aria-label',label);setTooltip(mode,label);
   this.editor.focus();
  });
  mode.setAttribute('aria-pressed','false');
  const open=iconAction(header,'file-pen',t('home.openNote'),event=>{void this.beforeSwitch().then(()=>openNote(app,file,Keymap.isModEvent(event))).catch(()=>this.warn());});
  const body=this.body=host.createDiv({cls:'em-home-editor'});
  const info=host.createDiv({cls:'em-home-muted em-home-scratch-info'});
  const name=info.createSpan({text:file.name});name.title=file.path;
  this.status=info.createSpan({attr:{role:'status'}});
  let language=locale();
  this.refreshLabels=()=>{
   if(language===locale())return;
   language=locale();
   header.querySelector('h3')?.setText(t('home.scratch'));
   for(const [button,label] of [[create,t('home.new')],[open,t('home.openNote')],[mode,t(this.editor?.native.sourceMode?'agency.liveAnswer':'agency.answerSource')]] as const){
    button.setAttribute('aria-label',label);setTooltip(button,label);
   }
   if(this.state)this.setStatus(this.state);
  };
  this.registerEvent(app.vault.on('rename',()=>{name.setText(file.name);name.title=file.path;}));
  this.registerEvent(app.vault.on('modify',f=>{if(f===file)void this.sync();}));
  this.registerDomEvent(body,'click',event=>{
   const link=(event.target as Element).closest<HTMLElement>('.internal-link,.cm-hmd-internal-link,.internal-embed');
   const ref=link?.getAttribute('data-href')??link?.getAttribute('src')??link?.textContent;
   if(!ref||link?.classList.contains('cm-hmd-internal-link')&&!Keymap.isModEvent(event))return;
   const target=app.metadataCache.getFirstLinkpathDest(ref.split('#')[0]!,file.path);
   if(target instanceof TFile&&target.extension==='md'&&!ref.includes('#')){
    event.preventDefault();event.stopPropagation();void openNote(app,target,Keymap.isModEvent(event)).catch(()=>this.warn());
   }
  },{capture:true});
  this.register(()=>{this.stopped=true;window.clearTimeout(this.timer);});
  void this.mount(body,mode);
 }
 private async mount(body:HTMLElement,mode:HTMLButtonElement){
  try{
   const value=await this.app.vault.read(this.file);
   if(this.stopped)return;
   const draft=this.draft=new Draft(value,update=>{
    if(this.app.vault.getFileByPath(this.file.path)!==this.file)throw new Error('conflict');
    return this.app.vault.process(this.file,disk=>{
    for(const leaf of this.app.workspace.getLeavesOfType('markdown')){
     if(leaf.view instanceof MarkdownView&&leaf.view.file===this.file&&leaf.view.editor.getValue().replace(/\r\n/gu,'\n')!==disk.replace(/\r\n/gu,'\n'))throw new Error('conflict');
    }
    return update(disk);
    });
   });
   this.editor=this.addChild(new MermaidMarkdownEditor(this.app,body,draft.text,this.file,this.app.scope,()=>{},()=>{},{
    nativeSize:true,nativeKeyboard:true,onEnter:()=>false,onBlur:()=>{void this.save();},
    onChange:view=>{
     if(this.loading||this.stopped)return;
     this.version++;draft.text=view.state.doc.toString();this.setStatus('home.pending');
     window.clearTimeout(this.timer);this.timer=window.setTimeout(()=>{void this.save();},450);
    },
   }));
   this.loading=false;this.setStatus('home.saved');void this.sync();
   if(this.autofocus&&body.isShown())this.editor.focus();
  }catch{mode.remove();if(!this.stopped)this.setStatus('home.noEditor');}
 }
 private setStatus(state:SaveState){this.state=state;this.status.setText(t(state));}
 private warn(){if(!this.stopped)this.setStatus('home.conflict');}
 private async sync(){
  const rev=++this.version;
  try{
   const value=await this.app.vault.read(this.file);
   if(this.stopped||rev!==this.version||!this.editor||!this.draft)return;
   if(!this.draft.accept(value)){this.warn();return;}
   if(!this.draft.dirty)this.setStatus('home.saved');
   if(this.draft.text!==this.editor.value){
    this.loading=true;try{this.editor.set(this.draft.text);}finally{this.loading=false;}
   }
  }catch{this.warn();}
 }
 async beforeSwitch(){
  await this.save();
  if(this.draft?.dirty)throw new Error(t('home.conflict'));
 }
 async save(){
  window.clearTimeout(this.timer);
  try{
   if(this.draft?.dirty)this.version++;
   await this.draft?.flush();
   if(this.editor&&!this.stopped&&!this.draft?.dirty)this.setStatus('home.saved');
  }catch{this.warn();}
 }
 finish(){return this.finishing??=this.closeDraft();}
 private async closeDraft(){
  this.stopped=true;this.body.inert=true;
  await this.save();
  if(this.draft?.dirty){
   const recovery=new Modal(this.app);
   recovery.setTitle(t('home.conflict'));recovery.contentEl.createEl('pre',{text:this.draft.text});recovery.open();
  }
 }
}
