import type { Definition, WorkshopDocument } from '../model';
import { acceptsRelation } from '../attachment-rules';
import { t } from '../../../i18n';

type Binary = {source:string;target:string;kind:'support'|'attack'|'undercut';id:string};
export type Step = {id:string;premises:string[];conclusion:string};

function issue(rule:string,id:string):never { throw new Error(rule+' · '+id); }

/** §3.3. A shared premise does not connect two steps. The connectivity
 * check is local to this argument and traverses feeds in both directions. */
export function inferentialRoles(id:string,steps:Step[]) {
  const conclusions=new Set(steps.map(s=>s.conclusion));
  const premises=new Set<string>();
  const producers=new Map<string,Step[]>(), consumers=new Map<string,Step[]>();
  function index(map:Map<string,Step[]>,key:string,step:Step) {
    if (!map.has(key)) map.set(key,[]);
    map.get(key)!.push(step);
  }
  for (const step of steps) {
    index(producers,step.conclusion,step);
    for (const key of step.premises) { premises.add(key); index(consumers,key,step); }
  }
  const finals=[...conclusions].filter(s=>!premises.has(s));
  if (steps.length && finals.length!==1) issue('oneFinalConclusion',id);
  const seen=new Set(steps.slice(0,1));
  for (const step of seen) {
    for (const p of step.premises) for (const before of producers.get(p)??[]) seen.add(before);
    for (const after of consumers.get(step.conclusion)??[]) seen.add(after);
  }
  if (seen.size!==steps.length) issue('argumentsFeedConnected',id);
  return {gives:finals,assumes:[...premises].filter(s=>!conclusions.has(s))};
}

export function validateModel(doc:WorkshopDocument) {
  const kind=(id:string)=>doc.definitions.get(id)?.properties.definition?.kind;
  const node=(id:string)=>kind(id)==='argument'||kind(id)==='statement';
  const placements=new Set(doc.cards.map(c=>c.properties.placement));
  const relations=new Map<string,string|undefined>();
  const binary:Binary[]=[];
  const roles=new Map<string,ReturnType<typeof inferentialRoles>>();
  const groups=new Map<string,Set<string>>();
  const logic:{symbol:string;members:string[]}[]=[];
  const assert=(edge:Binary)=>{
    if (!node(edge.source)||!node(edge.target)||(edge.kind==='undercut' && kind(edge.target)!=='argument')) issue('relationTargets',edge.id);
    if (edge.source===edge.target && kind(edge.source)==='statement') issue('noStatementSelfLoop',edge.id);
    binary.push(edge);
  };
  for (const {properties:p} of doc.cards) if (!kind(p.entity)) issue('Placement',p.placement);
  for (const [id,card] of doc.definitions) {
    const d:Definition=card.properties.definition!;
    if (d.kind==='statement') roles.set(id,{gives:[id],assumes:[id]});
    if (d.kind==='inference' && [...d.premises!,d.conclusion!].some(p=>kind(p)!=='statement')) issue('Inference',id);
    if (d.kind==='argument') {
      const steps=(d.inferences??[]).map(key=>{
        const i=doc.definitions.get(key)?.properties.definition;
        if (i?.kind!=='inference') issue('Inference',key);
        return {id:key,premises:i.premises!,conclusion:i.conclusion!};
      });
      roles.set(id,inferentialRoles(id,steps));
    }
    for (const r of d.logical??[]) {
      const members=[id,...r.others];
      if (members.some(m=>kind(m)!=='statement')) issue('logicalArity',id);
      logic.push({symbol:r.symbol,members});
    }
    if (d.subdebate) {
      if (d.kind!=='category' || d.subdebate.some(s=>!node(s))) issue('Subdebate',id);
      groups.set(id,new Set(d.subdebate));
    }
    for (const member of d.members??[]) if (!placements.has(member)) issue('TypedGroup',member);
    for (const l of d.links??[]) {
      if (l.kind==='support'||l.kind==='attack'||l.kind==='undercut') assert({source:id,target:l.target,kind:l.kind,id:l.id});
      else if (!kind(l.target)||!acceptsRelation(d.kind,l.kind,kind(l.target)!)) issue('relationTargets',l.id);
    }
    for (const r of d.relations??[]) {
      const sources=[id,...r.participants];
      if (new Set(sources).size!==sources.length || sources.some(s=>!kind(s)) || (!r.onRelation&&!kind(r.target)) ||
          (r.process&&!kind(r.process))) issue('relationTargets',r.id);
      relations.set(r.id,r.onRelation?r.target:undefined);
      if (r.onRelation) continue;
      if (sources.includes(r.target) && kind(r.target)==='statement') issue('noStatementSelfLoop',r.id);
      if (!r.participants.length && node(id) && node(r.target) && (r.family==='support'||r.family==='critique')) {
        const type=r.family==='support'?'support':'attack';
        if (r.direction==='both'||r.direction==='forward') assert({source:id,target:r.target,kind:type,id:r.id});
        if (r.direction==='both'||r.direction==='backward') assert({target:id,source:r.target,kind:type,id:r.id});
      }
    }
  }
  for(const [id,target] of relations) if(target && !relations.has(target)) issue('relationTargets',id);
  return {binary,logic,roles,groups};
}

/** Compute individual §3 queries on demand. No new links enter the outline. */
export function derivations(doc:WorkshopDocument) {
  const {binary,logic,roles,groups}=validateModel(doc);
  const parent=new Map<string,string>();
  function root(s:string) {
    let v=s;
    while (parent.has(v)) v=parent.get(v)!;
    if (v!==s) parent.set(s,v);
    return v;
  }
  for (const r of logic) if (r.symbol==='==') {
    const a=root(r.members[0]),b=root(r.members[1]);
    if (a!==b) parent.set(a,b);
  }
  const equivalent=(a:string,b:string)=>root(a)===root(b);
  const conflict=(a:string,b:string)=>logic.some(r=>(r.symbol==='><'||r.symbol==='!') &&
    r.members.some(x=>equivalent(x,a)&&r.members.some(y=>x!==y&&equivalent(y,b))));
  return {
    nestedIn(group:string,other:string) {
      const a=groups.get(group),b=groups.get(other);
      return !!a && !!b && a.size<b.size && [...a].every(s=>b.has(s));
    },
    anchored(edge:Binary) {
      const {source,target,kind}=edge;
      return source!==target && kind!=='undercut' && !!roles.get(source)?.gives.some(s=>
        roles.get(target)?.assumes.some(p=>kind==='support'?equivalent(s,p):conflict(s,p)));
    },
    inherited(source:string,target:string,kind:'support'|'attack') {
      if (source===target || binary.some(e=>e.kind===kind && e.source===source && e.target===target)) return false;
      return binary.some(e=>e.kind===kind && (e.source===source || roles.get(source)?.gives.some(s=>equivalent(s,e.source))) &&
        (e.target===target || roles.get(target)?.assumes.some(s=>equivalent(s,e.target))));
    },
  };
}
