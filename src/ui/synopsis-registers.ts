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

export function pagedNotes<T>(host:HTMLElement,items:readonly T[],append:(item:T)=>void,changed:()=>void):void{
 let position=0;
 const page=()=>{
  const end=Math.min(items.length,position+100);
  while(position<end)append(items[position++]!);
  if(position<items.length){
   const more=host.createEl('button',{text:t('common.more_notes')});
   more.onclick=()=>{more.remove();page();changed();};
  }
 };
 page();
}

export function synopsisBacklinks(host: HTMLElement, diagram: HTMLElement, model: SynopsisGraph, focus: string,
 settings: Settings['synopsis'], actions: SynopsisLinkActions,changed:()=>void=()=>{}): ((id: string) => void) | undefined {
 let ancestorShown: ((id: string) => void) | undefined;
 if (actions.backlinks) {
  const visible = settings?.hideDuplicateBacklinks
   ? new Set(Array.from(diagram.querySelectorAll<HTMLElement>('[data-em-note]'), el => el.dataset.emNote)) : undefined;
  const {list, updateCount} = registerList(host, 'backlinks', settings?.labels?.backlinks?.trim()||t('common.backlinks'));
  const rows = new Map<string, HTMLElement>();
  const remaining=new Set(actions.backlinks(focus).filter(id=>id!==focus&&model.notes.has(id)&&!visible?.has(id)));
  pagedNotes(list.parentElement!,[...remaining],id=>{
   if(!remaining.has(id))return;
   const row=list.createEl('li');
   synopsisNote(row,model.notes.get(id)!,actions);
   if(visible)rows.set(id,row);
  },changed);
  updateCount(remaining.size);
  if(visible)ancestorShown=id=>{
   if(!remaining.delete(id))return;
   rows.get(id)?.remove();rows.delete(id);updateCount(remaining.size);
  };
 }
 return ancestorShown;
}
