import {sourceCode} from './source-types';
import { defaultNotation, type Notation } from './card-language';
import { uniqueCardId } from './card-ids';
import { keys, property, invalid, types, enums, readEnum, splitType, word, relations, type Field } from './notation';
import { only, refs, target, targets } from './relation-syntax';
import { type Definition, type Feedback, type Link, type Properties, validateProperties } from './model';
import { creationDefinition, contentKeys, defaultDirection, type ContentType, type Relation } from './vocabulary';
export { encodeArgumentCard } from './serialize-card';

const repeatable=new Set<Field>(['comment','relation','link','logical','classifications','ignore','references']);
const shared=new Set<Field>(['id','type','placement','draft','position','offset','reuse']);
export function isCardHeading(text:string) {
  const first=property(text.split('\n',1)[0]);
  return !!first && ['type','id','reuse'].includes(first.key);
}
function point(value:string) {
  if(!/^-?\d+(?:\.\d+)?(?:e[+-]?\d+)?, -?\d+(?:\.\d+)?(?:e[+-]?\d+)?$/i.test(value)) invalid(value);
  const [x,y]=value.split(', ').map(Number);
  return {x,y};
}
function define(value:string):Definition {
  const {key,subtype}=splitType(types,value);
  if(contentKeys.includes(key as ContentType)) return creationDefinition(key as ContentType,subtype);
  return {kind:key as Definition['kind'],label:'',subtype};
}
function setTarget(edge:NonNullable<Definition['junction']>,value:string) {
  const r=only(value);
  edge.target=r.edge ?? r.owner;
  if(r.edge) {edge.onRelation=true;edge.owner=r.owner;}
}

