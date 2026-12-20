import type { Card, WorkshopDocument } from './model';
import { readWorkshop, rememberTemporary } from './codec';
import { synchronize } from './managed-links';
import { encodeNodeContent } from '../../domain/outline-format';
import { encodeArgumentCard } from './outline-syntax';

function replaceCards(doc:WorkshopDocument,replace:(c:Card,index:number)=>string|undefined) {
  const nl=doc.source.includes('\r\n')?'\r\n':'\n', lines=doc.source.split(nl);
  const result:string[]=[];
  let cursor=0;
  doc.cards.forEach((card,index)=>{
    const replacement=replace(card,index);
    if(replacement===undefined) return;
    const start=card.node.line-Number(doc.implicitFormat);
    while(cursor<start) result.push(lines[cursor++]);
    result.push(...encodeNodeContent(replacement,card.node.checkbox,card.node.indent));
    cursor=card.node.ownEnd!-Number(doc.implicitFormat);
  });
  return result.concat(lines.slice(cursor)).join(nl);
}

// Existing commands can compose arbitrary moves and edits by stable ID.
// Address plain cards just for this transaction, never on disk on open.
export function prepareSession(raw:WorkshopDocument) {
  const originals=new Map<string,Card>();
  if(!raw.cards.some(c=>c.transient)) return {document:raw,originals};
  const projected=replaceCards(raw,c=>{
    if(!c.transient) return;
    originals.set(c.properties.entity,c);
    return encodeArgumentCard(c.markdown,c.properties);
  });
  return {document:originals.size ? readWorkshop(projected) : raw, originals};
}
export function completeSession(source:string,originals:Map<string,Card>,previous:WorkshopDocument) {
  const doc=readWorkshop(source);
  const required=new Set<string>();
  const synced=synchronize(doc,required);
  if(!originals.size && doc.cards.every(c=>previous.definitions.has(c.properties.entity))) return synced;
  const ids=new Map<number,string>();
  let restoredLinks=false;
  const output=replaceCards(synced===source ? doc : readWorkshop(synced),(card,index)=>{
    const {entity,placement,definition:d}=card.properties;
    const old=originals.get(entity);
    const fresh=!previous.definitions.has(entity) && /^e-[0-9a-f]{24}$/.test(entity) && d?.kind==='statement';
    if((!old && !fresh) || !d || entity!==placement || required.has(entity) || d.junction || d.relations?.length || d.links?.length) return;
    ids.set(index,entity);
    const text=encodeArgumentCard(card.markdown,card.properties,undefined,true);
    if(old && text===encodeArgumentCard(old.markdown,old.properties,undefined,true)) {
      restoredLinks ||= !!old.headerLines && old.node.text.includes('](#^');
      return old.node.text;
    }
    restoredLinks ||= text.includes('](#^');
    if(!old?.headerLines && text.split('\n').length===1+Number(!!card.markdown)*card.markdown.split('\n').length && d.kind==='statement' && !d.content && !d.subtype && card.markdown && !card.markdown.startsWith('\n')) return text.slice(text.indexOf('\n')+1);
    return text;
  });
  rememberTemporary(output,ids);
  if(!restoredLinks) return output;
  const final=synchronize(readWorkshop(output));
  rememberTemporary(final,ids);
  return final;
}
