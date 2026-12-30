import {setIcon} from 'obsidian';
import {iconButton} from '../panel';
import {listOnly,sourceFor,type GroupId} from '../../graph/content';
import {t as tr} from '../../i18n';
import type {GraphSnapshot,Settings} from '../../types';
import {synopsisFields,synopsisDepths} from '../../graph/synopsis';
import {allRelations} from '../../graph/synopsis-types';
import {groupsAt,placeSynopsis,reorderSynopsis,setVisible,synopsisLabel,type SynopsisPosition} from '../../graph/synopsis-layout';
import {tagDocument} from '../../graph/tag-properties';
import {RelationsSynopsis} from '../relations-synopsis';
import type {SettingsContext} from './context';

/** A small synthetic graph goes through the actual Graph renderer, without reading note content. */
export function previewGraph(snapshot:GraphSnapshot,settings:Settings):{graph:GraphSnapshot;settings:Settings}{
 const fields=synopsisFields(snapshot,settings),mapped:NonNullable<Settings['synopsis']>['fields']={};
 const graph:GraphSnapshot={version:0,builtAt:0,nodes:[],edges:[],fields:[],groups:[],rules:{},partial:false,diagnostics:[],unresolved:[],breadcrumbsVersion:''};
 const note=(id:string,title:string)=>{graph.nodes.push({id,title,exists:true,type:'md',aliases:[],tags:[],mtime:0,size:0});};
 note('preview.md',tr('settings.sampleNote'));
 note('ref.md',tr('common.linking_note'));
 for(const relation of allRelations(settings)){
  if(listOnly(settings,relation))continue;
  const field='preview-'+relation;graph.fields.push(field);mapped[relation]=[field];
  let source='preview.md';
  for(let step=1;step<=4;step++){
   const id=relation+'-'+step+'.md',names=fields[relation]??[];note(id,step===1?names.join(', ')||synopsisLabel(settings,relation):tr('settings.sampleStep',{step}));
   graph.edges.push({id:relation+step,source,target:id,field,layer:relation==='links'?'obsidian':'breadcrumbs',explicit:true,provenance:'preview',occurrences:[]});source=id;
  }
 }
 const labels={...settings.synopsis?.labels};
 for(const id of settings.synopsis?.custom??[])labels[id]=synopsisLabel(settings,id);
 const sources={...settings.synopsis?.sources};
 for(const id of allRelations(settings))if(!listOnly(settings,id))delete sources[id];
 return {graph,settings:{...settings,synopsis:{...settings.synopsis,sources,fields:mapped,labels}}};
}
const icons={properties:'link',breadcrumbs:'git-fork',legacy:'git-fork',markdown:'file-text',base:'table',backlinks:'links-coming-in',tags:'tags',links:'links-going-out',literature:'book-open'};

/** The placement controls use the same ordering as the live view. A separate
 * synthetic rendering deliberately has no App, file access or query actions. */
