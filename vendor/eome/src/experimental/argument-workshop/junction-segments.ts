import type { WorkshopSnapshot } from './controller';
import { reviseDefinition } from './operations';
import type { Relation } from './vocabulary';

// Explicit From/Target notation shares one predicate across its drawn segments.
// Ordinary wires created by drag and drop keep independent relation IDs.
export function junctionSegment(snapshot?:WorkshopSnapshot,id?:string) {
  if(!id?.startsWith(':junction:')) return;
  const [,,entity,end]=id.split(':');
  const j=snapshot?.document.definitions.get(entity)?.properties.definition?.junction;
  if(!j) return;
  const relation:Relation={...j,id,target:j.target ?? ''};
  const change=(source:string,fields:Partial<Relation>) =>
    reviseDefinition(source,entity,{junction:{...j,...fields}});
  const remove=(source:string)=>change(source,end==='$out'
    ? {target:undefined,owner:undefined,onRelation:false}
    : {participants:j.participants.filter(p=>p!==end)});
  return {relation,change,remove};
}
