import {buildFieldRelations, type FieldRelations} from './field-relations';
import {fieldAllowedForSource, isWorkField} from './field-scope';
import type {GraphSnapshot, Settings, LiteratureReference} from '../types';
import {configuredFields,choicesFor} from './content';
import {displayFields} from './property-links';
import {defaultSynopsisDepths, allRelations, type AncestorPath, type SynopsisDepth, type SynopsisEntry, type SynopsisNote, type SynopsisRelation} from './synopsis-types';

// A disabled legacy switch meant direct links, even with a stored higher limit.
export function usesDepth(settings: Settings, relation: SynopsisRelation): boolean {
 const saved = settings.synopsis?.depths?.[relation];
 return settings.synopsis?.depthEnabled?.[relation] ?? (relation === 'broader' || (saved !== undefined && saved !== 1));
}

export function synopsisDepths(settings: Settings): Record<SynopsisRelation, SynopsisDepth> {
 const depths = defaultSynopsisDepths();
 if (settings.graphStructure?.depth) depths.broader = settings.graphStructure.depth as 1 | 2 | 3;
 for (const relation of allRelations(settings)) {
  depths[relation] = usesDepth(settings, relation) ? settings.synopsis?.depths?.[relation] ?? depths[relation] ?? 1 : 1;
 }
 return depths;
}
export function synopsisFields(graph: GraphSnapshot, settings: Settings): Record<SynopsisRelation, string[]> {
 const available=displayFields(graph);
 const named = (...names: string[]) => available.filter(field => names.some(name => name.toLocaleLowerCase() === field.toLocaleLowerCase()));
 const legacy = settings.graphStructure;
 const fields: Record<SynopsisRelation, string[]> = {
  broader: legacy?.up ? [legacy.up] : named('Überbau', 'Überordnung'), narrower: legacy?.down ? [legacy.down] : named('Unterbau', 'Unterordnung'),
  similar: legacy?.right ? [legacy.right] : named('Ähnlichkeit'), friction: legacy?.left ? [legacy.left] : named('Reibung'),
  examples: legacy?.examples ? [legacy.examples] : named('Beispiel', 'Beispiele'), literature: named('Literatur'), links: [],
 };
 for(const relation of allRelations(settings)){
  const chosen=configuredFields(settings,graph,relation);
  const options=choicesFor(settings,graph,relation);
  fields[relation]=chosen?.filter(f=>options.includes(f))??fields[relation]??[];
 }
 return fields;
}

export function modelKey(settings:Settings):string{
 const s=settings.synopsis;
 // Editing Markdown or a Base does not change relation adjacency.
 const sources=Object.entries(s?.sources??{}).map(([id,src])=>[id,src?.kind==='base'||src?.kind==='markdown'?src.kind:src]);
 return JSON.stringify([s?.fields,s?.custom,sources,settings.graphStructure]);
}

const deferred=Symbol('deferred');
const models=new WeakMap<GraphSnapshot,{key:string;model:SynopsisGraph}>();

