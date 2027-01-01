import {describe,it,expect,vi,afterEach} from 'vitest';
import {CalloutOutline} from '../src/companion/callout-outline';
import {sourceHeadings} from '../src/companion/headings';
import {headingLabel} from '../src/companion/heading-label';
import {companionFixture} from './helpers/companion-service';
import type {NavigationHeading} from '../src/companion/model';

vi.mock('obsidian',async original=>({...await original<Record<string,unknown>>(),Component:(await import('./helpers/reader-host')).TestComponent}));
afterEach(()=>vi.unstubAllGlobals());

describe('callouts in the outline',()=>{
 const source='# Realismus\n> [!note]- Hinweis\n> ## Anmerkungen\n> ### **Zitat** ###\n\n### Danach';
 it('ignores a Setext underline at the top of a file',()=>{
  expect(sourceHeadings('===\n# Main').map(h=>h.title)).toEqual(['Main']);
 });
 it.each(['> ## Anmerkungen','Anmerkungen'])('projects %s once and preserves real anchors and parents',title=>{
  const headings:NavigationHeading[]=['Realismus',title,'> ### **Zitat** ###','Danach'].map((name,i)=>{
   const line=[0,2,3,5][i]!;
   return {title:name,from:source.indexOf(source.split('\n')[line]!),line,kind:'section',key:'key'+i,level:[1,2,3,3][i]!,body:'',parent:[-1,0,1,1][i]!};
  });
  const original=structuredClone(headings),outline=new CalloutOutline();
  expect(outline.project(headings,source,false).map(h=>[h.title,h.parent])).toEqual([['Realismus',-1],['Danach',0]]);
  expect(outline.project(headings,source,true).map(h=>[headingLabel(h.title),h.key,h.parent])).toEqual([
   ['Realismus','key0',-1],['Anmerkungen','key1',0],['Zitat','key2',1],['Danach','key3',0],
  ]);
  expect(headings).toEqual(original);
 });
 it('covers nested, folded and Setext headings, skipping code, YAML and unrelated quotes',()=>{
  const source=['---','> [!example]','> # YAML','---','> [!tip]+','> > [!info]','> > ## Nested','>','> Title','> ---','> ~~~','> ## Code','> ~~~','','> # Quote','','~~~','> [!tip]','> ## Fake','~~~'].join('\r\n');
  expect(new CalloutOutline().project([],source,true).map(h=>[h.title,h.line,h.from])).toEqual([
   ['Nested',6,source.indexOf('> > ##')],['Title',8,source.indexOf('> Title')],
  ]);
 });
 it('works without an editor or metadata, follows the cursor and never writes new sections',async()=>{
  const f=companionFixture();
  try{
   f.data.set('Paper.md',source);
   const doc=await f.service.readStandaloneOutline('Paper.md');
   expect(f.service.visibleOutline('Paper.md',doc).map(h=>h.title)).toEqual(['Realismus','Danach']);
   f.settings.companion={storage:f.service.storageDefaults(),showCalloutHeadings:true};
   const visible=f.service.visibleOutline('Paper.md',doc);
   expect(visible[1]).toMatchObject({title:'Anmerkungen',line:2});
   expect(f.service.sectionAt('Paper.md',2)).toBe(visible[1]!.key);
   expect(f.service.sourceLine('Paper.md',visible[1]!.key)).toBe(2);
   expect(f.service.sectionAt('Paper.md',4)).toBe(visible[0]!.key);
   expect(doc.sections).toHaveLength(2);expect(f.writes).toEqual([]);
  }finally{f.service.unload();}
 });
});
