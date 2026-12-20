import { t } from '../../../i18n';
import type { Builder } from './builder';
import { fail } from './lex';
import { invalid } from './data';
type Edge={source:string;target:string;op:string;line:number};
const logical=['==','><','|','!'];
export function logicalRelation(b:Builder,op:string,ids:string[],line:number) {
  if (new Set(ids).size!==ids.length || ids.some(id=>b.def(id).kind!=='statement')) {
    fail(line,t('Logical relations require distinct statements.', 'Logische Relationen erfordern verschiedene Aussagen.'));
  }
  (b.def(ids[0]).logical ??= []).push({symbol:op as '=='|'><'|'!'|'|',others:ids.slice(1)});
}

export function addEdge(b:Builder,edge:Edge) {
  const {op,line}=edge;
  const incoming=['+','-','_','<+','<-','<_'].includes(op);
  const source=incoming ? edge.target : edge.source;
  const target=incoming ? edge.source : edge.target;
  if(logical.includes(op)) return logicalRelation(b,op,[source,target],line);
  const d=b.def(source),id=b.fresh('r');
  if(op.includes('_')) {
    if(b.def(target).kind!=='argument') fail(line,'relationTargets · '+target);
    (d.links ??=[]).push({id,target,kind:'undercut'});
  } else (d.relations ??=[]).push({id,target,family:op.includes('+')?'support':'critique',direction:'forward',sketch:false,participants:[]});
}

export function list(b:Builder,parts:string[],line:number) {
  const ops=parts.filter((_,i)=>i%2===1);
  const ids=parts.filter((_,i)=>i%2===0).map(ref=>b.element(ref,line));
  if(ops.some(op=>op==='|'||op==='!')) {
    if(ops.some(op=>op!==ops[0])) invalid(line,'| / !');
    logicalRelation(b,ops[0],ids,line);
    return;
  }
  ops.forEach((op,i)=>addEdge(b,{source:ids[i],target:ids[i+1],op,line}));
}
