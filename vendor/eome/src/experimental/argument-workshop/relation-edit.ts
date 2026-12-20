import { documentIdGenerator } from './card-ids';
import { t, localizedLabels } from '../../i18n';
import { acceptsBranch } from './grouping';
import { acceptsRelation } from './attachment-rules';
import { readWorkshop } from './codec';
import type { Definition, Link } from './model';
import { reviseDefinition } from './operations';

export type Stance = 'support' | 'attack' | 'reply' | 'undercut';
export const stanceLabels: Record<Stance, string> = localizedLabels(() => ({
  support: t("Reason", "Grund"), attack: t("Objection", "Einwand"), reply: t("Reply", "Erwiderung"), undercut: t("Undercutting objection", "Schlusskritik"),
}));

export function stanceOf(d: Definition, link?: Link): Stance | undefined {
  if (d.kind === 'inference') return d.stance;
  if(link?.kind==='attack') return 'attack';
  if (link?.kind === 'support' || link?.kind === 'undercut') return link.kind;
}

export function changeStance(source: string, entity: string, choice: Stance, linkId?: string, parent?: string): string {
  const doc = readWorkshop(source);
  const d = doc.definitions.get(entity)?.properties.definition;
  if (!d) throw new Error(t("The card is missing.", "Die Karte fehlt."));
  if (d.kind === 'inference' && choice !== 'undercut') {
    return reviseDefinition(source, entity, { stance: choice });
  }
  const links = [...d.links ?? []];
  const index = links.findIndex(link => link.id === linkId);
  const target = links[index]?.target ?? parent;
  const to = target && doc.definitions.get(target)?.properties.definition;
  const kind = choice === 'reply' ? 'attack' : choice;
  if (!target || !to || !acceptsBranch(doc, doc.definitions.get(target)!, d.kind) || entity === target || !acceptsRelation(d.kind, kind, to.kind) || (linkId && index < 0)) {
    throw new Error(t("This relation does not fit the target.", "Diese Beziehung passt nicht zum Ziel."));
  }
  if (links.some((link, i) => i !== index && link.kind === kind && link.target === target)) {
    throw new Error(t("This reference already exists.", "Dieser Bezug besteht bereits."));
  }
  if (index >= 0) links[index] = { ...links[index], kind };
  else links.push({ id: documentIdGenerator(doc)('',''), kind, target });
  return reviseDefinition(source,entity,{links});
}
