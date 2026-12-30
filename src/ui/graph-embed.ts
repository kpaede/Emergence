import {Component,MarkdownRenderer,type App} from 'obsidian';
import type {SynopsisLinkActions} from './synopsis-note';
import {baseMarkdown,basesReady,compactActions,embedLink} from '../graph/bases';
import type {BaseSource,MarkdownSource} from '../graph/content';
import {t} from '../i18n';

/** Own one render tree per mount. Detached asynchronous renders cannot replace
 * the next focus, including when two panes explore different notes. */
export function renderEmbed(app:App,host:HTMLElement,source:BaseSource|MarkdownSource,focus:string,actions:SynopsisLinkActions):()=>void{
 const root=new Component();root.load();
 let active=true,revision=0,child:Component|undefined;
 const update=async()=>{
  const token=++revision;
  if(child)root.removeChild(child);
  child=undefined;
  host.empty();
  const el=host.createDiv({cls:'markdown-rendered em-g-embed'});
  try{
   if(!app.vault.getFileByPath(focus)){el.setText(t('settings.graphNoFocus'));return;}
   const file=source.mode==='file'?app.vault.getFileByPath(source.path):null;
   if(source.mode==='file'&&file?.extension!==(source.kind==='base'?'base':'md')){el.setText(t('settings.graphMissingFile'));return;}
   if(source.kind==='base'&&!basesReady(app)){el.setText(t('settings.graphBaseOff'));return;}
   const md=source.kind==='base'?baseMarkdown(source,file?await app.vault.cachedRead(file):source.yaml):
    file?embedLink(file.path,source.fragment):source.text;
   if(!active||token!==revision)return;
   const life=child=root.addChild(new Component());
   compactActions.set(el,(file,event)=>actions.activate({id:file.path,path:file.path,title:file.basename,linktext:file.path,sourcePath:focus,exists:true},event));
   life.register(()=>compactActions.delete(el));
   await MarkdownRenderer.render(app,md,el,focus,life);
   if(!active||token!==revision)life.unload();
  }catch{
   if(active&&token===revision)el.setText(t(source.kind==='base'?'settings.graphInvalidBase':'settings.graphRenderError'));
  }
 };
 if(source.mode==='file'){
  const refresh=(file:{path:string},old?:string)=>{if(file.path===source.path||old===source.path)void update();};
  root.registerEvent(app.vault.on('modify',refresh));
  root.registerEvent(app.vault.on('delete',refresh));
  root.registerEvent(app.vault.on('create',refresh));
  root.registerEvent(app.vault.on('rename',refresh));
 }
 void update();
 return ()=>{active=false;root.unload();host.empty();};
}
