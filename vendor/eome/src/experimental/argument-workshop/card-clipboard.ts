import { synchronize } from './managed-links';
import { isEnglish } from './card-language';
import { t } from '../../i18n';
import { encodeNodeContent } from '../../domain/outline-format';
import { blankWorkshop, readWorkshop, finishWorkshop } from './codec';
import { roleKeys, type WorkshopDocument, type Properties, type Definition } from './model';
import { documentIdGenerator, uniqueCardId } from './card-ids';
import { branchOf } from './card-motion';
import { encodeArgumentCard } from './outline-syntax';
import { frameMembers } from './frame-members';
import { appendCard, moveCard, reviseDefinition } from './operations';
import { acceptsContent } from './landscape';
import { workshopSettings } from './workshop-layout-preference';
import type { WorkshopSnapshot } from './controller';

// The clipboard is a small, independent Markdown outline. No in-memory link
// to the original note or to the previous contents of the system clipboard.
function cloneOutline(doc:WorkshopDocument, included:Set<string>, keys=uniqueCardId()) {
  const cards=doc.cards.filter(c=>included.has(c.properties.placement));
  const occurrences=new Map<string,string>(), entities=new Map<string,string>();
  for (const {properties:p} of cards) {
    const id=keys(p.placement,'karte');
    occurrences.set(p.placement,id);
    if (!entities.has(p.entity) || p.definition) entities.set(p.entity,id);
  }
  const wires=new Map<string,string>();
  const entries=Array.from(entities.keys()).map(key=>doc.definitions.get(key)?.properties.definition);
  for (const d of entries) {
    for (const r of d?.relations ?? []) if ((r.onRelation || entities.has(r.target)) && r.participants.every(id=>entities.has(id))) wires.set(r.id,keys(r.id,'linie'));
    for (const r of d?.links ?? []) if (entities.has(r.target)) wires.set(r.id,keys(r.id,'linie'));
  }
  let added=true;
  while (added) {
    added=false;
    for (const d of entries) for (const r of d?.relations ?? []) {
      if (r.onRelation && r.participants.every(id=>entities.has(id)) && !wires.has(r.target) && wires.has(r.id)) {
        wires.delete(r.id);
        added=true;
      }
    }
  }
  const ids=(list:string[]|undefined,map=entities)=>list?.filter(id=>map.has(id)).map(id=>map.get(id)!);
  const stack:number[]=[];
  return cards.map(({node,properties:p})=>{
    while (stack.length && node.line>stack[stack.length-1]) stack.pop();
    const depth=stack.length;
    stack.push(node.endLine);
    const placement=occurrences.get(p.placement)!;
    const entity=entities.get(p.entity)!;
    const original=doc.definitions.get(p.entity);
    const d=original?.properties.definition;
    if (!d || !original) throw new Error(t("The original card is missing.", "Die Originalkarte fehlt."));
    let definition: Definition | undefined;
    if (entity===placement) {
      definition={...d,
        references:d.references?.filter(r=>entities.has(r.owner) && (!r.edge || wires.has(r.edge))).map(r=>({owner:entities.get(r.owner)!,edge:r.edge && wires.get(r.edge)})),
        junction:d.junction && {...d.junction,participants:ids(d.junction.participants)!,process:d.junction.process && entities.get(d.junction.process),
          target:d.junction.target && (d.junction.onRelation?wires:entities).get(d.junction.target),owner:undefined},
        comments:d.comments?.map(c=>({...c,id:keys(c.id ?? 'kommentar','kommentar')})),
        relations:d.relations?.filter(r=>wires.has(r.id)).map(r=>({...r,id:wires.get(r.id)!,
          participants:ids(r.participants)!,target:(r.onRelation?wires:entities).get(r.target)!,
          process:r.process && entities.get(r.process)})),
        links:d.links?.filter(l=>wires.has(l.id)).map(l=>({...l,id:wires.get(l.id)!,explicitId:true,target:entities.get(l.target)!})),
        logical:d.logical?.filter(r=>r.others.every(id=>entities.has(id))).map(r=>({...r,others:ids(r.others)!})),
        subdebate:ids(d.subdebate),
        members:ids(d.members,occurrences),inferences:ids(d.inferences),
        premises:ids(d.premises),conclusion:d.conclusion && entities.get(d.conclusion),
      };
      if (d.memberRoles) {
        definition.memberRoles={};
        for (const role of roleKeys) definition.memberRoles[role]=ids(d.memberRoles[role],occurrences);
      }
      if (d.kind==='inference' && (!definition.conclusion || definition.premises?.length!==d.premises?.length)) {
        throw new Error(t("Also select the premises and the conclusion.", "Wähle auch die Prämissen und die Konklusion aus."));
      }
    }
    return {depth,markdown:original.markdown,properties:{entity,placement,definition,notation:p.notation,draft:definition?original.properties.draft:undefined,outlineExtensions:definition?original.properties.outlineExtensions:undefined},checkbox:definition?original.node.checkbox:node.checkbox};
  });
}
type Copy = ReturnType<typeof cloneOutline>[number];
function encode(copy:Omit<Copy,'properties'> & {properties:Properties},indent='') {
  return encodeNodeContent(encodeArgumentCard(copy.markdown,copy.properties),copy.checkbox,indent+'\t'.repeat(copy.depth));
}

