import {afterEach,describe,expect,it,vi} from 'vitest';
import {ChangeSet,Text} from '@codemirror/state';
import {MarkdownView} from 'obsidian';
import {CompanionService} from '../src/companion/service';
import {companionFixture} from './helpers/companion-service';

vi.mock('obsidian',async original=>({...await original<Record<string,unknown>>(),Component:(await import('./helpers/reader-host')).TestComponent}));
afterEach(()=>{vi.useRealTimers();vi.unstubAllGlobals();});

describe('outline without a companion document',()=>{
 it('navigates and counts an ordinary note without creating a pair or writing a vault file',async()=>{
  const f=companionFixture(),before=new Map(f.data);try{
   const doc=await f.service.readStandaloneOutline('Paper.md');
   expect(doc.outlineOnly).toBe(true);expect(doc.outline?.map(h=>h.title)).toEqual(['A','B']);
   expect(f.service.sectionAt('Paper.md',5)).toBe(doc.sections[1]!.id);
   expect(f.service.sourceLine('Paper.md',doc.sections[1]!.id)).toBe(4);
   expect(f.service.sourceCharacters('Paper.md')).toBeGreaterThan(0);
   expect(f.service.sectionSizes('Paper.md','subtree')?.size).toBe(2);
   expect(f.service.tracks('Paper.md')).toBe(true);expect(f.service.list()).toEqual([]);
   await f.service.flush();expect(f.writes).toEqual([]);expect(f.data).toEqual(before);
  }finally{f.service.unload();}
 });
 it('persists rules and targets independently per source, including after a restart',async()=>{
  const f=companionFixture();let restored:CompanionService|undefined;try{
   await f.service.readStandaloneOutline('Paper.md');await f.service.setOutlineRules('Paper.md',{ignore:['B'],markers:['A']});await f.service.setCharacterTarget('Paper.md',4000);
   restored=new CompanionService(f.app,f.service.snapshot(),()=>f.settings,f.persist);
   const revision=f.service.outlineRevision('Paper.md');await f.service.setCharacterTarget('Paper.md',4500);expect(f.service.outlineRevision('Paper.md')).toBeGreaterThan(revision!);expect((await f.service.readStandaloneOutline('Paper.md',true)).targetCharacters).toBe(4500);
   const doc=await restored.readStandaloneOutline('Paper.md');expect(doc.outline?.map(h=>h.kind)).toEqual(['section','excluded']);expect(doc.targetCharacters).toBe(4000);
   const other=await restored.readStandaloneOutline('Unrelated.md');expect(other.outlineRules).toEqual({ignore:[],markers:[]});expect(other.targetCharacters).toBeUndefined();
   expect(f.writes).toEqual([]);expect(restored.list()).toEqual([]);
  }finally{restored?.unload();f.service.unload();}
 });
 it('uses the unsaved editor text and follows offsets and sizes while typing',async()=>{
  const f=companionFixture();try{
   let source='# A\nText\n- [ ] Marker\nText\n# B\n';
   const view=Object.assign(Object.create(MarkdownView.prototype) as MarkdownView,{file:f.file('Paper.md'),editor:{getValue:()=>source},getMode:()=> 'source'});
   vi.spyOn(f.app.workspace,'getLeavesOfType').mockReturnValue([{view}] as never);
   await f.service.readStandaloneOutline('Paper.md');await f.service.setOutlineRules('Paper.md',{ignore:[],markers:['Marker']});
   const doc=await f.service.readStandaloneOutline('Paper.md'),marker=doc.outline!.find(h=>h.kind==='marker')!,before=Text.of(source.split('\n')),changes=ChangeSet.of({from:source.indexOf('Text'),insert:'Extra\n'},before.length),after=changes.apply(before),count=f.service.sourceCharacters('Paper.md')!;
   source=after.toString();f.service.live('Paper.md',before,after,changes,false);
   expect(f.service.sourceLine('Paper.md',marker.key)).toBe(marker.line+1);expect(f.service.markerPositions('Paper.md')?.has(marker.key)).toBe(true);expect(f.service.sourceCharacters('Paper.md')).toBeGreaterThan(count);
   source='# New heading\n';const changed=await f.service.readStandaloneOutline('Paper.md');expect(changed.outline?.map(h=>h.title)).toEqual(['New heading']);expect(f.writes).toEqual([]);
  }finally{f.service.unload();}
 });
 it('refreshes changed headings from file events and cancels pending work on unload',async()=>{
  vi.useFakeTimers();const f=companionFixture();try{
   await f.service.readStandaloneOutline('Paper.md');const notify=vi.fn();f.service.subscribe(notify);
   f.data.set('Paper.md','# Replaced\n\n## Added\n');f.vaultEvents.get('modify')!(f.file('Paper.md'));
   await vi.advanceTimersByTimeAsync(0);expect(notify).toHaveBeenCalled();expect((await f.service.readStandaloneOutline('Paper.md')).outline?.map(h=>h.title)).toEqual(['Replaced','Added']);
   notify.mockClear();f.vaultEvents.get('modify')!(f.file('Paper.md'));f.service.unload();await vi.advanceTimersByTimeAsync(500);expect(notify).not.toHaveBeenCalled();
  }finally{f.service.unload();}
 });
 it('retains preferences when the source is renamed and can later create a normal companion',async()=>{
  const f=companionFixture();try{
   await f.service.readStandaloneOutline('Paper.md');await f.service.setCharacterTarget('Paper.md',5000);
   await f.app.fileManager.renameFile(f.file('Paper.md')!,'Renamed.md');
   expect((await f.service.readStandaloneOutline('Renamed.md')).targetCharacters).toBe(5000);
   const path=await f.service.create('Renamed.md'),doc=await f.service.viewDocument(path);expect(doc.outlineOnly).toBeUndefined();expect(f.service.list()).toHaveLength(1);expect(f.data.get('Renamed.md')).not.toContain('emergence-');
  }finally{f.service.unload();}
 });
 it('rejects companion files as standalone sources and keeps thought operations off ordinary notes',async()=>{
  const f=companionFixture();try{
   const outline=await f.service.readStandaloneOutline('Paper.md');await expect(f.service.execute('Paper.md',{kind:'add',section:outline.sections[0]!.id,placement:'last',text:'No file write'})).rejects.toThrow();expect(f.writes).toEqual([]);
   const path=await f.service.create('Paper.md');await expect(f.service.readStandaloneOutline(path)).rejects.toThrow();
  }finally{f.service.unload();}
 });
});

