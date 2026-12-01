import {afterEach,describe,expect,it,vi} from 'vitest';
import {companionFixture} from './helpers/companion-service';
import type {CompanionService} from '../src/companion/service';

vi.mock('obsidian',async original=>({...await original<Record<string,unknown>>(),Component:(await import('./helpers/reader-host')).TestComponent}));
const services:CompanionService[]=[];
afterEach(()=>{for(const service of services.splice(0))service.unload();vi.restoreAllMocks();vi.unstubAllGlobals();});

async function fixture(mode:'document'|'sections'){
 const f=companionFixture();services.push(f.service);const path=await f.service.create('Paper.md',{mode,location:'beside',folder:''},{ignore:[],markers:['binhier']},'free');
 return {...f,path};
}
describe('navigation changes in free companions',()=>{
 it.each(['document','sections'] as const)('publishes inserted and removed position markers without writing notes (%s)',async mode=>{
  const f=await fixture(mode),source=f.data.get('Paper.md')!,stored=new Map(f.data),writes=f.writes.length,revision=f.service.pair(f.path)!.revision,changed=vi.fn();f.service.subscribe(changed);
  f.data.set('Paper.md',source.replace('# B','###### binhier\n\n# B'));await f.service.sync(f.path);
  const inserted=await f.service.viewDocument(f.path),marker=inserted.outline!.find(heading=>heading.kind==='marker')!;
  expect(marker.title).toBe('binhier');expect(f.service.markerPositions(f.path)?.has(marker.key)).toBe(true);expect(f.service.pair(f.path)!.revision).toBeGreaterThan(revision);expect(changed).toHaveBeenCalledOnce();expect(f.writes).toHaveLength(writes);
  const current=f.service.pair(f.path)!.revision;changed.mockClear();await f.service.sync(f.path);expect(f.service.pair(f.path)!.revision).toBe(current);expect(changed).not.toHaveBeenCalled();
  f.data.set('Paper.md',source);await f.service.sync(f.path);expect((await f.service.viewDocument(f.path)).outline!.some(heading=>heading.kind==='marker')).toBe(false);expect(f.service.pair(f.path)!.revision).toBeGreaterThan(current);expect(changed).toHaveBeenCalledOnce();expect(f.writes).toHaveLength(writes);
  for(const [path,text]of stored)if(path!=='Paper.md')expect(f.data.get(path)).toBe(text);
 });
 it.each(['insert','rename','level','remove'] as const)('publishes %s heading changes without creating companion sections',async kind=>{
  const f=await fixture('document'),source=f.data.get('Paper.md')!,before=f.service.pair(f.path)!.revision,writes=f.writes.length;
  const next=kind==='insert'?source+'\n# New\n':kind==='rename'?source.replace('# B','# Renamed'):kind==='level'?source.replace('# B','## B'):source.slice(0,source.indexOf('# B'));
  f.data.set('Paper.md',next);await f.service.sync(f.path);const doc=await f.service.viewDocument(f.path);
  expect(f.service.pair(f.path)!.revision).toBeGreaterThan(before);expect(doc.sections).toHaveLength(1);expect(doc.sections[0]!.state).toBe('general');expect(f.writes).toHaveLength(writes);
  expect(doc.outline!.map(heading=>[heading.title,heading.level])).toEqual(kind==='insert'?[['A',1],['B',1],['New',1]]:kind==='rename'?[['A',1],['Renamed',1]]:kind==='level'?[['A',1],['B',2]]:[['A',1]]);
 });
 it('updates ordinary text positions without reloading or writing companion notes',async()=>{
  const f=await fixture('document'),source=f.data.get('Paper.md')!,revision=f.service.pair(f.path)!.revision,writes=f.writes.length,changed=vi.fn(),sizes=vi.fn();f.service.subscribe(changed);f.service.subscribeSourceSizes(sizes);
  f.data.set('Paper.md',source.replace('Body A','Longer body A\n\nAn extra paragraph.'));await f.service.sync(f.path);
  expect(f.service.pair(f.path)!.revision).toBe(revision);expect(changed).not.toHaveBeenCalled();expect(sizes).toHaveBeenCalledWith('Paper.md');expect(f.writes).toHaveLength(writes);expect((await f.service.viewDocument(f.path)).outline![1]!.from).toBeGreaterThan(source.indexOf('# B'));
 });
});
