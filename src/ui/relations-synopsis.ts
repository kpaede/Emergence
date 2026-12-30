import {t as tr} from '../i18n';
import type {GraphSnapshot, Settings} from '../types';
import {setIcon} from 'obsidian';
import {SynopsisGraph,synopsisDepths,modelKey} from '../graph/synopsis';
import {type SynopsisEntry,type SynopsisRelation} from '../graph/synopsis-types';
import {renderEmbed} from './graph-embed';
import {groupsAt,synopsisAt,synopsisLabel,synopsisPlacement} from '../graph/synopsis-layout';
import {literatureReference} from './literature-reference';
import {synopsisNote,type SynopsisLinkActions} from './synopsis-note';
import {iconButton} from './panel';
import {SynopsisTagRow} from './synopsis-tag-row';
import {synopsisBacklinks,pagedNotes} from './synopsis-registers';
import {SynopsisGeometry} from './synopsis-geometry';
import {fieldAllowedForSource} from '../graph/field-scope';
import {SynopsisEditing, type SynopsisEditingActions} from './synopsis-editing';

/** Relation groups share one node component, typography and depth indicator. */
export class RelationsSynopsis {
 geometry?:SynopsisGeometry; model?:SynopsisGraph;
 private editing?:SynopsisEditing;
 private tags?:SynopsisTagRow;
 private embeds:(()=>void)[]=[];
 private clearEmbeds():void{for(const dispose of this.embeds.splice(0))dispose();}
 private deferred?:()=>void;
 private modelKey='';
 private preparation?:{win:Window;timer:number};
 private paged=false;
 private generation=0; private diagram?:HTMLElement; private focus=''; private fingerprint='';
 constructor(private host:HTMLElement,private settings:()=>Settings,private actions:SynopsisLinkActions,private addRelation?:(relation:SynopsisRelation,source:string)=>void,private addField?:(field:string,source:string)=>void,private editingActions?:SynopsisEditingActions){host.addClass('em-relations-synopsis');}
 render(snapshot:GraphSnapshot,focus:string,activeTitle?:string):void{
  this.cancelPreparation();
  if(this.tags?.busy && this.focus===focus && this.settings().synopsis?.showTags){
   this.deferred=()=>this.render(snapshot,focus,activeTitle);
   return;
  }
  const settings=this.settings(),labelFor=(relation:SynopsisRelation)=>synopsisLabel(settings,relation);
  const depths=synopsisDepths(settings),fingerprint=JSON.stringify([snapshot.version,focus,activeTitle,depths,settings.synopsis,settings.graphStructure]);
  const key=modelKey(settings);
  if(this.model?.snapshot!==snapshot||this.modelKey!==key){
   const work=SynopsisGraph.prepare(snapshot,settings);
   const advance=():boolean=>{
    // Finish tiny previews synchronously and check the clock once per small batch.
    const until=performance.now()+6;
    let steps=0;
    do{
     const result=work.next();
     if(result.done){this.model=result.value;this.modelKey=key;return true;}
    }while(++steps%64!==0||performance.now()<until);
    const win=this.host.ownerDocument.defaultView??window;
    this.preparation={win,timer:win.setTimeout(()=>{
     this.preparation=undefined;
     if(advance())this.render(snapshot,focus,activeTitle);
    },0)};
    return false;
   };
   if(!advance())return;
  }
  if(this.model?.snapshot===snapshot&&fingerprint===this.fingerprint){this.geometry?.schedule();return;} this.fingerprint=fingerprint;
  const sameFocus=this.focus===focus,scroll=this.host.scrollTop;this.focus=focus;
  this.deferred=undefined;this.clearEmbeds();this.tags?.destroy();this.tags=undefined;
  this.editing?.cancelDrag();this.geometry?.destroy();this.paged=false;const generation=++this.generation;this.host.empty();
  const model=this.model!,indexed=model.notes.get(focus);
  // A just-created file can precede both metadata resolution and the next graph refresh.
  const note=activeTitle&&!indexed?.exists
   ? {id:focus,path:focus,title:activeTitle,linktext:focus,sourcePath:'',exists:true}
   : indexed;
  if(!note){this.host.createDiv({text:tr("common.open_a_markdown_note"),cls:'em-muted'});return;}
  const editing=this.editing=new SynopsisEditing(model,this.settings(),focus,this.editingActions);
  const diagram=this.diagram=this.host.createDiv({cls:'em-syn-diagram'});
  const svg=diagram.createSvg('svg',{cls:'em-syn-edges',attr:{'aria-hidden':'true',focusable:'false',width:'100%',height:'0'}});
  const editable=(field:string)=>snapshot.fields.includes(field)&&fieldAllowedForSource(field,model.tags.get(focus)??[],snapshot);
  const makeSection=(relation:SynopsisRelation,parent:HTMLElement)=>{
   const section=parent.createEl('section',{cls:`em-syn-section em-syn-${relation}`,attr:{'data-syn-relation':relation,'data-syn-position':synopsisPlacement(settings,relation).position}});
   const titleId=`em-syn-title-${crypto.randomUUID()}`;section.setAttribute('aria-labelledby',titleId);
   const heading=section.createDiv({cls:'em-syn-heading-slot'}).createDiv({cls:'em-syn-head'}),titleGroup=heading.createDiv({cls:'em-syn-title'}),title=titleGroup.createEl('h3',{text:labelFor(relation),attr:{id:titleId}});
   const count=model.neighbors(focus,relation).length+(relation==='literature'?model.citationNotice(focus):0);title.createSpan({text:` ${count}`,cls:'em-syn-count'});
   if(relation!=='links'&&relation!=='literature'){
    const writable=(model.fields[relation]??[]).filter(editable);
    if(writable.length||!model.fields[relation]?.length){const add=iconButton(titleGroup,'plus',tr("common.add", {value1: labelFor(relation)}),()=>this.addRelation?.(relation,focus),false);add.dataset.synAdd=relation;add.disabled=!note.exists||!writable.length||!this.addRelation;editing.section(section,writable);}
   }
   if(depths[relation]!==1){
    const count=depths[relation]==='all'?'∞':String(depths[relation]);
    const hint=heading.createSpan({cls:'em-graph-depth-caption',attr:{role:'img','aria-label':tr('settings.graphLevelSummary',{count})}});
    setIcon(hint.createSpan({attr:{'aria-hidden':'true'}}),'layers');
    hint.appendText(count);
   }
   return section;
  };
  const above=diagram.createDiv({cls:'em-syn-above'});
  let parents:HTMLElement|undefined,pending:HTMLElement|undefined;
  let ancestorShown:((id:string)=>void)|undefined;
  const iterator=model.ancestorPaths(focus,depths.broader);
  let upcoming:ReturnType<typeof iterator.next>|undefined;
  const renderPaths=()=>{
   if(generation!==this.generation||!parents||!pending)return;
   const start=performance.now();let added=0;
   for(;;){const next=upcoming??iterator.next();upcoming=undefined;if(next.done){pending.remove();this.geometry?.schedule();return;}
    const path=next.value,li=parents.createEl('li',{cls:'em-syn-parent-path'});
    path.notes.forEach((ancestor,i)=>{ancestorShown?.(ancestor.id);if(i)li.createSpan({text:' › ',cls:'em-syn-crumb',attr:{'aria-hidden':'true'}});const link=synopsisNote(li,ancestor,this.actions);if(i===path.notes.length-1)link.dataset.synParentTerminal='';editing.term(link,path.notes[i+1]?.id??focus,ancestor.id,path.field?[path.field]:model.fields.broader);});
    added++;if(added>=100||performance.now()-start>12)break;
   }
   upcoming=iterator.next();if(upcoming.done){pending.remove();this.geometry?.schedule();return;}
   this.paged=true;pending.empty();this.geometry?.schedule();
   pending.createEl('button',{text:tr('common.more_notes')}).onclick=renderPaths;
  };
  diagram.createDiv({cls:'em-syn-join',attr:{'aria-hidden':'true'}});
  const middle=diagram.createDiv({cls:'em-syn-middle'});
  const focusWrap=middle.createDiv({cls:'em-syn-focus-wrap'}),focusFrame=focusWrap.createDiv({cls:'em-syn-focus'});synopsisNote(focusFrame,note,this.actions).setAttribute('aria-current','page');
  const lateral=middle.createDiv({cls:'em-syn-lateral'});
  const populate=(relation:SynopsisRelation,parent:HTMLElement)=>{
   const position=synopsisPlacement(settings,relation).position;
   const section=makeSection(relation,parent),list=section.createEl('ul',{cls:relation==='literature'?'em-syn-bibliography':'em-syn-flow',attr:{'data-syn-list':relation}});
   const entries=model.entries(focus,relation,depths[relation]??1);
   const returns=model.returns(relation);if(returns)list.setAttribute('aria-description',tr("common.back_references_are_not_shown_again_as_new_steps", {value1: returns}));
   if(relation==='literature')pagedNotes(section,model.citationReferences(focus),citation=>{
    const row=(position==='list'?section.createDiv({cls:'em-syn-citation'}):list.createEl('li',{cls:'em-syn-citation'}));row.dataset.synCitekey=citation.citekey??'';
    const reference=literatureReference(row,citation,{open:()=>this.actions.literature?.(citation),format:()=>this.settings().citekeyFormat??'brackets',run:this.actions.run,load:this.actions.referenceActions?()=>this.actions.referenceActions!(citation,focus):undefined,bibliography:this.actions.bibliography?reference=>this.actions.bibliography!(reference,focus):undefined});
    if(position!=='list')reference.querySelector<HTMLElement>('.em-literature-title')!.dataset.synDirect=relation;
   },()=>this.geometry?.schedule());
   if(!entries.length)return;
   const side=position==='right'?'right':'left';
   const work:{entry:SynopsisEntry;list:HTMLElement;parent?:HTMLElement}[]=entries.map(entry=>({entry,list}));
   let index=0;
   const page=()=>{
   if(generation!==this.generation)return;
   const end=index+100;
   for(;index<end&&index<work.length;index++){
    const {entry,list,parent}=work[index]!,li=list.createEl('li',{attr:{'data-syn-step':String(entry.step)}});const actions=relation==='literature'&&model.zotlitTargets.has(entry.note.id)&&this.actions.literature?{...this.actions,activate:(_note:import('../graph/synopsis-types').SynopsisNote,event:MouseEvent)=>{if(event.button!==1)this.actions.literature?.({path:entry.note.path});}}:this.actions;const reference=relation==='literature'?model.reference(entry.note.id):undefined;
    let link:HTMLElement;
    if(reference){li.addClass('em-syn-literature-row');const row=literatureReference(li,{...reference,title:reference.title??entry.note.title},{open:()=>this.actions.literature?.({...reference,path:entry.note.path}),format:()=>this.settings().citekeyFormat??'brackets',run:this.actions.run,load:this.actions.referenceActions?()=>this.actions.referenceActions!(reference,focus):undefined,bibliography:this.actions.bibliography?reference=>this.actions.bibliography!(reference,focus):undefined});link=row.querySelector<HTMLElement>('.em-literature-title')!;link.addClass('em-syn-reference');link.dataset.emNote=entry.note.id;link.id='em-syn-note-'+crypto.randomUUID();}
    else link=synopsisNote(li,entry.note,actions);
    if(parent){link.dataset.synParent=parent.id;link.dataset.synSide=side;link.dataset.synRelation=relation;}else link.dataset.synDirect=relation;
    if(entry.step>3)li.createSpan({text:tr("messages.step",{step:entry.step}),cls:'em-syn-step-meta'});
    link.setAttribute('aria-description',tr("messages.relationStep",{relation:labelFor(relation),step:entry.step,parent:parent?tr("common.via",{value1:parent.textContent??''}):'',repeated:entry.repeated?tr("common.back_reference_or_note_already_reachable"):''}));
    if(relation!=='links'&&relation!=='literature')editing.term(link,parent?.dataset.emNote??focus,entry.note.id,entry.field?[entry.field]:model.fields[relation]??[]);
    if(entry.children.length){
     li.addClass('em-syn-has-steps');
     const nested=li.createEl('ul',{cls:'em-syn-nested '+(relation==='literature'?'em-syn-bibliography':'em-syn-flow'),attr:{'data-side':side,'data-relation':relation}});
     for(const child of entry.children)work.push({entry:child,list:nested,parent:link});
    }
    ancestorShown?.(entry.note.id);
   }
   if(index<work.length){
    this.paged=true;
    const more=section.createEl('button',{text:tr('common.more_notes')});
    more.onclick=()=>{more.remove();page();this.geometry?.schedule();};
   }
   };
   page();
  };
  for(const relation of synopsisAt(settings,'top')){
   if(relation==='broader'){parents=makeSection(relation,above).createEl('ul',{cls:'em-syn-parents'});pending=parents.parentElement!.createDiv({cls:'em-syn-progress',attr:{role:'status','aria-live':'polite'}});}
   else populate(relation,above);
  }
  for(const position of ['left','right'] as const){
   const column=lateral.createDiv({cls:'em-syn-column',attr:{'data-side':position}});
   for(const relation of synopsisAt(settings,position))populate(relation,column);
  }
  if(!lateral.querySelector('section'))lateral.addClass('is-empty');
  for(const relation of synopsisAt(settings,'bottom'))populate(relation,diagram);
  const registers=diagram.createDiv({cls:'em-syn-registers'});
  const extras=()=>{
  for(const field of model.extraFields(focus)){
   const targets=model.fieldNeighbors(focus,field);
   const titleId='em-syn-extra-'+crypto.randomUUID(),section=registers.createEl('section',{cls:'em-syn-section em-syn-extra',attr:{'data-syn-field':field,'aria-labelledby':titleId}}),heading=section.createDiv({cls:'em-syn-head'});
   const titleGroup=heading.createDiv({cls:'em-syn-title'});titleGroup.createEl('h3',{text:field,attr:{id:titleId}}).createSpan({text:' '+targets.length,cls:'em-syn-count'});
   if(editable(field)){const add=iconButton(titleGroup,'plus',tr("common.add", {value1: field}),()=>this.addField?.(field,focus),false);add.disabled=!note.exists||!this.addField;editing.section(section,[field]);}
   const list=section.createEl('ul',{cls:'em-syn-flow'});pagedNotes(section,targets,target=>{
    const link=synopsisNote(list.createEl('li'),target,this.actions);editing.term(link,focus,target.id,[field]);ancestorShown?.(target.id);
   },()=>this.geometry?.schedule());
  }
  };
  const groups=groupsAt(settings,'list');
  let backlinkSlot:HTMLElement|undefined;
  for(const id of groups){
   if(id==='literature')extras();
   if(id==='backlinks'){
    // Deduplication must see all semantic groups regardless of display order.
    backlinkSlot=registers.createDiv();continue;
   }
   if(id==='tags'){
    if(this.actions.tags)this.tags=new SynopsisTagRow(registers,this.actions.tags(focus),settings.synopsis?.tagRoots,this.actions.openTag?.bind(this.actions),
     note.exists?this.actions.tagEditor?.(focus):undefined,()=>{
      this.geometry?.schedule();
      if(!this.tags?.busy&&this.deferred){const render=this.deferred;this.deferred=undefined;render();}
     },synopsisLabel(settings,id));
    continue;
   }
   const source=settings.synopsis?.sources?.[id];
   if(source?.kind==='base'||source?.kind==='markdown'){
    const section=registers.createEl('section',{cls:'em-syn-section em-syn-embed',attr:{'data-group':id}});
    section.createDiv({cls:'em-syn-head'}).createEl('h3',{text:synopsisLabel(settings,id)});
    if(this.actions.app)this.embeds.push(renderEmbed(this.actions.app,section.createDiv(),source,focus,this.actions));
    else section.createDiv({cls:'em-muted',text:tr(`settings.graphKind_${source.kind}`)});
   }else populate(id,registers);
  }
  if(!groups.includes('literature'))extras();
  if(backlinkSlot){
   ancestorShown=synopsisBacklinks(backlinkSlot,diagram,model,focus,settings.synopsis,this.actions,()=>this.geometry?.schedule());
   backlinkSlot.replaceWith(...Array.from(backlinkSlot.children));
  }
  diagram.createSpan({cls:'em-syn-dot',text:'·',attr:{'aria-hidden':'true'}});
  this.geometry=new SynopsisGeometry(diagram,svg);renderPaths();this.geometry.schedule();
  if(sameFocus)this.host.scrollTop=scroll;else this.host.scrollTop=0;
 }
 suspend():void{
  this.cancelPreparation();
  if(this.embeds.length){this.clearEmbeds();this.fingerprint='';}
 }
 refresh():void{this.geometry?.schedule();}
 center():void{const focus=this.diagram?.querySelector<HTMLElement>('.em-syn-focus');if(focus)this.host.scrollTop+=focus.getBoundingClientRect().top-this.host.getBoundingClientRect().top-this.host.clientHeight/2+focus.offsetHeight/2;}
 private cancelPreparation():void{
  if(this.preparation)this.preparation.win.clearTimeout(this.preparation.timer);
  this.preparation=undefined;
 }
 invalidate():void{this.cancelPreparation();this.fingerprint='';}
 dependsOn(affected:Set<string>):boolean{
  if(this.preparation)return true;
  if(!affected.size)return false;
  if(this.paged||this.deferred||!this.diagram)return true;
  for(const item of this.diagram.querySelectorAll<HTMLElement>('[data-em-note]'))if(affected.has(item.dataset.emNote!))return true;
  return false;
 }
 destroy():void{this.cancelPreparation();this.deferred=undefined;this.clearEmbeds();this.tags?.destroy();this.editing?.cancelDrag();this.generation++;this.paged=false;this.geometry?.destroy();this.host.empty();}
}
