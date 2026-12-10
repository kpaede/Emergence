import {readFileSync} from 'node:fs';
import {JSDOM,VirtualConsole} from 'jsdom';
import {describe,expect,it} from 'vitest';

describe('workspace visibility with the complete production stylesheet',()=>{
 it('shows only the selected tab after visiting Agency, including all following tabs',()=>{
  const ids=['companion','graph','analysis','mermaid','argdown','tetrad','search'];
  const markup=ids.map(id=>`<div id="${id}" class="em-panel em-panel-${id}${id==='analysis'?' em-agency':''}"></div>`).join('');
  const dom=new JSDOM('<style></style><div class="em-workspace">'+markup+'</div>',{virtualConsole:new VirtualConsole()}),doc=dom.window.document;
  doc.querySelector('style')!.textContent=readFileSync(new URL('../styles.css',import.meta.url),'utf8');
  const panels=[...doc.querySelectorAll<HTMLElement>('.em-panel')];
  for(const target of ['analysis','mermaid','analysis','argdown','analysis','tetrad','analysis','search','graph','companion','analysis']){
   for(const panel of panels)panel.hidden=panel.id!==target;
   expect(panels.filter(panel=>dom.window.getComputedStyle(panel).display!=='none').map(panel=>panel.id),target).toEqual([target]);
  }
  dom.window.close();
 });
});