export function decodeArgumentCard(text:string,lang:Notation=defaultNotation(),temporary?:string) {
  const lines=text.split('\n');
  const header=isCardHeading(text);
  let d:Definition={kind:'statement',label:''};
  const p:Properties={entity:'',placement:'',notation:lang};
  let index=0, edge:Definition['junction'], link:Link|undefined, comment:Feedback|undefined;
  const seen=new Set<Field>(),local=new Set<Field>();
  const check=(set:Set<Field>,key:Field)=>{if(set.has(key)) invalid(key);set.add(key);};
  let warning:string|undefined;
  while(header && index<lines.length) {
    const row=property(lines[index]);
    if(!row) {
      if(/^(?:Verbindung|Connection|Verknüpfung|Link) [^:\\]*: /.test(lines[index])) invalid(lines[index]);
      if(/^[A-Za-zÄÖÜäöüß][^:]{0,40}: /.test(lines[index])) warning=lines[index];
      break;
    }
    const {key,id,name}=row;
    let {value}=row;
    if(!index || key==='type') {
      if(keys[key].split('|')[0]!==keys[key].split('|')[1]) p.notation=name===word(keys[key],'en')?'en':'de';
    }
    index++;
    if(/^\|\d+$/.test(value)) {
      if(!['summary','citation','context','label','caption','comment','explanation','sourceType','classifications'].includes(key)) invalid(name);
      const n=Number(value.slice(1)), chunk=lines.slice(index,index+n);
      if(!n || chunk.length!==n || chunk.some(l=>!l.startsWith('  '))) invalid(name);
      value=chunk.map(l=>l.slice(2)).join('\n');
      index+=n;
    } else if(!value.trim()) invalid(name);
    if(!repeatable.has(key)) {
      if(['family','participants','target','caption','direction','pattern','weight','explanation','process','done','verdict'].includes(key)) check(local,key);
      else check(seen,key);
    }
    if(!shared.has(key) && seen.has('reuse')) invalid(name);
    switch(key) {
      case 'type':
        if(seen.has('reuse') || Array.from(seen).some(k=>!shared.has(k)) || comment || link || edge) invalid(name);
        d=define(value);edge=d.junction;break;
      case 'id': if(seen.has('reuse')) invalid(name);p.entity=value;break;
      case 'reuse': if(index!==1) invalid(name);p.entity=target(value);break;
      case 'placement': p.placement=value;break;
      case 'position': case 'offset': p[key]=point(value);break;
      case 'draft': p.draft=readEnum(enums.flag,value)==='yes';break;
      case 'collapsed':d.collapsed=readEnum(enums.flag,value)==='yes';break;
      case 'width': if(!/^\d+$/.test(value) || Number(value)<1 || !Number.isSafeInteger(Number(value))) invalid(value);d.width=Number(value);break;
      case 'summary':case 'citation':case 'context':case 'label':d[key]=value;break;
      case 'sourceType':d.sourceType=sourceCode(value);break;
      case 'classifications':(d.classifications??=[]).push(value);break;
      case 'ignore':(d.ignoredChecks??=[]).push(value);break;
      case 'acceptance':case 'strength':case 'reliability':(d.assessment??={})[key]=readEnum(enums[key],value);break;
      case 'essayPart':d.essayPart=readEnum(enums.essayPart,value);break;
      case 'stance':d.stance=readEnum(enums.stance,value);break;
      case 'structure':d.structure=readEnum(enums.structure,value);break;
      case 'members':case 'premises':case 'inferences':case 'subdebate':d[key]=targets(value);break;
      case 'conclusion':d.conclusion=target(value);break;
      case 'premise':case 'conclusionRole':case 'initial':case 'moment':case 'result':
        (d.memberRoles??={})[key==='conclusionRole'?'conclusion':key]=targets(value);break;
      case 'logical':{
        const m=/^(==|><|!|\|) (.+)$/.exec(value);
        if(!m) invalid(value);
        (d.logical??=[]).push({symbol:m[1] as '=='|'><'|'!'|'|',others:targets(m[2])});break;
      }
      case 'references':(d.references??=[]).push(...refs(value));break;
      case 'comment':
        local.clear();edge=undefined;link=undefined;
        comment={text:value,id};(d.comments??=[]).push(comment);break;
      case 'done':if(!comment) invalid(name);comment.done=readEnum(enums.flag,value)==='yes';break;
      case 'verdict':if(!comment) invalid(name);comment.verdict=readEnum(enums.verdict,value);break;
      case 'link':{
        const m=/^(.+?) (\[.*)$/.exec(value);
        if(!m || !id) invalid(name);
        local.clear();edge=undefined;comment=undefined;
        link={id,kind:readEnum(enums.link,m[1]),target:target(m[2])};(d.links??=[]).push(link);break;
      }
      case 'relation':{
        if(!id) invalid(name);
        local.clear();link=undefined;comment=undefined;
        const r:Relation={id,target:'',participants:[],family:'none',direction:'symmetric',sketch:false};
        setTarget(r,value);(d.relations??=[]).push(r);edge=r;break;
      }
      default:{
        if(key==='caption' && link) {link.caption=value;break;}
        if(!edge) invalid(name);
        switch(key) {
          case 'target':if(edge!==d.junction) invalid(name);setTarget(edge,value);break;
          case 'participants':edge.participants=targets(value);break;
          case 'family':{
            const type=splitType(relations,value);edge.family=type.key;edge.subtype=type.subtype;
            if(!local.has('direction')) edge.direction=defaultDirection(type.key);
            break;
          }
          case 'caption':case 'explanation':edge[key]=value;break;
          case 'direction':edge.direction=readEnum(enums.direction,value);break;
          case 'pattern':{const v=readEnum(enums.pattern,value);edge.pattern=v==='solid'?undefined:v;break;}
          case 'weight':{const v=readEnum(enums.weight,value);edge.weight=v==='medium'?undefined:v;break;}
          case 'process':edge.process=target(value);break;
          default:invalid(name);
        }
      }
    }
  }
  const transient=!p.entity;
  if(transient) p.entity=temporary ?? uniqueCardId()('','');
  if(seen.has('reuse') && !p.placement) invalid('Placement');
  p.placement ||= p.entity;
  if(!seen.has('reuse')) p.definition=d;
  validateProperties(p);
  if(index<lines.length && (property(lines[index].replace(/\\+:/,':')) || /^(?:Verbindung|Connection|Verknüpfung|Link) [^:]*\\: /.test(lines[index]))) lines[index]=lines[index].replace(/\\:/,':');
  return {markdown:lines.slice(index).join('\n'),properties:p,headerLines:index,transient,warning};
}
