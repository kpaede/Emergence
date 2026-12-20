import { t } from '../../i18n';
import { sameLine } from './line-style';
import type { WorkshopSnapshot } from './controller';
import { acceptsContent, type LandscapeCard, type Destination } from './landscape';
import { gloss, toolLabel, type ToolChoice } from './vocabulary';

export type ToolDrag = { type: 'tool'; tool: ToolChoice; from?: string; fromPlacement?: string };
export type ToolDrop = ToolDrag & LandscapeCard;
export interface ToolPreview { label: string; plan?: ToolDrop }

export function planTool(snapshot: WorkshopSnapshot, subject: ToolDrag, dest: Destination): ToolPreview {
  const { tool, from } = subject;
  const p = tool.predicate;
  const plan: ToolDrop = { ...subject, destination: dest };
  if (dest.kind === 'free') {
    if (!from) return { label: toolLabel(tool) + t(" as a root card", " als Hauptkarte anlegen"), plan };
    // A wire released on the canvas is the same insertion as dropping the
    // sample onto the starting card. Keep the actual occurrence as parent.
    if (!acceptsContent(snapshot.document.definitions.get(from))) return { label: t("Choose a card", "Karte wählen") };
    const position = subject.fromPlacement ? {
      placement: subject.fromPlacement, intent: {kind:'child', childInsertPosition:'last'} as const,
    } : undefined;
    return { label: toolLabel(tool) + t(" as a child", " als Unterkarte anlegen"),
      plan: { type:'tool', tool, destination:{kind:'card',id:from}, position } };
  }
  const target = snapshot.document.definitions.get(dest.id);
  if (from === dest.id) return { label: t("Choose another target", "Anderes Ziel wählen") };
  if (dest.kind === 'member') {
    return target?.properties.definition?.structure ? { label: t("Add as member", "Als Mitglied aufnehmen"), plan } : { label: t("Choose group", "Gruppe wählen") };
  }
  if (from && !acceptsContent(snapshot.document.definitions.get(from))) return { label: t("Drop as a group member only", "Nur als Gruppenmitglied ablegen") };
  if (dest.kind === 'join') {
    const relation = snapshot.relations.find(r => r.id === dest.id);
    if (!relation || (from && (relation.participants.includes(from) || from === relation.source || from === relation.target))) return { label: t("Already participating", "Bereits beteiligt") };
    if (p && (p.family !== relation.family || (p.subtype && p.subtype !== relation.subtype) || p.direction !== relation.direction || !sameLine(p,relation))) return { label: t("Different relation · Choose “No line” to use the existing connection", "Abweichende Beziehung · „Ohne Linie“ übernimmt die bestehende Verbindung") };
    return { label: t("Jointly · ", "Gemeinsam · ") + gloss(relation), plan };
  }
  if (!p && !from && dest.kind === 'card') return {
    label:target?.properties.definition?.structure ? t("Add as member", "Als Mitglied aufnehmen") : t("Insert as child", "Als Unterkarte einfügen"),plan,
  };
  if (!p) return { label: t("Select a relation.", "Wähle eine Beziehung.") };
  if (dest.kind === 'card' && !acceptsContent(target)) return { label: t("Use the member connector to add to the group", "Zur Gruppe über den Mitgliederanschluss hinzufügen") };
  if (dest.kind==='card' && from) {
    return {label:t('Relation','Beziehung')+' · '+gloss(p),plan};
  }
  if (dest.kind === 'relation' && p.family === 'critique') return { label: t("Criticize relation · ", "Beziehung kritisieren · ") + gloss(p), plan };
  return { label: (from ? t("Connect", "Verbinden") : toolLabel(tool)) + ' · ' + gloss(p) + (dest.kind === 'relation' ? t(" · Reference to relation", " · Bezug auf Beziehung") : ''), plan };
}
