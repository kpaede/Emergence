import {Setting} from 'obsidian';
import {t} from '../../i18n';
import {synopsisDepths} from '../../graph/synopsis';
import {listOnly,sourceFor,type GroupId} from '../../graph/content';
import {isVisible,setVisible,synopsisLabel,synopsisPlacement,synopsisPositions,groupsAt,placeSynopsis,reorderSynopsis,removeArea} from '../../graph/synopsis-layout';
import {synopsisRelations,type SynopsisDepth,type SynopsisRelation} from '../../graph/synopsis-types';
import {tagRoots} from '../../graph/synopsis-tags';
import type {SettingsContext} from './context';
import {fieldEditor} from './graph-fields';
import {embedEditor} from './graph-embed';

function depthEditor(ctx:SettingsContext,host:HTMLElement,id:SynopsisRelation,rebuild:()=>void):void{
 const s=ctx.draft,depth=synopsisDepths(s)[id]??1,paused=s.synopsis?.depthEnabled?.[id]===false;
 const builtin=synopsisRelations.find(item=>item===id);
 const help=t('settings.graphDepthHelp')+(builtin?' '+t(`settings.depthHelp_${builtin}`):'');
 const row=new Setting(host).setName(t('settings.graphDepth')).setDesc(help);
 row.addDropdown(select=>{
  select.selectEl.dataset.graphControl='depth';
  select.addOptions({'1':'1','2':'2','3':'3',all:t('settings.all_levels')}).setValue(String(depth)).onChange(value=>{
   const depths={...s.synopsis?.depths};
   if(value!=='1'||depth===1)depths[id]=value==='all'?'all':Number(value) as SynopsisDepth;
   else depths[id]=depth;
   s.synopsis={...s.synopsis,depths,depthEnabled:{...s.synopsis?.depthEnabled,[id]:value!=='1'}};
   ctx.changed();rebuild();
  });
 });
 if(paused&&(s.synopsis?.depths?.[id]??(id==='broader'?3:1))!==1){
  const button=host.createEl('button',{text:t('settings.graphRestoreDepth'),attr:{type:'button','data-graph-control':'resume'}});
  button.onclick=()=>{s.synopsis!.depthEnabled![id]=true;ctx.changed();rebuild();};
 }
}

export function graphInspector(ctx:SettingsContext,host:HTMLElement,id:GroupId,refresh:()=>void,rebuild:()=>void,select:(id:GroupId)=>void):void{
 const s=ctx.draft,source=sourceFor(s,ctx.controller.graph.snapshot,id);
 host.empty();
 const changed=()=>{ctx.changed();refresh();};
 const label=new Setting(host).setName(t('settings.graphLabel')).setClass('em-setting-stack');
 label.addText(input=>{
  input.inputEl.dataset.graphControl='label';input.inputEl.maxLength=200;
  input.setPlaceholder(synopsisLabel(s,id)).setValue(s.synopsis?.labels?.[id]??'').onChange(value=>{
   s.synopsis={...s.synopsis,labels:{...s.synopsis?.labels,[id]:value}};
   if(!value)input.setPlaceholder(synopsisLabel(s,id));
   changed();
  });
 });
 const kind=host.createDiv({cls:'em-g-kind',text:t(`settings.graphKind_${source.kind}`)});
 if(id==='literature')kind.appendText(' · ZotLit');
 new Setting(host).setName(t('settings.graphVisible')).addToggle(toggle=>{
  toggle.toggleEl.dataset.graphControl='visible';
  toggle.setValue(isVisible(s,id)).onChange(value=>{setVisible(s,id,value);ctx.changed();rebuild();});
 });
 if(id==='tags'){
  new Setting(host).setName(t('settings.tagRoots')).setDesc(t('settings.tagRootsHelp')).setClass('em-setting-stack').addText(input=>{
   input.inputEl.dataset.graphControl='tag-roots';
   input.setPlaceholder('#A, #B/C').setValue(s.synopsis?.tagRoots?.join(', ')??'').onChange(value=>{
    s.synopsis={...s.synopsis,tagRoots:tagRoots(value)};changed();
   });
  });
 }else if(id==='backlinks'){
  new Setting(host).setName(t('settings.hideCompanionBacklinks')).setDesc(t('settings.hideCompanionBacklinksHelp')).addToggle(toggle=>{
   toggle.toggleEl.dataset.graphControl='hide-companion';
   toggle.setValue(s.hideCompanionBacklinks!==false).onChange(value=>{s.hideCompanionBacklinks=value;changed();});
  });
  new Setting(host).setName(t('settings.hideDuplicateBacklinks')).setDesc(t('settings.hideDuplicateBacklinksHelp')).addToggle(toggle=>{
   toggle.toggleEl.dataset.graphControl='hide-duplicates';
   toggle.setValue(!!s.synopsis?.hideDuplicateBacklinks).onChange(value=>{s.synopsis={...s.synopsis,hideDuplicateBacklinks:value};changed();});
  });
 }else if(source.kind==='base'||source.kind==='markdown'){
  embedEditor(ctx,host,id,source,refresh,rebuild);
 }else{
  if(id==='links')host.createDiv({cls:'em-muted',text:t('settings.graphLinksHelp')});
  else fieldEditor(ctx,host,id,rebuild);
  depthEditor(ctx,host,id,rebuild);
 }
 const position=synopsisPlacement(s,id).position;
 if(isVisible(s,id)){
  const peers=groupsAt(s,position),index=peers.indexOf(id);
  if(!listOnly(s,id))new Setting(host).setName(t('settings.graphPosition')).addDropdown(drop=>{
   drop.selectEl.dataset.graphControl='position';
   for(const pos of synopsisPositions)if(pos!=='hidden')drop.addOption(pos,t(`settings.${pos}`));
   drop.setValue(position).onChange(value=>{placeSynopsis(s,id,value as typeof position);ctx.changed();rebuild();});
  });
  if(peers.length>1){
   const order=new Setting(host).setName(t('settings.graphOrder')).setDesc((index+1)+' / '+peers.length);
   for(const offset of [-1,1] as const)order.addExtraButton(button=>{
    button.extraSettingsEl.dataset.graphControl=offset===1?'down':'up';
    button.setIcon(offset===1?'arrow-down':'arrow-up').setTooltip(t(offset===1?'settings.graphLater':'settings.graphEarlier'))
     .setDisabled(!peers[index+offset]).onClick(()=>{reorderSynopsis(s,id,offset);ctx.changed();rebuild();});
   });
  }
 }
 if(id.startsWith('custom-')){
  const del=host.createEl('button',{text:t('settings.graphRemoveArea'),cls:'em-g-delete',attr:{type:'button','data-graph-control':'remove-area'}});
  del.onclick=()=>{removeArea(s,id);ctx.changed();select('broader');};
 }
}