/** Read-only adaptation of existing facts, without another vault scan or metadata store. */
export class SynopsisGraph {
 readonly zotlitTargets = new Set<string>();
 readonly notes = new Map<string, SynopsisNote>();
 readonly fields: Record<SynopsisRelation, string[]>;
 readonly adjacency = new Map<SynopsisRelation, Map<string, Set<string>>>();
 readonly unassignedFields: string[];
 readonly fieldRelations: FieldRelations=new Map();
 readonly tags=new Map<string,string[]>();
 private properties=new Map<string,string[]>();
 private residual=new Map<SynopsisRelation,Map<string,Map<string,string[]>>>();
 private separate=new Set<SynopsisRelation>();
 private returnCounts=new Map<SynopsisRelation,number>();
 private virtualCitations = new Map<string, LiteratureReference[]>();
 private references = new Map<string,LiteratureReference>();
 static *prepare(snapshot:GraphSnapshot,settings:Settings):Generator<void,SynopsisGraph>{
  const key=modelKey(settings);
  const cached=models.get(snapshot);
  if(cached?.key===key)return cached.model;
  const model=new SynopsisGraph(snapshot,settings,deferred);
  yield* model.populate();
  models.set(snapshot,{key,model});
  return model;
 }
 constructor(readonly snapshot: GraphSnapshot, settings: Settings,mode?:typeof deferred) {
  this.fields = synopsisFields(snapshot, settings);
  for(const relation of allRelations(settings)){
   this.adjacency.set(relation,new Map());
   const source=settings.synopsis?.sources?.[relation];
   if(source&&'separate' in source&&source.separate)this.separate.add(relation);
  }
  const selected=new Set(Object.values(this.fields).flat());
  this.unassignedFields=displayFields(snapshot).filter(field=>!selected.has(field));
  if(!mode){
   const work=this.populate();
   while(!work.next().done){/* Synchronous model for non-UI consumers. */}
  }
 }
 private *populate():Generator<void,void>{
  const snapshot=this.snapshot;
  const citations=new Map<string,GraphSnapshot['nodes'][number]['citation']>();
  for (const note of snapshot.nodes){
   yield;
   this.tags.set(note.id,note.tags);
   if(note.properties)this.properties.set(note.id,note.properties);
   if(note.citation){citations.set(note.id,note.citation);continue;}
   if(!note.id.endsWith('.md')&&(note.exists||note.type!=='md'))continue;
   this.notes.set(note.id, {id: note.id, title: note.title, linktext: note.id, sourcePath: '', path: note.id, exists: note.exists});
  }
  const add = (relation: SynopsisRelation, source: string, target: string) => {
   if (source===target || !this.notes.has(source) || !this.notes.has(target)) return;
   const map = this.adjacency.get(relation)!; if (!map.has(source)) map.set(source, new Set()); map.get(source)!.add(target);
  };
  for(const [field,relations] of yield* buildFieldRelations(snapshot))this.fieldRelations.set(field,relations);
  const citationPairs=new Set<string>();
  for(const edge of snapshot.edges){
   if(edge.layer==='zotlit'&&edge.explicit)citationPairs.add(JSON.stringify([edge.source,edge.target]));
   yield;
  }
  const relations=[...this.adjacency.keys()];
  const propertyFields=new Set(displayFields(snapshot));
  const isProperty=(o:GraphSnapshot['edges'][number]['occurrences'][number])=>
   o.kind==='frontmatter'&&!!o.property&&propertyFields.has(o.property.replace(/\.\d+$/u,''));
  const derived: [SynopsisRelation, string, string,string][] = [];
  for (const edge of snapshot.edges) {
   yield;
   if (edge.layer === 'zotlit') this.zotlitTargets.add(edge.target);
   if (!edge.explicit) continue;
   if (edge.layer === 'zotlit') {
    if (this.notes.has(edge.target)){this.keepNative('literature',edge.source,edge.target,'ZotLit');add('literature', edge.source, edge.target);if(edge.reference)this.references.set(edge.target,edge.reference);}
    else {const citation=citations.get(edge.target);if(citation){
     const list=this.virtualCitations.get(edge.source)??[];
     list.push(citation.reference??{citekey:citation.citekey,state:citation.state,indexedKey:citation.indexedKey});
     this.virtualCitations.set(edge.source,list);
    }}
   }
   if (edge.layer === 'obsidian'&&(!edge.occurrences.length||!edge.occurrences.every(isProperty))&&(!citationPairs.size||!citationPairs.has(JSON.stringify([edge.source,edge.target])))) add('links', edge.source, edge.target);
   if (edge.layer !== 'breadcrumbs') continue;
   for (const relation of relations) {
    const fields = this.fields[relation];
    if (fields?.includes(edge.field)) add(relation, edge.source, edge.target);
   }
   // The explicitly mapped two sides describe one hierarchy, without writing an inverse record.
   if (this.fields.broader.includes(edge.field)) derived.push(['narrower', edge.target, edge.source,edge.field]);
   if (this.fields.narrower.includes(edge.field)) derived.push(['broader', edge.target, edge.source,edge.field]);
  }
  for(const {source,field,target,resolved} of snapshot.propertyLinks??[]){
   yield;
   const id=resolved?target:`unresolved:${JSON.stringify([source,target])}`;
   if(!resolved&&!this.notes.has(id))this.notes.set(id,{id,title:target.split('/').at(-1)!,linktext:target,sourcePath:source,exists:false});
   if(!this.notes.has(id)||source===id)continue;
   const map=this.fieldRelations.get(field)??new Map<string,Set<string>>();
   const targets=map.get(source)??new Set<string>();
   targets.add(id);map.set(source,targets);this.fieldRelations.set(field,map);
  }
  for(const relation of relations)for(const field of this.fields[relation]??[])for(const [source,targets] of this.fieldRelations.get(field)??[])for(const target of targets){add(relation,source,target);yield;}
  for (const [relation, source, target,field] of derived){
   this.keepNative(relation,source,target,field);
   add(relation,source,target);yield;
  }
  // Obsidian's unresolved-link index contains real link targets, not invented note paths.
  for (const unresolved of snapshot.unresolved) {
   yield;
   if (!this.notes.has(unresolved.source)) continue;
   const occurrences=unresolved.occurrences??[];
   if(!occurrences.some(o=>o.kind==='body')&&occurrences.some(isProperty))continue;
   const target = unresolved.link.split('|')[0]!.split('#')[0]!;
   if (!target || /\.(?:pdf|png|jpe?g|svg|gif|webp|mp3|mp4|canvas|excalidraw)$/iu.test(target)) continue;
   const known = this.notes.get(target) ?? this.notes.get(target + '.md');
   const id = known?.id ?? `unresolved:${JSON.stringify([unresolved.source, target])}`;
   if (!known) this.notes.set(id, {id, title: target.split('/').at(-1)!.replace(/\.md$/u, ''), linktext: target, sourcePath: unresolved.source, exists: false});
   add('links', unresolved.source, id);
  }
 }
 neighbors(id: string, relation: SynopsisRelation): string[] {
  return [...this.adjacency.get(relation)?.get(id) ?? []];
 }
 fieldNeighbors(id:string,field:string):SynopsisNote[]{return [...this.fieldRelations.get(field)?.get(id)??[]].filter(target=>target!==id).flatMap(id=>this.notes.has(id)?[this.notes.get(id)!]:[]);}
 extraFields(source: string): string[] {
  const tags = this.tags.get(source) ?? [];
  return this.unassignedFields.filter(field=>{
   const linked=!!this.fieldRelations.get(field)?.get(source)?.size;
   if(!this.snapshot.fields.includes(field)||!isWorkField(field,this.snapshot))return linked;
   // Work tags govern empty editors. A stored property is visible even on an untagged note.
   return fieldAllowedForSource(field,tags,this.snapshot)||(linked&&this.properties.get(source)?.includes(field));
  });
 }
 returns(relation:SynopsisRelation):number{return this.returnCounts.get(relation)??0;}
 reference(id:string):LiteratureReference|undefined{return this.references.get(id);}
 citationReferences(id:string):ReadonlyArray<LiteratureReference>{return this.virtualCitations.get(id)??[];}
 citationNotice(id: string): number {return this.citationReferences(id).length;}
 // A mapped hierarchy can supply an inverse without naming its opposite field.
 // Preserve it as a separate path instead of assigning it to every selected field.
 private keepNative(relation:SynopsisRelation,source:string,target:string,key:string){
  const fields=this.fields[relation]??[];
  if(!this.separate.has(relation)||fields.length<2||source===target||!this.notes.has(target)||
     fields.some(field=>this.fieldRelations.get(field)?.get(source)?.has(target)))return;
  const native=this.residual.get(relation)??new Map<string,Map<string,string[]>>();
  const map=native.get(key)??new Map<string,string[]>(),targets=map.get(source)??[];
  if(!targets.includes(target))targets.push(target);
  map.set(source,targets);native.set(key,map);this.residual.set(relation,native);
 }
 private traversals(relation:SynopsisRelation,depth:SynopsisDepth):{field?:string;neighbors:(id:string)=>string[]}[]{
  const fields=this.fields[relation]??[];
  if(depth===1||!this.separate.has(relation)||fields.length<2)return [{neighbors:id=>this.neighbors(id,relation)}];
  return [
   ...fields.map(field=>({field,neighbors:(id:string)=>this.fieldNeighbors(id,field).map(note=>note.id)})),
   ...[...this.residual.get(relation)?.values()??[]].map(map=>({neighbors:(id:string)=>map.get(id)??[]})),
  ];
 }
 /** Only follow edges to the next distance layer. Shared parents keep every
  * equally short route. A back edge never creates another copy of a path. */
 *ancestorPaths(focus:string,depth:SynopsisDepth):Generator<AncestorPath>{
  for(const path of this.traversals('broader',depth))yield* this.paths(focus,depth,path.neighbors,path.field);
 }
 private *paths(focus:string,depth:SynopsisDepth,neighbors:(id:string)=>string[],field?:string):Generator<AncestorPath>{
  const limit=depth==='all'?Infinity:depth;
  const distance=new Map([[focus,0]]),queue=[focus];
  for(let i=0;i<queue.length;i++){
   const id=queue[i]!,step=distance.get(id)!;
   if(step>=limit)break;
   for(const parent of neighbors(id))if(!distance.has(parent)){
    distance.set(parent,step+1);queue.push(parent);
   }
  }
  const frame=(id:string,step:number,cycle:boolean)=>{
   const parents=step<limit?neighbors(id):[];
   const forward=parents.filter(parent=>distance.get(parent)===step+1);
   return {id,forward,index:0,cycle:cycle||forward.length<parents.length};
  };
  const stack=[frame(focus,0,false)];
  while(stack.length){
   const current=stack[stack.length-1]!;
   if(current.index<current.forward.length){
    stack.push(frame(current.forward[current.index++]!,stack.length,current.cycle));
   }else{
    if(stack.length>1&&!current.forward.length)yield {field,notes:stack.slice(1).reverse().map(item=>this.notes.get(item.id)!),cycle:current.cycle};
    stack.pop();
   }
  }
 }
 /** Breadth first expansion: shortest relation-step distance; each adjacency expands once. */
 entries(focus: string, relation: SynopsisRelation, depth: SynopsisDepth): SynopsisEntry[] {
  this.returnCounts.set(relation,0);
  return this.traversals(relation,depth).flatMap(({neighbors,field})=>this.tree(focus,relation,depth,neighbors,field));
 }
 private tree(focus:string,relation:SynopsisRelation,depth:SynopsisDepth,neighbors:(id:string)=>string[],field?:string):SynopsisEntry[]{
  const limit = depth === 'all' ? this.notes.size : depth, expanded = new Set([focus]),distance=new Map([[focus,0]]);let returns=0;
  const entries: SynopsisEntry[] = [], queue = [{id: focus, children: entries, step: 0}];
  for (let index = 0; index < queue.length; index++) {
   const current = queue[index]!; if (current.step >= limit) continue;
   for (const id of neighbors(current.id)) {
    if(distance.has(id)&&distance.get(id)!<current.step+1){returns++;continue;}
    const repeated = expanded.has(id), entry: SynopsisEntry = {field,note: this.notes.get(id)!, children: [], step: current.step + 1, repeated}; current.children.push(entry);
    if (!repeated) {expanded.add(id);distance.set(id,current.step+1); queue.push({id, children: entry.children, step: entry.step});}
   }
  }
  this.returnCounts.set(relation,this.returns(relation)+returns);return entries;
 }
}
