import {afterEach,describe,expect,it,vi} from 'vitest';
import type {HeadingCache} from 'obsidian';
import {ChangeSet,Text} from '@codemirror/state';
import {companionFixture} from './helpers/companion-service';
import type {CompanionService} from '../src/companion/service';

vi.mock('obsidian',async original=>({...await original<Record<string,unknown>>(),Component:(await import('./helpers/reader-host')).TestComponent}));
const services:CompanionService[]=[];afterEach(()=>{for(const service of services.splice(0))service.unload();vi.restoreAllMocks();vi.unstubAllGlobals();});
function headings(source:string):HeadingCache[]{let offset=0;return source.split('\n').flatMap((line,index)=>{const at=offset;offset+=line.length+1;return line.startsWith('# ')?[{heading:line.slice(2),level:1,position:{start:{offset:at,line:index,col:0},end:{offset:at+line.length,line:index,col:line.length}}}]:[];});}
describe('native heading snapshots without note file IO',()=>{
 it.each(['standalone','document','sections'] as const)('publishes the same metadata snapshot immediately for %s',async mode=>{
  const f=companionFixture();services.push(f.service);const path=mode==='standalone'?'Paper.md':await f.service.create('Paper.md',{mode,location:'beside',folder:''},undefined,'free');
  if(mode==='standalone')await f.service.readStandaloneOutline(path);else await f.service.viewDocument(path);
  const reads=vi.spyOn(f.app.vault,'read'),writes=f.writes.length,analyses=f.service.metrics.sourceAnalyses,notified=vi.fn();f.service.subscribe(notified);
  const source='# Replaced\n\nBody\n\n# Added\n';f.data.set('Paper.md',source);f.metadataEvents.get('changed')!(f.file('Paper.md'),source,{headings:headings(source)});
  expect(notified).toHaveBeenCalled();expect(f.service.navigationSnapshot(path)?.map(h=>h.title)).toEqual(['Replaced','Added']);expect(reads).not.toHaveBeenCalled();expect(f.writes).toHaveLength(writes);expect(f.service.metrics.sourceAnalyses).toBe(analyses);
  if(mode==='standalone'){expect((await f.service.readStandaloneOutline(path,true)).outline?.map(h=>h.title)).toEqual(['Replaced','Added']);expect(reads).not.toHaveBeenCalled();}
 });
 it('removes the last heading when Obsidian provides an empty heading cache',async()=>{
  const f=companionFixture();services.push(f.service);await f.service.readStandaloneOutline('Paper.md');f.data.set('Paper.md','Plain text.');f.metadataEvents.get('changed')!(f.file('Paper.md'),'Plain text.',{});expect(f.service.navigationSnapshot('Paper.md')).toEqual([]);
 });
 it('keeps assigned sections identifiable while source offsets change',async()=>{
  const f=companionFixture();services.push(f.service);const path=await f.service.create('Paper.md'),doc=await f.service.viewDocument(path),source=f.data.get('Paper.md')!,before=Text.of(source.split('\n')),change=ChangeSet.of({from:0,insert:'Prefix\n\n'},before.length),after=change.apply(before);f.service.live('Paper.md',before,after,change,false);f.data.set('Paper.md',after.toString());
  f.metadataEvents.get('changed')!(f.file('Paper.md'),after.toString(),{headings:headings(after.toString())});expect(f.service.navigationSnapshot(path)?.map(h=>h.key)).toEqual(doc.sections.map(s=>s.id));expect(f.service.sourceLine(path,doc.sections[0]!.id)).toBe(2);
 });
});
