import type { Card, WorkshopDocument } from './model';
import { property, types, word, relations, enums } from './notation';
import { ref, referencePattern } from './relation-syntax';

const managed=new Set(['reuse','relation','participants','target','process','link','references','members','premises','conclusion','inferences','logical','subdebate','premise','conclusionRole','initial','moment','result']);
function short(text:string) {
  const clean=text.replace(/\[\[([^\]|]*\|)?([^\]]+)\]\]/g,'$2').replace(/\[([^\]]+)\]\([^)]*\)/g,'$1')
    .replace(/(^|[\s(])(\*{1,2}|_{1,2}|\x60+)(.+?)\2(?=$|[\s.,!?;)])/g,'$1$3').trim().replace(/\s+/g,' ');
  const chars=Array.from(clean.slice(0,125));
  return chars.length<=60 ? clean : chars.slice(0,57).join('').trim()+'…';
}
export function displayName(card:Card) {
  const d=card.properties.definition!;
  return short(d.label) || short(card.markdown.trim().split(/\n\s*\n/,1)[0]) || short(d.subtype ?? '') || word(types[d.content ?? d.kind],card.properties.notation ?? 'de');
}
/** Only visit link-valued fields within the parsed span. No recursive
 * expansion, including when two relations refer to one another. */
export function synchronize(doc:WorkshopDocument,used?:Set<string>) {
  const {source}=doc;
  if(!source.includes('](#^')) return source;
  const labels=new Map<string,string>(),edges=new Map<string,{owner:string;label:string}>();
  for(const [owner,c] of doc.definitions) {
    const d=c.properties.definition!, lang=c.properties.notation ?? 'de';
    labels.set(owner,displayName(c));
    for(const r of d.relations ?? []) edges.set(r.id,{owner,label:short(r.caption || r.subtype || word(relations[r.family],lang))});
    for(const l of d.links ?? []) edges.set(l.id,{owner,label:short(l.caption || word(enums.link[l.kind],lang))});
  }
  for(const c of doc.cards) {
    const label=labels.get(c.properties.entity);
    if(label) labels.set(c.properties.placement,label);
  }
  const nl=source.includes('\r\n')?'\r\n':'\n',lines=source.split(nl);
  for(const card of doc.cards) {
    if(!card.headerLines || !card.node.text.includes('](#^')) continue;
    const start=card.node.line-Number(doc.implicitFormat);
    const header=card.node.text.split('\n',card.headerLines);
    for(let i=0;i<header.length;i++) {
      const field=property(header[i]);
      if(!field || !managed.has(field.key)) continue;
      lines[start+i]=lines[start+i].replace(referencePattern,(original:string,_old:string,id:string,edge?:string)=>{
        const record=edge && edges.get(edge);
        const owner=record ? record.owner : id;
        used?.add(owner);
        const label=edge ? record && record.label : labels.get(owner);
        return label ? ref(owner,edge,label) : original;
      });
    }
  }
  return lines.join(nl);
}