export function copyCards(snapshot:WorkshopSnapshot,selected:ReadonlySet<string>) {
  const branch=branchOf(snapshot,selected);
  const copies=cloneOutline(snapshot.document,branch.included);
  if (!copies.length) throw new Error(t("Select a card.", "Wähle eine Karte aus."));
  return synchronize(readWorkshop(blankWorkshop()+copies.map(c=>encode(c).join('\n')).join('\n')+'\n'));
}

export function pasteCards(source:string,placement:string,text:string) {
  const plain=text.replace(/\r\n/g,'\n');
  if (!plain.startsWith(blankWorkshop())) return;
  const clip=readWorkshop(plain);
  if (!clip.cards.length) return;
  const doc=readWorkshop(source);
  const target=doc.cards.find(c=>c.properties.placement===placement);
  if (!target) throw new Error(t("The target card is missing.", "Die Zielkarte fehlt."));
  const keys=documentIdGenerator(doc);
  const copies=cloneOutline(clip,new Set(clip.cards.map(c=>c.properties.placement)),keys);
  for(const c of copies) c.properties.notation=isEnglish(source)?'en':'de';
  const group=target.properties.definition?.structure;
  const parent=target.properties.entity;
  const indent=target.node.indent+(group?'' : '\t');
  const {keyboard}=workshopSettings(source);
  const newline=source.includes('\r\n')?'\r\n':'\n';
  const clipOwners=frameMembers(clip).owners;
  const external=copies.filter((_,index)=>!clipOwners.has(clip.cards[index].properties.placement));
  if (!group && keyboard.predicate && acceptsContent(doc.definitions.get(parent))) {
    for (const copy of external) {
      const {entity,definition}=copy.properties;
      if (copy.depth || !definition || definition.structure==='visual' ||
        !['statement','argument','inference','category'].includes(definition.kind)) continue;
      definition.relations=[...definition.relations ?? [],{...keyboard.predicate,
        id:keys('r-'+entity+'-'+parent,'relation'),participants:[],target:parent}];
    }
  }
  const lines=doc.workingSource.split(newline);
  lines.splice(target.node.endLine+1,0,...copies.map(c=>encode(c,indent).join(newline)));
  let next=finishWorkshop(lines.join(newline),doc);
  const owner=group ? placement : frameMembers(doc).owners.get(placement);
  const frame=owner && doc.cards.find(c=>c.properties.placement===owner);
  if (frame) next=reviseDefinition(next,frame.properties.entity,{
    members:[...frame.properties.definition?.members ?? [],...external.map(c=>c.properties.placement)],collapsed:undefined});
  frameMembers(readWorkshop(next));
  return {source:next,first:external[0]?.properties.placement ?? copies[0].properties.placement};
}

// Import at root level. Ordinary paste may infer an attachment to the active
// card, but importing an independent debate must never assert such an edge.
export function appendDebate(source:string,clip:WorkshopDocument) {
  const doc=readWorkshop(source);
  const copies=cloneOutline(clip,new Set(clip.cards.map(c=>c.properties.placement)),documentIdGenerator(doc));
  const newline=source.includes('\r\n')?'\r\n':'\n';
  const lines=copies.map((copy,i)=>{
    const {position,offset}=clip.cards[i].properties;
    return encode({...copy,properties:{...copy.properties,position,offset,notation:isEnglish(source)?'en':'de'}}).join(newline);
  });
  const result=finishWorkshop(doc.workingSource+(doc.workingSource.endsWith(newline)?'':newline)+lines.join(newline)+newline,doc);
  frameMembers(readWorkshop(result));
  return result;
}

/** In-document duplicate retains external participants. Clipboard transfer
 * to a different file intentionally retains only the selected subgraph. */
export function duplicateJunction(source:string,entity:string) {
  const doc=readWorkshop(source);
  const old=doc.definitions.get(entity);
  const d=old?.properties.definition;
  if(!old || !d?.junction) throw new Error(t("Select a junction.","Wähle einen Verbindungsknoten."));
  const next=documentIdGenerator(doc);
  const fresh=()=>next('','');
  const id=fresh();
  const wires=new Map(d.relations?.map(r=>[r.id,fresh()] as const));
  const map=(key:string)=>key===entity?id:wires.get(key)??key;
  const definition:Definition={...d,
    references:d.references?.map(r=>({owner:map(r.owner),edge:r.edge && map(r.edge)})),
    junction:{...d.junction,target:d.junction.target && map(d.junction.target),participants:d.junction.participants.map(map)},
    relations:d.relations?.map(r=>({...r,id:map(r.id),target:map(r.target),participants:r.participants.map(map)})),
    links:d.links?.map(l=>({...l,id:fresh(),target:map(l.target)})),
    comments:d.comments?.map(c=>({...c,id:c.id && fresh()})),
  };
  return moveCard(appendCard(source,old.markdown,{entity:id,placement:id,definition}),id,old.properties.placement,false);
}
