import {ItemView,Modal,Notice,type ViewStateResult,type WorkspaceLeaf} from 'obsidian';
import {nativeFileScope} from '../companion/native-sandbox';
import {nativePlugins,type NativeView} from '../companion/native-types';
import {MermaidBinding,noteText} from '../mermaid/binding';
import {t} from '../i18n';
import type {EomeHost} from './host';
import {blockBody,blockDocument,blockKey,workshopBlocks,workshopLanguage} from './block-source';

export const blockViewType='emergence-argument-block';
export class WorkshopBlockView extends ItemView {
 private binding?:MermaidBinding;
 private editor?:NativeView;
 private restore?:()=>void;
 private fullscreen?:Modal;
 constructor(leaf:WorkspaceLeaf,private owner:EomeHost){super(leaf);}
 getViewType(){return blockViewType;}
 getIcon(){return 'git-fork';}
 getDisplayText(){return [t('workshop.title'),this.binding?.file.basename].filter(Boolean).join(' · ');}
 getState(){
  const b=this.binding;
  return b?{path:b.file.path,index:b.index,key:blockKey(b.source)}:{};
 }
 async onOpen(){
  this.addAction('maximize-2',t('workshop.fullscreen'),()=>this.expand());
  this.contentEl.addClass('em-workshop-block');
 }
 async setState(state:Record<string,unknown>,result:ViewStateResult){
  await super.setState(state,result);
  await this.release();
  this.contentEl.empty();
  try{
   const file=typeof state.path==='string'&&this.app.vault.getFileByPath(state.path);
   if(!file||typeof state.index!=='number')throw Error(t('workshop.stale'));
   const note=await noteText(this.app,file),block=workshopBlocks(note)[state.index];
   if(!block||blockKey(block.source)!==state.key)throw Error(t('workshop.stale'));
   const binding=this.binding=new MermaidBinding(this.app,file,note,block,workshopLanguage);
   let text=blockDocument(block.source);
   const write=async(next:string)=>{
    if(this.binding!==binding)throw Error(t('workshop.stale'));
    await binding.save(blockBody(next,block.source));
    text=next;
   };
   const showSource=()=>{this.fullscreen?.close();void this.app.workspace.openLinkText(file.path,'',false);};
   const stage=this.contentEl.createDiv({cls:'em-workshop-block-stage'});
   const path=[file.parent?.path==='/'?'':file.parent?.path,'Emergence-'+crypto.randomUUID()+'.md'].filter(Boolean).join('/');
   const scope=nativeFileScope(this.app,this.leaf,stage,file,path,file.basename,nativePlugins.workshop.type,()=>text,write,showSource);
   this.restore=()=>scope.restore();
   const editor=this.editor=this.owner.createSectionEditor('workshop',scope.leaf,scope.app,showSource,{
    active:()=>this.binding===binding,write,error:error=>new Notice(String(error)),saveLineage:async()=>{},
   });
   editor.startPanelsCollapsed=false;
   stage.append(editor.containerEl);editor.containerEl.dataset.type=nativePlugins.workshop.type;
   scope.setView(editor);editor.app=scope.app;editor.load();editor.file=null;editor.data=text;
   await editor.onOpen();
   if(this.editor!==editor)return;
   editor.file=scope.file;await editor.onLoadFile?.(scope.file);
  }catch(error){await this.release();this.contentEl.setText(String(error));}
 }
 private expand(){
  const stage=this.contentEl.querySelector<HTMLElement>('.em-workshop-block-stage');
  if(!stage||this.fullscreen)return;
  const modal=this.fullscreen=new Modal(this.app);
  modal.modalEl.addClass('em-mm-fullscreen','em-workshop-block');
  modal.setTitle(this.getDisplayText());
  modal.onOpen=()=>{modal.contentEl.append(stage);};
  modal.onClose=()=>{this.fullscreen=undefined;this.contentEl.append(stage);};
  modal.open();
 }
 private async release(){
  this.fullscreen?.close();
  const editor=this.editor,binding=this.binding;
  try{await editor?.onClose();await binding?.pending;}
  catch(error){new Notice(String(error));}
  finally{
   editor?.unload();editor?.containerEl.remove();this.restore?.();binding?.dispose();
   this.editor=undefined;this.binding=undefined;this.restore=undefined;
  }
 }
 async onClose(){await this.release();}
}
