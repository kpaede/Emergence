import type { Notation } from './card-language';
import { defaultNotation } from './card-language';
import { enums, invalid, put, relations, word } from './notation';
import type { Relation } from './vocabulary';
import { defaultDirection } from './vocabulary';
import { patternOf } from './line-style';

// A title identifies the relationship. Its owner is a navigation hint.
export const referencePattern = /\[((?:\\.|[^\]\\])*)\]\(#\^([a-zA-Z][a-zA-Z0-9-]*)(?: "([a-zA-Z][a-zA-Z0-9-]*)")?\)/g;
export function refs(value:string) {
  const pattern=new RegExp(referencePattern.source,'y');
  const result:{owner:string;edge?:string}[]=[];
  for (;;) {
    const m=pattern.exec(value);
    if(!m) invalid(value);
    result.push({owner:m[2],edge:m[3]});
    if(pattern.lastIndex===value.length) return result;
    if(value.slice(pattern.lastIndex,pattern.lastIndex+2)!==', ') invalid(value);
    pattern.lastIndex+=2;
  }
}
export function only(value:string) {
  const list=refs(value);
  if(list.length!==1) invalid(value);
  return list[0];
}
export function targets(value:string) {
  const ids=refs(value).map(r=>r.edge ? invalid(value) : r.owner);
  if(new Set(ids).size!==ids.length) invalid(value);
  return ids;
}
export function target(value:string) { const r=only(value); return r.edge ? invalid(value) : r.owner; }
export function ref(owner:string,edge?:string,label=edge||owner) {
  return '['+label.replace(/[\\[\]*_~\x60<>]/g,'\\$&')+'](#^'+owner+(edge?' "'+edge+'"':'')+')';
}
export const list=(ids?:string[])=>ids?.length ? ids.map(i=>ref(i)).join(', ') : undefined;
export function relationLines(r:Omit<Relation,'target'|'id'> & {target?:string;id?:string},lang:Notation=defaultNotation()) {
  const lines:string[]=[];
  const add=put(lines,lang);
  const to=r.target && (r.onRelation ? ref(r.owner ?? r.target,r.target) : ref(r.target));
  if(r.id) {
    if(!to) invalid(r.id);
    add('relation',to,r.id);
  }
  add('participants',list(r.participants));
  if(!r.id) add('target',to);
  add('family',word(relations[r.family],lang)+(r.subtype ? '/'+r.subtype : ''));
  if(r.direction!==defaultDirection(r.family)) add('direction',word(enums.direction[r.direction],lang));
  add('caption',r.caption);
  add('explanation',r.explanation);
  if(r.pattern || r.sketch) add('pattern',word(enums.pattern[patternOf(r)],lang));
  if(r.weight) add('weight',word(enums.weight[r.weight],lang));
  if(r.process) add('process',ref(r.process));
  return lines;
}
