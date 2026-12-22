import {t} from '../i18n';
import type {SynopsisGraph} from '../graph/synopsis';
import type {Settings} from '../types';
import {synopsisNote, type SynopsisLinkActions} from './synopsis-note';

export function registerList(host: HTMLElement, kind: string, label: string) {
 const section = host.createEl('section', {cls:'em-syn-section em-syn-' + kind, attr:{'aria-label':label}});
 const group = section.createDiv({cls:'em-syn-head'}).createDiv({cls:'em-syn-title'});
 const title = group.createEl('h3', {text:label});
 const count = title.createSpan({cls:'em-syn-count'});
 const list = section.createEl('ul', {cls:'em-syn-flow'});
 const updateCount = (value=list.childElementCount) => {count.textContent = ' ' + value;};
 return {list, group, updateCount};
}

export function synopsisBacklinks(host: HTMLElement, diagram: HTMLElement, model: SynopsisGraph, focus: string,
 settings: Settings['synopsis'], actions: SynopsisLinkActions): ((id: string) => void) | undefined {
 let ancestorShown: ((id: string) => void) | undefined;
 if (actions.backlinks) {
  const visible = settings?.hideDuplicateBacklinks
   ? new Set(Array.from(diagram.querySelectorAll<HTMLElement>('[data-em-note]'), el => el.dataset.emNote)) : undefined;
  const {list, updateCount} = registerList(host, 'backlinks', t('common.backlinks'));
  const rows = new Map<string, HTMLElement>();
  for (const id of new Set(actions.backlinks(focus))) {
   const note = model.notes.get(id);
   if (!note || visible?.has(id)) continue;
   const row = list.createEl('li');
   synopsisNote(row, note, actions);
   if (visible) rows.set(id, row);
  }
  updateCount();
  // Ancestor paths arrive in batches. Do not traverse them twice or block the first paint.
  if (visible) ancestorShown = id => {
   const row = rows.get(id);
   if (row) {row.remove(); rows.delete(id); updateCount();}
  };
 }
 return ancestorShown;
}
