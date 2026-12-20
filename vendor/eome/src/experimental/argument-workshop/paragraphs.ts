import type { WorkshopSnapshot } from './controller';
import { appendCard, editEntity, moveCard, removeLeaf } from './operations';
import { documentIdGenerator } from './card-ids';

// Split at a real paragraph break only. The first card retains the entire
// semantic definition and children. A new sibling starts as plain Markdown.
export function paragraphActions(snapshot:WorkshopSnapshot,entity:string) {
  const {document,originals}=snapshot;
  const card=document.definitions.get(entity);
  if(!card || card.properties.definition?.junction) return {};
  const {markdown,node,properties:{placement}}=card;
  const at=markdown.indexOf('\n\n');
  const split=at>0 && markdown.slice(at+2).trim() && !/(?:^|\n)[ \t]*(?:\x60{3}|~{3})/.test(markdown) ?
    (source:string)=>{
      const newId=documentIdGenerator(document)('','');
      const first=editEntity(source,entity,markdown.slice(0,at));
      const next=appendCard(first,markdown.slice(at+2),{entity:newId,placement:newId,definition:{kind:'statement',label:''}});
      return moveCard(next,newId,placement,false);
    } : undefined;
  // Never retire an addressable object or flatten a nested branch on merge.
  const neighbor=document.cards.find(c=>c.node.line===node.endLine+1 && c.node.indent===node.indent);
  const old=neighbor && originals.get(neighbor.properties.entity);
  const merge=neighbor && old && !old.headerLines && !neighbor.node.children.length &&
    neighbor.node.checkbox==='none' && neighbor.markdown && !snapshot.frames.owners.has(neighbor.properties.placement) ?
    (source:string)=>editEntity(removeLeaf(source,neighbor.properties.placement),entity,markdown+'\n\n'+neighbor.markdown) : undefined;
  return {split,merge};
}
