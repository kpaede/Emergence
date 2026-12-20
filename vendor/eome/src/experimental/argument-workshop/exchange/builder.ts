import { isEnglish } from '../card-language';
import { synchronize } from '../managed-links';
import { t } from '../../../i18n';
import { encodeNodeContent } from '../../../domain/outline-format';
import { blankWorkshop, readWorkshop } from '../codec';
import { uniqueCardId } from '../card-ids';
import { encodeArgumentCard } from '../outline-syntax';
import type { Definition, Kind } from '../model';
import { frameMembers } from '../frame-members';
import { type Data, type Line, fail, idPattern, reference, splitData } from './lex';
import { type Entry, inline } from './data';
import { validateModel } from './model';

export class Builder {
  readonly entries:Entry[]=[];
  readonly definitions=new Map<string,Entry>();
  readonly warnings:string[]=[];
  readonly sections:{level:number;members:Set<string>;definition:Definition}[]=[];
  private readonly names=new Map<string,string>();
  private readonly defined=new Set<string>();
  private readonly used=new Set<string>();
  private readonly generate=uniqueCardId(this.used);
  private readonly placed=new Set<Entry>();
  constructor(readonly front:Data) {}

  warn(line:number,reason:string) {
    this.warnings.push(t('Line ','Zeile ')+line+' · '+reason);
  }
  fresh(base='n') { return this.generate(base,'n'); }
  private claim(title:string) {
    if (idPattern.test(title) && !this.used.has(title)) { this.used.add(title); return title; }
    return this.fresh(title);
  }
  private place(entry:Entry) {
    if (this.placed.has(entry)) return;
    this.entries.push(entry);
    this.placed.add(entry);
  }
  create(id:string,kind:Kind,line:number,label=''):Entry {
    const entry:Entry={properties:{entity:id,placement:id,definition:{kind,label}},
      depth:0,markdown:'',checkbox:'none',line};
    this.definitions.set(id,entry);
    return entry;
  }
  def(id:string):Definition { return this.definitions.get(id)!.properties.definition!; }
  add(kind:Kind,line:number,text:string,data:Data={},title?:string) {
    const key='statement:'+title;
    const existing=title && this.names.get(key);
    const id=existing || (title ? this.claim(title) : this.fresh());
    if (title && (id!==title || this.defined.has(id))) fail(line,t('Duplicate ID · ','Doppelte Kennung · ')+title);
    if (title) { this.names.set(key,id); this.defined.add(id); }
    const entry=this.definitions.get(id) ?? this.create(id,kind,line);
    entry.properties.definition!.kind=kind;
    entry.markdown=text;
    if(Object.keys(data).length) this.warn(line,t('Argdown data omitted','Argdown-Daten ausgelassen'));
    this.place(entry);
    if (kind==='statement'||kind==='argument') this.member(id);
    return id;
  }
  private member(id:string) {
    for (const section of this.sections) section.members.add(id);
  }
  section(row:Line,level:number,text:string,data:Data) {
    while (this.sections.length && this.sections[this.sections.length-1].level>=level) this.sections.pop();
    const id=this.add('category',row.line,inline(text));
    const definition=this.def(id);
    if (Object.keys(data).length) this.warn(row.line,t('Heading data omitted','Überschriftdaten ausgelassen'));
    this.sections.push({level,definition,members:new Set()});
    // Membership is collected by occurrences, not by visual ownership.
    this.allSections.push(this.sections[this.sections.length-1]);
  }
  private readonly allSections:Builder['sections']=[];
  element(text:string,line:number,root=false):string {
    const {body,data}=splitData(text,line);
    const ref=reference.exec(body);
    const suffix=ref && body.slice(ref[0].length);
    if (!ref || (suffix!=='' && !/^:\s+/.test(suffix!))) {
      if (!body) fail(line,t('Missing statement.', 'Aussage fehlt.'));
      return this.add('statement',line,inline(body),data);
    }
    const kind=ref[1]?'statement':'argument';
    const title=ref[1]??ref[2];
    const key=kind+':'+title;
    const defining=!!suffix;
    let id=this.names.get(key);
    const original=id;
    const duplicate=!!id && this.defined.has(id) && defining;
    if (!id || (duplicate && kind==='statement')) {
      id=this.claim(title);
      this.create(id,kind,line,id===title?'':title);
      if (!original) this.names.set(key,id);
      else this.def(original).logical=[...this.def(original).logical??[],{symbol:'==',others:[id]}];
    }
    this.member(id);
    const entry=this.definitions.get(id)!;
    if (duplicate && kind==='argument') this.warn(line,t('Later gist ignored · ','Spätere Beschreibung ignoriert · ')+title);
    else if (defining) {
      this.defined.add(id);
      entry.line=line;
      const content=suffix?.replace(/^:\s+/,'') ?? '';
      entry.markdown=inline(content);
      this.place(entry);
    }
    if(Object.keys(data).length) this.warn(line,t('Argdown data omitted','Argdown-Daten ausgelassen'));
    return id;
  }
  finish() {
    for (const {definition,members} of this.allSections) definition.subdebate=Array.from(members);
    for (const entry of this.definitions.values()) this.place(entry);
    let header=blankWorkshop();
    const front={...this.front};
    delete front['eome-format'];
    const language=front['eome-language'];
    delete front['eome-language'];
    const fields:string[]=[];
    if (language==='de'||language==='en') fields.push('eome-language: '+language);
    else if (language!==undefined) front['eome-language']=language;
    if (Object.keys(front).length) this.warn(1,t('Frontmatter omitted','Frontmatter ausgelassen'));
    if (fields.length) header=header.slice(0,-4)+fields.join('\n')+'\n---\n';
    const lines:string[]=[];
    let level=-1;
    for (const entry of this.entries) {
      const {properties:p,markdown,checkbox,depth,line}=entry;
      if (depth>level+1) fail(line,t('Missing parent.', 'Übergeordnete Karte fehlt.'));
      level=depth;
      try {
        const text=encodeArgumentCard(markdown,p,isEnglish(header)?'en':'de');
        for (const part of encodeNodeContent(text,checkbox,'\t'.repeat(depth))) lines.push(part);
      } catch (error) { fail(line,error instanceof Error?error.message:String(error)); }
    }
    const source=synchronize(readWorkshop(header+(lines.length?lines.join('\n')+'\n':'')));
    const doc=readWorkshop(source);
    frameMembers(doc);
    validateModel(doc);
    return {source,document:doc,warnings:this.warnings,profile:'rfc-0001'};
  }
}
