import { synchronize } from './managed-links';
import { isEnglish, type Notation } from './card-language';
import { t } from '../../i18n';

import { parseOutline, flattenOutline } from '../../utils/outline';
import { encodeNodeContent, frontmatterEnd, outlineVersion } from '../../domain/outline-format';
import { isWorkshopNote, parseNoteProperties } from '../../integration/note-view-preference';
import type { Card, WorkshopDocument } from './model';
import { decodeArgumentCard, encodeArgumentCard } from './outline-syntax';

const formatProperty = /^(?:eome-outline-format|["']eome-outline-format["'])\s*:/;
export function refreshLabels(source:string) {
  if(!source.includes('](#^')) return source;
  try {return synchronize(readWorkshop(source));} catch {return source;}
}

export function changeNotation(source:string,lang:Notation) {
  const doc=readWorkshop(source);
  const converted=standardOutline(doc,lang);
  const nl=converted.includes('\r\n')?'\r\n':'\n';
  const lines=converted.split(nl);
  const end=frontmatterEnd(lines);
  const field='eome-notation: '+lang;
  const index=lines.slice(0,end).findIndex(l=>/^eome-notation:/.test(l));
  if(index<0) lines.splice(1,0,field); else lines[index]=field;
  return synchronize(readWorkshop(lines.join(nl)));
}
export function blankWorkshop(): string {
  return '---\neome-view: workshop\neome-outline-format: 2\n---\n';
}

// Session identities for plain list items. No path, text or position is encoded in an ID.
const temporary=new Map<string,Map<number,string>>();
export function rememberTemporary(source:string,ids:Map<number,string>) {
  if(!ids.size) return;
  if(temporary.size>=12) temporary.delete(temporary.keys().next().value!);
  temporary.set(source,ids);
}
export function readWorkshop(source: string): WorkshopDocument {
  if (/\r\n/.test(source) && /(^|[^\r])\n/.test(source)) throw new Error(t("Mixed line endings; source retained.", "Uneinheitliche Zeilenumbrüche. Das Original bleibt erhalten."));
  const lines = source.split(/\r?\n/);
  const end = frontmatterEnd(lines);
  const hasFormatProperty = lines.slice(1, end - 1).some(line => formatProperty.test(line));
  const implicitFormat = end > 0 && !hasFormatProperty && isWorkshopNote(parseNoteProperties(source));
  const workingSource = implicitFormat
    ? [lines[0], 'eome-outline-format: 2', ...lines.slice(1)].join(source.includes('\r\n') ? '\r\n' : '\n')
    : source;
  if (outlineVersion(workingSource) !== 2) throw new Error(t("Missing EOME format declaration.", "Fehlende EOME-Formatangabe."));
  const lang=isEnglish(source)?'en':'de';
  const ids=temporary.get(source) ?? new Map<number,string>();
  const roots = parseOutline(workingSource);
  const cards: Card[] = [];
  const definitions = new Map<string, Card>();
  const placements = new Set<string>();
  const relationIds = new Set<string>();
  for (const node of flattenOutline(roots)) {
    let decoded: ReturnType<typeof decodeArgumentCard>;
    try { decoded = decodeArgumentCard(node.text,lang,ids.get(cards.length)); }
    catch (error) {
      const line = node.line + 1 - Number(implicitFormat);
      throw new Error(t('Line ', 'Zeile ') + `${line} · ${error instanceof Error ? error.message : t("Invalid card.", "Ungültige Karte.")}`);
    }
    const { markdown, properties } = decoded;
    if (placements.has(properties.placement)) throw new Error(t('Duplicate card placement: ', 'Doppeltes Kartenvorkommen: ') + `${properties.placement}`);
    placements.add(properties.placement);
    if (!properties.definition && node.checkbox !== 'none') throw new Error(t("Review status belongs to the card definition.", "Der Prüfstatus gehört zur Definition der Karte."));
    if(decoded.transient) ids.set(cards.length,properties.entity);
    const card = { node, ...decoded };
    cards.push(card);
    if (properties.definition) {
      if (definitions.has(properties.entity)) throw new Error(t('Duplicate card definition: ', 'Doppelte Kartendefinition: ') + `${properties.entity}`);
      definitions.set(properties.entity, card);
      for (const comment of properties.definition.comments ?? []) {
        if (!comment.id) continue;
        if (relationIds.has(comment.id)) throw new Error(t("Duplicate ID · ", "Doppelte Kennung · ") + comment.id);
        relationIds.add(comment.id);
      }
      for (const link of [...properties.definition.links ?? [], ...properties.definition.relations ?? []]) {
        if (relationIds.has(link.id)) throw new Error(t('Duplicate relation ID: ', 'Doppelte Beziehungskennung: ') + `${link.id}`);
        relationIds.add(link.id);
      }
    }
  }
  for(const card of cards) {
    const {entity,placement}=card.properties;
    if(placement!==entity && definitions.has(placement)) throw new Error(t('Ambiguous placement · ','Mehrdeutiges Vorkommen · ')+placement);
  }
  if ([...relationIds].some(id => definitions.has(id)||placements.has(id))) throw new Error(t("A relation ID matches a card ID.", "Eine Beziehungskennung entspricht einer Kartenkennung."));
  rememberTemporary(source,ids);
  return { source, workingSource, implicitFormat, roots, cards, definitions };
}

/** Validate the outline before committing or storing a history snapshot. */
export function finishWorkshop(workingSource: string, document: WorkshopDocument): string {
  // The format line was inserted only for EOME's parser; do not write it to notes that opt in via eome-view alone.
  const source = document.implicitFormat
    ? workingSource.replace(/^(---\r?\n)eome-outline-format: 2\r?\n/, '$1')
    : workingSource;
  return synchronize(readWorkshop(source));
}

/** Standardise only the editable node lines. Keep headings, frontmatter,
 * fences, blank lines, line endings and the EOME hierarchy byte-for-byte. */
export function standardOutline(doc: WorkshopDocument,lang?:Notation): string {
  const newline = doc.workingSource.includes('\r\n') ? '\r\n' : '\n';
  const lines = doc.workingSource.split(newline);
  const output: string[] = [];
  let cursor = 0;
  let changed = false;
  for (const { node, properties, markdown,transient,headerLines } of doc.cards) {
    if(!headerLines && transient) continue;
    const text=encodeArgumentCard(markdown,properties,lang,transient);
    if (text === node.text) continue;
    changed = true;
    while (cursor < node.line) output.push(lines[cursor++]);
    for (const line of encodeNodeContent(text, node.checkbox, node.indent)) output.push(line);
    cursor = node.ownEnd!;
  }
  if (!changed) return doc.source;
  while (cursor < lines.length) output.push(lines[cursor++]);
  return finishWorkshop(output.join(newline), doc);
}
