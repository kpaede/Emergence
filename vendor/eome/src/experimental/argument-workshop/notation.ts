import { t } from '../../i18n';
import type { Notation } from './card-language';

// The spelling on disk never depends on the interface locale.
export const keys = {
  type:'Kartentyp|Card type', id:'ID|ID', placement:'Vorkommen|Placement', reuse:'Wiederverwendung|Reuse',
  label:'Bezeichnung|Name', draft:'Entwurf|Draft', position:'Position|Position', offset:'Versatz|Offset',
  width:'Breite|Width', collapsed:'Eingeklappt|Collapsed', summary:'Zusammenfassung|Summary',
  citation:'Zitat|Citation', context:'Kontext|Context', sourceType:'Quellenart|Source type',
  classifications:'Merkmal|Facet', structure:'Struktur|Structure', members:'Mitglieder|Members',
  premise:'Prämissen im Rahmen|Frame premises', conclusionRole:'Konklusion im Rahmen|Frame conclusion',
  initial:'Ausgang|Initial', moment:'Moment|Moment', result:'Resultat|Result',
  premises:'Prämissen|Premises', conclusion:'Konklusion|Conclusion', inferences:'Schlüsse|Inferences',
  stance:'Schlussrichtung|Inference stance', essayPart:'Essayteil|Essay part',
  acceptance:'Akzeptanz|Acceptance', strength:'Schlussstärke|Inferential strength', reliability:'Zuverlässigkeit|Reliability',
  ignore:'Prüfung auslassen|Ignore check', comment:'Kommentar|Comment', done:'Erledigt|Resolved', verdict:'Urteil|Verdict',
  relation:'Verbindung|Connection', link:'Verknüpfung|Link', references:'Bezug|Reference',
  participants:'Ausgehend von|From', target:'Ziel|Target', family:'Beziehungstyp|Relation type',
  direction:'Richtung|Direction', caption:'Linienbeschriftung|Line label', explanation:'Erläuterung|Explanation',
  weight:'Linienstärke|Line weight', pattern:'Linienstil|Line style', process:'Prozess|Process',
  logical:'Logik|Logic', subdebate:'Teilfrage|Subdebate',
};
export type Field = keyof typeof keys;
export const types = {
  statement:'Aussage|Statement', argument:'Argument|Argument', concept:'Begriff|Concept', example:'Beispiel|Example',
  circumstance:'Sachverhalt|State of affairs', question:'Frage|Question', junction:'Verbindungsknoten|Junction',
  inference:'Schluss|Inference', source:'Quelle|Source', criterion:'Prüfpunkt|Criterion', essay:'Essay|Essay',
  category:'Kategorie|Category', comment:'Kommentar|Comment', note:'Notiz|Note',
};
export const relations = {
  none:'Keine|None', support:'Stützung|Support', critique:'Kritik|Criticism', definition:'Bestimmung|Determination',
  foundation:'Fundierung|Grounding', illustration:'Erschließung|Elucidation', tension:'Spannung|Tension', development:'Entwicklung|Development',
};
export const enums = {
  acceptance:{accept:'Akzeptiert|Accepted',unsure:'Unsicher|Uncertain',reject:'Abgelehnt|Rejected'},
  strength:{strong:'Stark|Strong',weak:'Schwach|Weak',nil:'Ohne Stärke|No force'},
  reliability:{solid:'Zuverlässig|Reliable',shaky:'Fraglich|Questionable',nil:'Unzuverlässig|Unreliable'},
  structure:{visual:'Visueller Rahmen|Visual frame',complex:'Komplex|Complex',argument:'Argumentationskomplex|Argument complex',development:'Entwicklungskomplex|Developmental complex'},
  stance:{support:'Stützung|Support',attack:'Angriff|Attack',reply:'Erwiderung|Reply'},
  essayPart:{introduction:'Einleitung|Introduction',conclusion:'Schluss|Conclusion'},
  verdict:{positive:'Positiv|Positive','needs-work':'Überarbeiten|Needs work',problem:'Problem|Problem'},
  direction:{forward:'Zum Ziel|To target',backward:'Vom Ziel|From target',both:'Beidseitig|Bidirectional',symmetric:'Ohne Pfeil|No arrow'},
  pattern:{dashed:'Gestrichelt|Dashed',dotted:'Gepunktet|Dotted',solid:'Durchgezogen|Solid'},
  weight:{thin:'Dünn|Thin',medium:'Mittel|Medium',thick:'Dick|Thick',heavy:'Sehr dick|Very thick'},
  link:{support:'Stützung|Support',attack:'Angriff|Attack',undercut:'Schlusskritik|Undercut',evidence:'Beleg|Evidence',annotation:'Anmerkung|Annotation',assesses:'Bewertung|Assessment','essay-for':'Essay zu|Essay for'},
  flag:{yes:'Ja|Yes',no:'Nein|No'},
};
export function word(pair:string, lang:Notation) { return pair.split('|')[Number(lang==='en')]; }
export function invalid(value:string):never {throw new Error(t("Invalid property · ","Ungültige Eigenschaft · ")+value);}
export function readEnum<T extends Record<string,string>>(table:T,value:string):keyof T & string {
  return Object.keys(table).find(k=>table[k].split('|').includes(value)) ?? invalid(value);
}
export function splitType<T extends Record<string,string>>(table:T,value:string) {
  const slash=value.indexOf('/');
  const subtype=slash<0 ? undefined : value.slice(slash+1);
  if (subtype!==undefined && (!subtype.trim() || subtype.trim()!==subtype)) invalid(value);
  return {key:readEnum(table,slash<0 ? value : value.slice(0,slash)),subtype};
}
const fields=new Map<string,Field>();
for (const k of Object.keys(keys) as Field[]) for (const spelling of keys[k].split('|')) fields.set(spelling,k);
export function property(line:string) {
  const match=/^([^:]+): (.*)$/.exec(line);
  if(!match) return;
  const section=/^(Verbindung|Connection|Verknüpfung|Link|Kommentar|Comment) ([a-zA-Z][a-zA-Z0-9-]*)$/.exec(match[1]);
  const name=section?.[1] ?? match[1];
  const key=fields.get(name);
  if(!key) return;
  return {key,id:section?.[2],value:match[2],name};
}
export function put(lines:string[],lang:Notation) {
  return (key:Field,value?:string|number,id?:string)=>{
    if(value===undefined) return;
    const prefix=word(keys[key],lang)+(id?' '+id:'')+': ';
    const text=String(value);
    if(text.includes('\n') || /^\|\d+$/.test(text) || !text || text.trim()!==text) {
      lines.push(prefix+'|'+text.split('\n').length,...text.split('\n').map(l=>'  '+l));
    } else lines.push(prefix+text);
  };
}