describe('checkboxes without a companion',()=>{
 it('finds tasks without marker configuration, follows navigation offsets and never writes Markdown',async()=>{
  const f=companionFixture();try{
   const source='- [ ] Before\n# Main\nText\n- [ ] Open\n- [x] Completed\n## Child\n';f.data.set('Paper.md',source);
   const doc=await f.service.readStandaloneOutline('Paper.md'),markers=doc.outline!.filter(heading=>heading.kind==='marker');
   expect(markers.map(marker=>[marker.title,marker.checked])).toEqual([['Before',false],['Open',false],['Completed',true]]);
   expect(doc.sections.map(section=>section.title)).toEqual(['Main','Child']);expect(f.service.markerPositions('Paper.md')?.size).toBe(3);
   for(const marker of markers)expect(f.service.sourceLine('Paper.md',marker.key)).toBe(marker.line);
   expect(f.service.sectionAt('Paper.md',markers[1]!.line)).toBe(doc.sections[0]!.id);expect(f.service.list()).toEqual([]);await f.service.flush();expect(f.writes).toEqual([]);expect(f.data.get('Paper.md')).toBe(source);
  }finally{f.service.unload();}
 });
 it('refreshes checkbox completion and deletion after source file events',async()=>{
  vi.useFakeTimers();const f=companionFixture();try{
   f.data.set('Paper.md','# Main\n- [ ] Task\n');await f.service.readStandaloneOutline('Paper.md');
   f.data.set('Paper.md','# Main\n- [x] Task\n');f.vaultEvents.get('modify')!(f.file('Paper.md'));await vi.advanceTimersByTimeAsync(0);
   expect((await f.service.readStandaloneOutline('Paper.md')).outline?.find(heading=>heading.kind==='marker')?.checked).toBe(true);
   f.data.set('Paper.md','# Main\nText\n');f.vaultEvents.get('modify')!(f.file('Paper.md'));await vi.advanceTimersByTimeAsync(0);
   expect((await f.service.readStandaloneOutline('Paper.md')).outline?.some(heading=>heading.kind==='marker')).toBe(false);expect(f.writes).toEqual([]);
  }finally{f.service.unload();}
 });
});
