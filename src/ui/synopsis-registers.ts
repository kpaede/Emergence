import {t} from '../i18n';
import type {SynopsisGraph} from '../graph/synopsis';
import {visibleTags} from '../graph/synopsis-tags';
import type {Settings} from '../types';
import {synopsisNote, type SynopsisLinkActions} from './synopsis-note';

function register(host: HTMLElement, kind: string, label: string) {
 const section = host.createEl('section', {cls:'em-syn-section em-syn-' + kind, attr:{'aria-label':label}});
 const title = section.createDiv({cls:'em-syn-head'}).createEl('h3', {text:label});
 const count = title.createSpan({cls:'em-syn-count'});
 const list = section.createEl('ul', {cls:'em-syn-flow'});
 const updateCount = () => {count.textContent = ' ' + list.childElementCount;};
 return {list, updateCount};
}

export function synopsisRegisters(host: HTMLElement, diagram: HTMLElement, model: SynopsisGraph, focus: string,
 settings: Settings['synopsis'], actions: SynopsisLinkActions): ((id: string) => void) | undefined {
 let ancestorShown: ((id: string) => void) | undefined;
 if (actions.backlinks) {
  const visible = settings?.hideDuplicateBacklinks
   ? new Set(Array.from(diagram.querySelectorAll<HTMLElement>('[data-em-note]'), el => el.dataset.emNote)) : undefined;
  const {list, updateCount} = register(host, 'backlinks', t('common.backlinks'));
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
 if (settings?.showTags && actions.tags) {
  const {list, updateCount} = register(host, 'tags', t('settings.tags'));
  for (const tag of visibleTags(actions.tags(focus), settings.tagRoots)) {
   const item = list.createEl('li');
   if (!actions.openTag) {item.textContent = tag; continue;}
   const button = item.createEl('button', {cls:'em-syn-tag', text:tag, attr:{type:'button'}});
   button.onclick = event => {event.stopPropagation(); actions.openTag?.(tag);};
  }
  updateCount();
 }
 return ancestorShown;
}
