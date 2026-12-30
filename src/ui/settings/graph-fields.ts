import {FuzzySuggestModal,Setting} from 'obsidian';
import {t} from '../../i18n';
import {iconButton} from '../panel';
import {sourceFor,configuredFields,choicesFor,type ContentSource} from '../../graph/content';
import {synopsisFields,synopsisDepths} from '../../graph/synopsis';
import type {SynopsisRelation} from '../../graph/synopsis-types';
import type {SettingsContext} from './context';

export function pickValue(ctx:SettingsContext,title:string,values:string[],choose:(value:string)=>void):void{
 const modal=new class extends FuzzySuggestModal<string>{
  getItems(){return values;}
  getItemText(item:string){return item;}
  onChooseItem(value:string){if(ctx.host.isConnected)choose(value);}
 }(ctx.controller.app);
 modal.setPlaceholder(title);modal.open();
}

export function fieldEditor(ctx:SettingsContext,host:HTMLElement,id:SynopsisRelation,rebuild:()=>void):void{
 const s=ctx.draft,g=ctx.controller.graph.snapshot,source=sourceFor(s,g,id);
 const selected=configuredFields(s,g,id)??synopsisFields(g,s)[id]??[];
 const available=choicesFor(s,g,id);
 const prop=source.kind==='properties',legacy=source.kind==='legacy';
 const ref='group' in source?source.group:undefined;
 const group=ref!==undefined?g.groups.find(item=>item.label===ref):undefined;
 const changeSource=(patch:{group?:string;separate?:boolean})=>{
  if(source.kind!=='breadcrumbs'&&source.kind!=='literature')return;
  const next:ContentSource={...source,...patch};
  s.synopsis={...s.synopsis,sources:{...s.synopsis?.sources,[id]:next}};
  ctx.changed();rebuild();
 };
 const assign=(fields:string[])=>{
  const sources={...s.synopsis?.sources};
  if(!legacy&&(source.kind==='breadcrumbs'||source.kind==='properties'||source.kind==='literature'))sources[id]=source;
  s.synopsis={...s.synopsis,sources,fields:{...s.synopsis?.fields,[id]:fields}};
  ctx.changed();rebuild();
 };
 const name=ref!==undefined?t('settings.graphGroupAdd'):t('settings.graphConfigured');
 const row=new Setting(host).setName(name);
 if(legacy)row.setDesc(t('settings.graphLegacyHelp'));
 if(prop)row.setDesc(t('settings.graphPropertiesHelp'));
 if(ref!==undefined)row.setDesc(t('settings.graphGroupHelp'));
 const list=host.createDiv({cls:'em-g-fields'});
 const pill=(label:string,missing:boolean,remove?:()=>void)=>{
  const el=list.createDiv({cls:'em-g-field'});el.createSpan({text:label});
  if(missing)el.createSpan({text:t('settings.graphMissing'),cls:'em-g-missing'});
  if(remove)iconButton(el,'x',t('settings.graphRemove')+' · '+label,remove);
 };
 if(ref!==undefined)pill(ref,!group);
 for(const field of selected)pill(field,ref!==undefined?!g.fields.includes(field):!available.includes(field),
  ref===undefined?()=>assign(selected.filter(f=>f!==field)):undefined);
 const actions=host.createDiv({cls:'em-g-actions'});
 const button=(key:string,label:string,click:()=>void)=>{
  const b=actions.createEl('button',{text:label,attr:{type:'button','data-graph-control':key}});b.onclick=click;return b;
 };
 if(ref===undefined){
  const options=(prop?available:g.fields).filter(f=>!selected.includes(f));
  const add=button('add-field',t('settings.graphFieldAdd'),()=>pickValue(ctx,t('settings.graphFieldAdd'),options,f=>assign([...selected,f])));
  if(!options.length){add.disabled=true;add.setText(t('settings.graphUnused'));}
 }else button('individual',t('settings.graphGroupIndividual'),()=>changeSource({group:undefined}));
 if(!prop&&!legacy){
  const groups=g.groups.map(item=>item.label);
  const pick=button('group',t('settings.graphGroupAdd'),()=>pickValue(ctx,t('settings.graphGroupAdd'),groups,group=>changeSource({group})));
  if(!groups.length){pick.disabled=true;pick.setText(t('settings.graphNoGroup'));}
 }
 if(!id.startsWith('custom-')||s.synopsis?.fields?.[id]||ref!==undefined){
  button('reset-fields',t('settings.use_default_assignment'),()=>{
   if(s.synopsis?.fields)delete s.synopsis.fields[id];
   if(ref!==undefined)changeSource({group:undefined});
   else{ctx.changed();rebuild();}
  });
 }
 if((source.kind==='breadcrumbs'||source.kind==='literature')&&new Set(selected.filter(f=>g.fields.includes(f))).size>1&&synopsisDepths(s)[id]!==1){
  new Setting(host).setName(t('settings.graphMerge')).setDesc(t('settings.graphMergeHelp')).addDropdown(select=>{
   select.selectEl.dataset.graphControl='traversal';
   select.addOptions({merged:t('settings.graphTogether'),separate:t('settings.graphSeparate')})
    .setValue(source.separate?'separate':'merged').onChange(value=>changeSource({separate:value==='separate'}));
  });
 }
}
