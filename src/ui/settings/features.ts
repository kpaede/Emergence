import {Setting} from 'obsidian';
import {t} from '../../i18n';
import {nameWithoutTooltip} from '../accessibility';
import {addArea,resetPresentation,synopsisLabel,synopsisPositions,type SynopsisPosition} from '../../graph/synopsis-layout';
import {groupIds,type Creatable,type GroupId} from '../../graph/content';
import type {SettingsContext} from './context';
import {graphPreview} from './graph-preview';
import {graphInspector} from './graph-inspector';

const selections=new WeakMap<HTMLElement,GroupId>();

export function graphSettings(ctx:SettingsContext):void{
 const {host,draft:s}=ctx;
 const previous=selections.get(host);
 let selected:GroupId=previous&&groupIds(s).includes(previous)?previous:'broader';
 new Setting(host).setName(t('settings.graphEditor')).setHeading();
 host.createDiv({text:t('settings.graphPreviewHelp'),cls:'em-muted'});
 const area=host.createDiv({cls:'em-graph-configuration'});
 const layout=area.createDiv({cls:'em-graph-settings-layout'});
 const pane=layout.createDiv({cls:'em-graph-preview-pane'});
 const inspector=layout.createDiv({cls:'em-graph-settings-inspector',attr:{role:'region'}});
 const title=inspector.createEl('h3',{cls:'em-g-inspector-title'});
 const body=inspector.createDiv();
 const select=(id:GroupId)=>{
  selected=id;selections.set(host,id);rebuild();
  if(inspector.getBoundingClientRect().top>host.ownerDocument.documentElement.clientHeight-80)title.scrollIntoView({block:'start'});
 };
 const preview=graphPreview(ctx,pane,select);
 const refresh=()=>{
  preview(selected);title.setText(synopsisLabel(s,selected));
  nameWithoutTooltip(inspector,t('settings.graphBranchSettings',{branch:synopsisLabel(s,selected)}),inspector);
 };
 function rebuild(){
  const active=body.ownerDocument.activeElement?.closest<HTMLElement>('[data-graph-control]');
  const key=active&&body.contains(active)?active.dataset.graphControl:undefined;
  graphInspector(ctx,body,selected,refresh,rebuild,select);refresh();
  if(key)[...body.querySelectorAll<HTMLElement>('[data-graph-control]')].find(el=>el.dataset.graphControl===key)?.focus({preventScroll:true});
 }
 pane.createDiv({text:t('settings.graphAutomatic'),cls:'em-muted em-caption'});
 const create=pane.createDiv({cls:'em-g-create'});
 create.createEl('h4',{text:t('settings.graphAddArea')});
 const kind=create.createEl('select',{cls:'dropdown',attr:{'aria-label':t('settings.graphType'),'data-graph-control':'add-kind'}});
 for(const type of ['breadcrumbs','properties','base','markdown'] as const)kind.createEl('option',{value:type,text:t(`settings.graphKind_${type}`)});
 const position=create.createEl('select',{cls:'dropdown',attr:{'aria-label':t('settings.graphPosition'),'data-graph-control':'add-position'}});
 for(const pos of synopsisPositions)if(pos!=='hidden')position.createEl('option',{value:pos,text:t(`settings.${pos}`)});
 position.value='list';
 kind.onchange=()=>{position.hidden=['base','markdown'].includes(kind.value);};
 create.createEl('button',{text:t('settings.graphAdd'),attr:{type:'button','data-graph-control':'add-area'}}).onclick=()=>{
  const id=addArea(s,position.value as SynopsisPosition,kind.value as Creatable);
  ctx.changed();select(id);body.querySelector<HTMLInputElement>('[data-graph-control=label]')?.focus();
 };
 new Setting(host).setName(t('settings.graphReset')).setDesc(t('settings.graphResetHelp')).addButton(button=>{
  button.buttonEl.dataset.graphControl='reset';
  button.setButtonText(t('settings.reset')).onClick(()=>{resetPresentation(s);ctx.changed();rebuild();});
 });
 rebuild();
}