export function graphPreview(ctx:SettingsContext,host:HTMLElement,select:(id:GroupId)=>void){
 const s=ctx.draft;
 const map=host.createDiv({cls:'em-g-map'}),list=host.createDiv({cls:'em-g-list'});
 const details=host.createEl('details',{cls:'em-g-sample'});
 details.createEl('summary',{text:tr('settings.graphSample')});
 const canvas=details.createDiv({cls:'em-graph-settings-canvas em-workspace'});
 let current=s,drag:GroupId|undefined,selected:GroupId='broader';
 canvas.inert=true;
 const renderer=new RelationsSynopsis(canvas,()=>current,{
  backlinks:()=>['links-1.md','ref.md'],
  tags:()=>tagDocument({tags:['A','A/B','C']}),activate:()=>{},inspect:()=>{},
 });
 ctx.register?.(()=>renderer.destroy());
 const sample=()=>{
  if(!details.open)return;
  const data=previewGraph(ctx.controller.graph.snapshot,s);
  current=data.settings;renderer.invalidate();renderer.render(data.graph,'preview.md');
 };
 details.ontoggle=sample;
 const droppable=(el:HTMLElement,pos:SynopsisPosition,before?:GroupId)=>{
  const accepts=()=>drag&&drag!==before&&(!listOnly(s,drag)||pos==='list');
  el.ondragover=e=>{if(accepts()){e.preventDefault();e.stopPropagation();el.addClass('is-over');}};
  el.ondragleave=()=>el.removeClass('is-over');
  el.ondrop=e=>{
   e.preventDefault();e.stopPropagation();el.removeClass('is-over');
   if(!drag||!accepts())return;
   const id=drag;drag=undefined;setVisible(s,id,true);placeSynopsis(s,id,pos,before);
   ctx.changed();select(id);
  };
 };
 const refresh=(id:GroupId)=>{
  selected=id;
  const active=host.ownerDocument.activeElement?.closest<HTMLElement>('[data-g-key]');
  const key=active&&host.contains(active)?active.dataset.gKey:undefined;
  map.empty();list.empty();
  const depths=synopsisDepths(s);
  for(const pos of ['top','left','right','bottom','list','hidden'] as const){
   const ids=groupsAt(s,pos),spatial=pos!=='list'&&pos!=='hidden';
   if(!ids.length&&pos==='hidden')continue;
   const slot=(spatial?map:list).createDiv({cls:'em-g-slot',attr:{'data-graph-drop':pos}});
   slot.createDiv({cls:'em-g-caption',text:tr(`settings.${pos}`)});
   if(!ids.length)slot.createSpan({cls:'em-muted',text:tr('settings.graphDrop')});
   if(pos!=='hidden')droppable(slot,pos);
   for(const [index,item] of ids.entries()){
    const source=sourceFor(s,ctx.controller.graph.snapshot,item),label=synopsisLabel(s,item);
    const row=slot.createDiv({cls:'em-g-row',attr:{'data-group':item}});
    row.toggleClass('is-selected',item===selected);row.draggable=true;
    row.ondragstart=e=>{drag=item;e.dataTransfer?.setData('application/x-emergence-synopsis',item);};
    row.ondragend=()=>{drag=undefined;host.querySelectorAll('.is-over').forEach(el=>el.removeClass('is-over'));};
    if(pos!=='hidden')droppable(row,pos,item);
    const pick=row.createEl('button',{cls:'em-g-pick',attr:{type:'button','data-graph-edit':item,'data-g-key':item,'aria-pressed':String(item===selected)}});
    if(!spatial)setIcon(pick.createSpan({cls:'em-g-icon'}),icons[source.kind]);
    pick.createSpan({text:label});
    if(item!=='backlinks'&&item!=='tags'&&!listOnly(s,item)&&depths[item]!==1){
     const n=depths[item]==='all'?'∞':String(depths[item]);
     const hint=pick.createSpan({cls:'em-graph-depth-caption',attr:{'aria-label':tr('settings.graphLevelSummary',{count:n})}});
     setIcon(hint.createSpan(),'layers');hint.appendText(n);
    }
    pick.onclick=()=>select(item);
    const move=(offset:-1|1)=>{if(ids[index+offset]&&pos!=='hidden'){reorderSynopsis(s,item,offset);ctx.changed();select(item);}};
    pick.onkeydown=event=>{
     if(!event.altKey||!['ArrowDown','ArrowUp'].includes(event.key))return;
     event.preventDefault();move(event.key==='ArrowDown'?1:-1);
    };
    if(pos==='list')for(const offset of [-1,1] as const){
     const b=iconButton(row,offset===1?'arrow-down':'arrow-up',tr(offset===1?'settings.graphLater':'settings.graphEarlier')+' · '+label,()=>move(offset));
     b.dataset.gKey=item+offset;b.disabled=!ids[index+offset];
    }
    if(pos==='hidden')iconButton(row,'eye',tr('settings.graphVisible')+' · '+label,()=>{setVisible(s,item,true);ctx.changed();select(item);});
   }
  }
  map.createDiv({cls:'em-g-center',text:tr('settings.sampleNote')});
  if(key){
   const target=[...host.querySelectorAll<HTMLButtonElement>('[data-g-key]')].find(el=>el.dataset.gKey===key&&!el.disabled);
   (target??host.querySelector<HTMLButtonElement>(`[data-graph-edit="${selected}"]`))?.focus({preventScroll:true});
  }
  sample();
 };
 return refresh;
}
