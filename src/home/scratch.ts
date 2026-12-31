import {Component,MarkdownView,Modal,TFile,Keymap,setTooltip,type App} from 'obsidian';
import {MermaidMarkdownEditor} from '../mermaid/markdown-editor';
import {iconAction,sectionHeader} from './controls';
import {t} from '../i18n';
import {Draft} from './draft';
import {openNote} from './navigation';

export class Scratch extends Component {
 private draft?:Draft;
 private editor?:MermaidMarkdownEditor;
 private timer?:number;
 private status:HTMLElement;
 private stopped=false;
 private version=0;
 private loading=true;
 constructor(private app:App,host:HTMLElement,readonly file:TFile){
  super();
  const header=sectionHeader(host,t('home.scratch'));
  const mode=iconAction(header,'code-xml',t('agency.answerSource'),()=>{
   if(!this.editor)return;
   this.editor.native.toggleSource();
   mode.setAttribute('aria-pressed',String(this.editor.native.sourceMode));
   const label=t(this.editor.native.sourceMode?'agency.liveAnswer':'agency.answerSource');
   mode.setAttribute('aria-label',label);setTooltip(mode,label);
   this.editor.focus();
  });
  iconAction(header,'file-pen',t('home.openNote'),event=>{void this.save().then(()=>openNote(app,file,Keymap.isModEvent(event))).catch(()=>this.warn());});
  const body=host.createDiv({cls:'em-home-editor'});
  const info=host.createDiv({cls:'em-home-muted em-home-scratch-info'});
  const name=info.createSpan({text:file.name});name.title=file.path;
  this.status=info.createSpan({attr:{role:'status'}});
  this.registerEvent(app.vault.on('rename',()=>{name.setText(file.name);name.title=file.path;}));
  this.registerEvent(app.vault.on('delete',f=>{if(f===file)this.warn();}));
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
   const draft=this.draft=new Draft(value,update=>this.app.vault.process(this.file,disk=>{
    for(const leaf of this.app.workspace.getLeavesOfType('markdown')){
     if(leaf.view instanceof MarkdownView&&leaf.view.file===this.file&&leaf.view.editor.getValue().replace(/\r\n/gu,'\n')!==disk.replace(/\r\n/gu,'\n'))throw new Error('conflict');
    }
    return update(disk);
   }));
   this.editor=this.addChild(new MermaidMarkdownEditor(this.app,body,draft.text,this.file,this.app.scope,()=>{},()=>{},{
    nativeSize:true,nativeKeyboard:true,onEnter:()=>false,onBlur:()=>{void this.save();},
    onChange:view=>{
     if(this.loading||this.stopped)return;
     draft.text=view.state.doc.toString();this.status.setText(t('home.pending'));
     window.clearTimeout(this.timer);this.timer=window.setTimeout(()=>{void this.save();},450);
    },
   }));
   this.loading=false;this.status.setText(t('home.saved'));void this.sync();
  }catch{mode.remove();if(!this.stopped)this.status.setText(t('home.noEditor'));}
 }
 private warn(){if(!this.stopped)this.status.setText(t('home.conflict'));}
 private async sync(){
  const rev=++this.version;
  try{
   const value=await this.app.vault.read(this.file);
   if(this.stopped||rev!==this.version||!this.editor||!this.draft)return;
   if(!this.draft.accept(value)){this.warn();return;}
   if(this.draft.text!==this.editor.value){
    this.loading=true;this.editor.set(this.draft.text);this.loading=false;
   }
  }catch{this.warn();}
 }
 async save(){
  window.clearTimeout(this.timer);
  try{
   await this.draft?.flush();
   if(this.editor&&!this.stopped&&!this.draft?.dirty)this.status.setText(t('home.saved'));
  }catch{this.warn();}
 }
 async finish(){
  this.stopped=true;
  await this.save();
  if(this.draft?.dirty){
   const recovery=new Modal(this.app);
   recovery.setTitle(t('home.conflict'));recovery.contentEl.createEl('pre',{text:this.draft.text});recovery.open();
  }
 }
}
