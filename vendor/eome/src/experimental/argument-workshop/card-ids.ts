import type { WorkshopDocument } from './model';
import type { WorkshopSnapshot } from './controller';

export function entityIdGenerator(snapshot: WorkshopSnapshot): (text: string, fallback: string) => string {
  return documentIdGenerator(snapshot.document);
}

export function documentIdGenerator(document: WorkshopDocument) {
  const used = new Set<string>();
  for (const card of document.cards) {
    used.add(card.properties.placement);
    used.add(card.properties.entity);
    const definition = card.properties.definition;
    for(const r of definition?.references??[]) {used.add(r.owner);if(r.edge) used.add(r.edge);}
    if(definition?.junction) {
      const j=definition.junction;
      for(const participant of j.participants) used.add(participant);
      if(j.target) used.add(j.target);
    }
    for (const relation of definition?.logical ?? []) for (const id of relation.others) used.add(id);
    for (const id of definition?.subdebate ?? []) used.add(id);
    for (const id of definition?.members ?? []) used.add(id);
    for (const entry of definition?.comments ?? []) if (entry.id) used.add(entry.id);
    for (const link of definition?.links ?? []) { used.add(link.id); used.add(link.target); }
    for (const r of definition?.relations ?? []) {
      used.add(r.id); used.add(r.target);
      for (const id of r.participants) used.add(id);
      if (r.process) used.add(r.process);
    }
    for (const id of definition?.premises ?? []) used.add(id);
    for (const id of definition?.inferences ?? []) used.add(id);
    if (definition?.conclusion) used.add(definition.conclusion);
  }
  return uniqueCardId(used);
}

export function uniqueCardId(used = new Set<string>()): (text: string, fallback: string) => string {
  return () => {
    let id: string;
    do {
      const bytes = crypto.getRandomValues(new Uint8Array(12));
      id = 'e-' + Array.from(bytes, b => b.toString(16).padStart(2,'0')).join('');
    } while (used.has(id));
    used.add(id);
    return id;
  };
}
