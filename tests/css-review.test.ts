import {readFileSync} from 'node:fs';
import {JSDOM,VirtualConsole} from 'jsdom';
import {describe,expect,it} from 'vitest';
import {scopeLineageBuffers} from '../src/companion/native-layout';
import {createWing} from '../src/tetrad/render/wing';
import {tetradDom} from './helpers/tetrad-dom';

describe('CSS review regressions',()=>{
 it('keeps hidden companion surfaces hidden after their flex and grid rules',()=>{
  const surfaces='<div class="em-companion"><div hidden class="em-companion-split"></div><div hidden class="em-hierarchy-reader"><button hidden class="em-reader-preview"></button></div></div>';
  const dom=new JSDOM('<style></style><div class="em-workspace"><div class="em-panel-companion">'+surfaces+'</div></div><div class="em-mm-fullscreen">'+surfaces+'</div>',{virtualConsole:new VirtualConsole()});
  const doc=dom.window.document;doc.querySelector('style')!.textContent=readFileSync(new URL('../styles.css',import.meta.url),'utf8');
  for(const element of doc.querySelectorAll<HTMLElement>('[hidden]'))expect(dom.window.getComputedStyle(element).display).toBe('none');
  expect(doc.styleSheets[0]!.cssRules.length).toBeGreaterThan(100);dom.window.close();
 });
 it('scopes only the native window-width spacers in the embedded Lineage stage',()=>{
  const dom=new JSDOM('<div id="stage"><div aria-label="horizontal buffer" style="min-width:calc(1/var(--zoom-level) * 100vw);min-height:10px"></div></div><div id="standalone" aria-label="horizontal buffer" style="min-width:100vw"></div><div id="added" aria-label="horizontal buffer" style="min-width:100vw;min-height:10px"></div>');
  const doc=dom.window.document,stage=doc.querySelector<HTMLElement>('#stage')!,buffer=stage.firstElementChild as HTMLElement;
  scopeLineageBuffers(stage);scopeLineageBuffers(stage);expect(buffer.style.minWidth).toBe('');expect(buffer.style.minHeight).toBe('10px');
  const added=doc.querySelector<HTMLElement>('#added')!;scopeLineageBuffers(added);expect(added.style.minWidth).toBe('');expect(added.style.minHeight).toBe('10px');
  expect(doc.querySelector<HTMLElement>('#standalone')!.style.minWidth).toBe('100vw');dom.window.close();
 });
 it('gives empty reading wings and populated wings distinct spacing states without inspecting descendants in CSS',()=>{
  const dom=tetradDom('<h2>Enhances</h2><p>Core</p><p>Gloss</p>'),doc=dom.window.document,empty=createWing(doc,'retrieves');
  const wing=createWing(doc,'enhances',{heading:doc.querySelector('h2')!,nodes:[...doc.querySelectorAll('p')]});
  expect(empty.element.classList.contains('has-tetrader-glosses')).toBe(false);expect(wing.element.classList.contains('has-tetrader-glosses')).toBe(true);wing.destroy();empty.destroy();dom.window.close();
 });
});
