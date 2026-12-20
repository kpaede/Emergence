import { sourceName } from './source-types';
import { defaultNotation } from './card-language';
import { enums, invalid, property, put, types, word } from './notation';
import { roleKeys, type Properties, validateProperties } from './model';
import { list, ref, relationLines } from './relation-syntax';

export function encodeArgumentCard(markdown:string,p:Properties,lang=p.notation ?? defaultNotation(),omitId=false):string {
  validateProperties(p);
  const fields:string[]=[];
  const add=put(fields,lang);
  const d=p.definition;
  if(d) {
    if(d.subtype && (d.subtype.includes('\n') || d.subtype.trim()!==d.subtype)) invalid(d.subtype);
    add('type',word(types[d.content ?? d.kind],lang)+(d.subtype?'/'+d.subtype:''));
    if(!omitId) add('id',p.entity);
  } else add('reuse',ref(p.entity));
  if(!d || p.placement!==p.entity) add('placement',p.placement);
  if(p.draft) add('draft',word(enums.flag.yes,lang));
  for(const key of ['offset','position'] as const) {
    const point=p[key];
    if(point) add(key,point.x+', '+point.y);
  }
  if(d) {
    if(d.label) add('label',d.label);
    if(d.junction && (d.junction.target || d.junction.participants.length || d.junction.family!=='none' || d.junction.caption || d.junction.subtype || d.junction.explanation || d.junction.weight || d.junction.pattern || d.junction.process || d.junction.direction!=='symmetric')) fields.push(...relationLines(d.junction,lang));
    for(const key of ['acceptance','strength','reliability'] as const) {
      const v=d.assessment?.[key];
      if(v) add(key,word((enums[key] as Record<string,string>)[v] ?? invalid(v),lang));
    }
    if(d.sourceType) add('sourceType',sourceName(d.sourceType,lang));
    for(const key of ['citation','context','summary','width'] as const) add(key,d[key]);
    if(d.collapsed) add('collapsed',word(enums.flag.yes,lang));
    if(d.structure) add('structure',word(enums.structure[d.structure],lang));
    if(d.stance) add('stance',word(enums.stance[d.stance],lang));
    if(d.essayPart) add('essayPart',word(enums.essayPart[d.essayPart],lang));
    for(const key of ['members','premises','inferences','subdebate'] as const) add(key,list(d[key]));
    for(const k of roleKeys) add(k==='conclusion'?'conclusionRole':k,list(d.memberRoles?.[k]));
    if(d.conclusion) add('conclusion',ref(d.conclusion));
    for(const l of d.logical ?? []) add('logical',l.symbol+' '+list(l.others));
    for(const facet of d.classifications ?? []) add('classifications',facet);
    for(const check of d.ignoredChecks ?? []) add('ignore',check);
    for(const r of d.references ?? []) add('references',ref(r.owner,r.edge));
    for(const r of d.relations ?? []) fields.push(...relationLines(r,lang));
    for(const link of d.links ?? []) {
      add('link',word(enums.link[link.kind],lang)+' '+ref(link.target),link.id);
      add('caption',link.caption);
    }
    for(const c of d.comments ?? []) {
      add('comment',c.text,c.id);
      if(c.done) add('done',word(enums.flag.yes,lang));
      if(c.verdict) add('verdict',word(enums.verdict[c.verdict],lang));
    }
  }
  if(markdown) {
    const first=markdown.split('\n',1)[0].replace(/\\+:/,':');
    if(property(first) || /^(?:Verbindung|Connection|Verknüpfung|Link) [^:]*: /.test(first)) markdown=markdown.replace(':','\\:');
    fields.push(markdown);
  }
  return fields.join('\n');
}
