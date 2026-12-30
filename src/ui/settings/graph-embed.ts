import {Setting} from 'obsidian';
import {t} from '../../i18n';
import {baseDefinition,basesReady} from '../../graph/bases';
import type {BaseSource,MarkdownSource} from '../../graph/content';
import type {SynopsisRelation} from '../../graph/synopsis-types';
import type {SettingsContext} from './context';
import {pickValue} from './graph-fields';

export function embedEditor(ctx:SettingsContext,host:HTMLElement,id:SynopsisRelation,source:BaseSource|MarkdownSource,refresh:()=>void,rebuild:()=>void):void{
 const app=ctx.controller.app,s=ctx.draft;
 const update=(next:BaseSource|MarkdownSource,redraw=false)=>{
  s.synopsis={...s.synopsis,sources:{...s.synopsis?.sources,[id]:next}};
  ctx.changed();if(redraw)rebuild();else refresh();
 };
 const current=()=>s.synopsis!.sources![id] as BaseSource|MarkdownSource;
 const isBase=source.kind==='base';
 if(isBase&&!basesReady(app))host.createDiv({cls:'em-g-missing',text:t('settings.graphBaseOff')});
 host.createDiv({cls:'em-muted',text:t(isBase?'settings.graphBaseContext':'settings.graphMarkdownHelp')});
 new Setting(host).setName(t('settings.graphSource')).addDropdown(drop=>{
  drop.selectEl.dataset.graphControl='mode';
  drop.addOptions({file:t('settings.graphFile'),inline:t('settings.graphInline')}).setValue(source.mode).onChange(mode=>{
   const next={...current()};next.mode=mode==='file'?'file':'inline';if(next.kind==='base')next.view='';
   update(next,true);
  });
 });
 if(source.mode==='file'){
  const file=app.vault.getFileByPath(source.path);
  const row=new Setting(host).setClass('em-setting-stack').setName(t('settings.graphFile')).setDesc(source.path||t('settings.graphMissingFile'));
  if(!file&&source.path)row.descEl.addClass('em-g-missing');
  row.addButton(button=>{
   button.buttonEl.dataset.graphControl='file';
   button.setButtonText(t('settings.graphPick')).onClick(()=>{
    const paths=app.vault.getFiles().filter(f=>f.extension===(isBase?'base':'md')).map(f=>f.path);
    pickValue(ctx,t('settings.graphPick'),paths,path=>{
     const next={...current(),path};if(next.kind==='base')next.view='';
     update(next,true);
    });
   });
  });
  if(!isBase)new Setting(host).setClass('em-setting-stack').setName(t('settings.graphFragment')).addText(input=>{
   input.inputEl.dataset.graphControl='fragment';
   input.setValue(source.fragment).onChange(fragment=>update({...source,fragment}));
  });
 }else{
  new Setting(host).setClass('em-setting-stack').setName(isBase?t('settings.graphCode'):'Markdown').addTextArea(area=>{
   area.inputEl.dataset.graphControl='content';area.inputEl.rows=8;
   area.setValue(isBase?source.yaml:source.text).onChange(text=>{
    const next=current();
    if(next.kind==='base'){update({...next,yaml:text});showViews(text);}
    else update({...next,text});
   });
  });
 }
 if(!isBase)return;
 const views=host.createDiv();
 function showViews(yaml:string){
  views.empty();
  const next=current();if(next.kind!=='base')return;
  try{
   const names=baseDefinition(yaml).views.map(v=>v.name);
   const missing=next.view!==''&&!names.includes(next.view);
   new Setting(views).setName(t('settings.graphView')).addDropdown(drop=>{
    drop.selectEl.dataset.graphControl='view';
    drop.addOption('',t('settings.graphFirstView'));
    for(const name of names)drop.addOption(name,name);
    if(missing)drop.addOption(next.view,next.view+' · '+t('settings.graphMissing'));
    drop.setValue(next.view).onChange(view=>{
     const latest=current();if(latest.kind==='base')update({...latest,view});
    });
   });
  }catch{views.createDiv({cls:'em-g-missing',text:t('settings.graphInvalidBase')});}
 }
 if(source.mode==='inline')showViews(source.yaml);
 else{
  const file=app.vault.getFileByPath(source.path);
  if(file?.extension==='base')void app.vault.cachedRead(file).then(yaml=>{
   if(views.isConnected)showViews(yaml);
  }).catch(()=>views.setText(t('settings.graphInvalidBase')));
 }
 new Setting(host).setName(t('settings.graphPresentation')).addDropdown(drop=>{
  drop.selectEl.dataset.graphControl='presentation';
  drop.addOptions({native:t('settings.graphNative'),compact:t('settings.graphCompact')}).setValue(source.compact?'compact':'native').onChange(value=>{
   const next=current();if(next.kind==='base')update({...next,compact:value==='compact'});
  });
 });
}
