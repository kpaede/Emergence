import { t } from '../../../i18n';
import { readWorkshop } from '../codec';
import type { Card,WorkshopDocument } from '../model';
import { escapeInline } from './data';
import { validateModel } from './model';
import { importArgdown } from './parse';

const markers={support:'+>',attack:'->',undercut:'_>',evidence:':evidence>',assesses:':assesses>',annotation:':annotation>','essay-for':':essay-for>'};
const references=(doc:WorkshopDocument)=>(id:string)=>doc.definitions.get(id)?.properties.definition?.kind==='argument'?'<'+id+'>':'['+id+']';

function rfcBlocks(doc:WorkshopDocument,omitted:Set<string>) {
  const ref=references(doc);
  const blocks:string[]=[],sections:string[]=[];
  const nodes=new Set<string>(),steps=new Set<string>();
  const {binary}=validateModel(doc);
  const flat=(card:Card)=>{
    if (card.markdown.includes('\n')) omitted.add(t('Paragraph breaks · ','Absatzumbrüche · ')+card.properties.entity);
    return escapeInline(card.markdown.replace(/\n/g,' ').trim());
  };
  if (doc.cards.length>doc.definitions.size) omitted.add(t('Repeated placements','Weitere Kartenvorkommen'));
  for (const [id,card] of doc.definitions) {
    const d=card.properties.definition!;
    if(d.junction) {omitted.add(t('Junction · ','Verbindungsknoten · ')+id);continue;}
    if (card.properties.draft) { omitted.add(t('Draft · ','Entwurf · ')+id); continue; }
    if (d.kind==='statement'||d.kind==='argument') {
      const text=flat(card);
      blocks.push(ref(id)+(text?': '+text:''));
      nodes.add(id);
    } else if (d.kind!=='inference'&&!d.subdebate) omitted.add(d.kind+' · '+id);
    if (d.comments?.length) omitted.add(t('Comments · ','Kommentare · ')+id);
    for (const r of d.relations??[]) {
      if (r.onRelation) omitted.add(t('Meta-relation · ','Meta-Kante · ')+r.id);
      if (r.participants.length) omitted.add(t('Joint relation · ','Gemeinsame Kante · ')+r.id);
      if (!r.onRelation && !r.participants.length && !binary.some(e=>e.id===r.id)) omitted.add(r.family+' · '+r.id);
    }
    for (const link of d.links??[]) if (!['support','attack','undercut'].includes(link.kind)) omitted.add(link.kind+' · '+link.id);
  }
  for (const [id,card] of doc.definitions) {
    const d=card.properties.definition!;
    if (nodes.has(id) && d.inferences?.length) {
      const parts=[ref(id),''];
      const labels=new Map<string,number>();
      let index=0;
      const next=(s:string)=>{ labels.set(s,++index); parts.push('('+index+') '+ref(s)); };
      const usable=d.inferences.every(key=>{
        const item=doc.definitions.get(key)!;
        const step=item.properties.definition!;
        return !item.properties.draft && (!step.stance||step.stance==='support') && nodes.has(step.conclusion!) && step.premises!.every(p=>nodes.has(p));
      });
      if (!usable) { omitted.add('PCS · '+id); continue; }
      for (const key of d.inferences) {
        const item=doc.definitions.get(key)!;
        const step=item.properties.definition!;
        if (steps.has(key)) omitted.add(t('Shared step identity · ','Gemeinsame Schrittkennung · ')+key);
        steps.add(key);
        for (const p of step.premises!) if (!labels.has(p)) next(p);
        const references=step.premises!.map(p=>'@'+labels.get(p)!).join(' ');
        const description=flat(item).replace(/@/g,'\\@');
        parts.push('-- '+(description?description+' ':'')+references+' --');
        next(step.conclusion!);
      }
      blocks.push(parts.join('\n'));
    }
    for (const r of d.logical??[]) {
      const members=[id,...r.others];
      if (members.every(s=>nodes.has(s))) blocks.push(members.map(ref).join(' '+r.symbol+' '));
      else omitted.add('Logic · '+id);
    }
    if (d.subdebate && !card.properties.draft) {
      sections.push('# '+(flat(card)||id));
      for (const s of d.subdebate) if (nodes.has(s)) sections.push(ref(s));
    }
  }
  for (const [id,card] of doc.definitions) if (card.properties.definition?.kind==='inference'&&!steps.has(id)) omitted.add('Inference · '+id);
  for (const edge of binary) {
    if (nodes.has(edge.source)&&nodes.has(edge.target)) blocks.push(ref(edge.source)+' '+markers[edge.kind]+' '+ref(edge.target));
    else omitted.add('Relation · '+edge.id);
  }
  omitted.add(t('Workshop IDs for edges and steps, labels, ratings, subtypes, styles and layout','Werkstattkennungen für Kanten und Schritte, Anzeigenamen, Bewertungen, Unterbezeichnungen, Stile und Layout'));
  return [...blocks,...sections];
}

export function exportArgdown(source:string,_format:'rfc-0001'='rfc-0001') {
  const omissions=new Set<string>();
  const text=rfcBlocks(readWorkshop(source),omissions).join('\n\n')+'\n';
  importArgdown(text);
  return {text,omissions:[...omissions]};
}
