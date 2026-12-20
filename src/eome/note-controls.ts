import {MarkdownRenderChild,Notice,type Plugin,type TFile} from 'obsidian';
import {localizedCommand} from '../i18n/commands';
import {t} from '../i18n';
import {DiagramControls,trackDiagramControls} from '../mermaid/note-controls';
import {noteText} from '../mermaid/binding';
import {fencedSource,type MermaidBlock} from '../mermaid/blocks';
import {nativePlugins} from '../companion/native-types';
import {previewWorkshop} from './engine.mjs';
import {blockViewType,WorkshopBlockView} from './block-view';
import {blockDocument,blockKey,inlineSource,workshopBlocks} from './block-source';
import type {EomeHost} from './host';

type Processor=Parameters<Plugin['registerMarkdownCodeBlockProcessor']>[1];
const report=(error:unknown)=>new Notice(error instanceof Error?error.message:String(error));

async function openBlock(plugin:EomeHost,file:TFile,block:MermaidBlock){
 const {workspace,metadataCache}=plugin.app;
 if(!inlineSource(block.source)){
  const target=metadataCache.getFirstLinkpathDest(block.source.trim().split('\n')[0]!.trim(),file.path);
  if(!target||target.extension!=='md'||target===file)throw Error(t('workshop.stale'));
  const type=nativePlugins.workshop.type;
  const existing=workspace.getLeavesOfType(type).find(leaf=>leaf.getViewState().state?.file===target.path);
  if(existing)return workspace.revealLeaf(existing);
  await workspace.getLeaf('tab').setViewState({type,active:true,state:{file:target.path}});
  return;
 }
 const state={path:file.path,index:block.index,key:blockKey(block.source)};
 const existing=workspace.getLeavesOfType(blockViewType).find(leaf=>{
  const current=leaf.view.getState();
  return current.path===state.path&&current.index===state.index&&current.key===state.key;
 });
 if(existing)return workspace.revealLeaf(existing);
 await workspace.getLeaf('tab').setViewState({type:blockViewType,active:true,state});
}

export function workshopProcessor(plugin:EomeHost,reference?:Processor):Processor{
 return async (source,el,ctx)=>{
  if(el.closest('.eome-arg-embed'))return;
  const file=plugin.app.vault.getFileByPath(ctx.sourcePath);
  if(!file)return;
  const preview=el.createDiv({cls:'em-workshop-note'});
  if(reference&&!inlineSource(source))await reference(source,preview,ctx);
  else{
   preview.addClass('eome-arg-embed');
   const map=preview.createDiv({cls:'eome-arg-map eome-arg-embed-map'});
   class Preview extends MarkdownRenderChild{
    onload(){try{previewWorkshop(map,plugin.app,file!,this,blockDocument(source.replace(/\r?\n$/u,'')));}catch(error){map.setText(String(error));}}
   }
   ctx.addChild(new Preview(map));
  }
  class Pencil extends MarkdownRenderChild{
   onload(){
    this.addChild(trackDiagramControls(plugin,new DiagramControls(el,async root=>{
     const range=ctx.getSectionInfo(root)??ctx.getSectionInfo(el);
     const matches=workshopBlocks(await noteText(plugin.app,file!)).filter(b=>blockKey(b.source)===blockKey(source)&&(!range||b.line>=range.lineStart&&b.line<=range.lineEnd));
     if(matches.length!==1)throw Error(t('workshop.stale'));
     await openBlock(plugin,file!,matches[0]!);
    },report,'.em-workshop-note',()=>t('workshop.edit'))));
   }
  }
  ctx.addChild(new Pencil(el));
 };
}

export function registerWorkshopBlocks(plugin:EomeHost){
 plugin.registerView(blockViewType,leaf=>new WorkshopBlockView(leaf,plugin));
 plugin.registerMarkdownCodeBlockProcessor('emergence-argument',workshopProcessor(plugin));
 localizedCommand(plugin,'workshop.insert',{id:'insert-workshop-block',editorCallback:editor=>{
  const cursor=editor.getCursor(),prefix=editor.getLine(cursor.line).trim()?'\n':'';
  editor.replaceRange(prefix+fencedSource('- '+t('workshop.claim'),'emergence-argument')+'\n',{line:cursor.line,ch:editor.getLine(cursor.line).length});
 }});
 localizedCommand(plugin,'workshop.edit',{id:'edit-workshop-block',editorCheckCallback:(checking,editor,info)=>{
  if(!info.file)return false;
  const offset=editor.posToOffset(editor.getCursor()),block=workshopBlocks(editor.getValue()).find(b=>offset>=b.from&&offset<b.to);
  if(!block)return false;
  if(!checking)void openBlock(plugin,info.file,block).catch(report);
  return true;
 }});
}
