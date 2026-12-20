import {afterEach,describe,expect,it,vi} from 'vitest';
import {ChangeSet,Text} from '@codemirror/state';
import {companionFixture} from './helpers/companion-service';
import {CompanionService} from '../src/companion/service';
import {emptyCompanion,parseCompanion,serializeCompanion} from '../src/companion/codec';
import {dragOperations,type CompanionDrag} from '../src/companion/drag';
import {thoughts} from '../src/companion/thoughts';
import {assignmentTargets,freeThoughts,withWorkbench,type HeadingAssignment} from '../src/companion/workbench';
import {reconcile} from '../src/companion/reconcile';

vi.mock('obsidian',async original=>({...await original<Record<string,unknown>>(),Component:(await import('./helpers/reader-host')).TestComponent}));
const services:CompanionService[]=[];
afterEach(()=>{for(const service of services.splice(0))service.unload();vi.restoreAllMocks();vi.unstubAllGlobals();});
async function fixture(mode:'document'|'sections'='document'){
 const f=companionFixture();services.push(f.service);const original=f.data.get('Paper.md')!,path=await f.service.create('Paper.md',{mode,location:'beside',folder:''},undefined,'free'),doc=await f.service.viewDocument(path),pool=freeThoughts(doc)!.id;
 await f.service.executeMany(path,[{kind:'add',id:'root',section:pool,placement:'last',text:'A thought\n\nWith multiple paragraphs.'},{kind:'add',id:'child',section:pool,target:'root',placement:'last',text:'A child'},{kind:'add',id:'grandchild',section:pool,target:'child',placement:'last',text:'A grandchild'},{kind:'add',id:'other',section:pool,placement:'last',text:'Other root'}]);
 const assignment=async(title:string):Promise<HeadingAssignment>=>{const current=await f.service.viewDocument(path);return {source:current.source,heading:current.outline!.find(heading=>heading.title===title)!};};
 const drag:CompanionDrag={path,id:'root',section:pool};
 const assign=async(title:string,data=drag)=>{const target=await assignment(title);await f.service.executeOutlineMany(path,dragOperations(data,target.heading.key,undefined,'last'),target);return f.service.viewDocument(path);};
 return {...f,path,pool,original,assignment,drag,assign};
}
describe('free thoughts with later heading assignment',()=>{
 it.each(['document','sections'] as const)('starts with one free area in %s layout and leaves source headings as navigation only',async mode=>{
  const f=await fixture(mode),doc=await f.service.viewDocument(f.path);expect(doc.organization).toBe('free');expect(doc.sections).toHaveLength(1);expect(doc.sections[0]!.state).toBe('general');expect(doc.outline?.map(heading=>heading.title)).toEqual(['A','B']);expect(doc.outline?.every(heading=>!heading.section)).toBe(true);
  expect(parseCompanion(f.data.get(f.path)!).organization).toBe('free');expect(f.data.size).toBe(mode==='sections'?4:3);expect(f.data.get('Paper.md')).toBe(f.original);expect(f.service.sectionSizes(f.path,'section')?.size).toBe(2);
 });
 it.each(['document','sections'] as const)('moves a whole branch into a lazily created heading section and supports undo/redo (%s)',async mode=>{
  const f=await fixture(mode),before=await f.service.viewDocument(f.path),moved=await f.assign('B'),target=moved.sections.find(section=>section.state==='linked')!,nodes=thoughts(target);
  expect(moved.sections).toHaveLength(2);expect(target.title).toBe('B');expect(nodes.map(node=>node.id)).toEqual(['root','child','grandchild']);expect(nodes[1]!.parent).toBe('root');expect(nodes[2]!.parent).toBe('child');expect(nodes[0]!.text).toBe('A thought\n\nWith multiple paragraphs.');expect(thoughts(freeThoughts(moved)!).map(node=>node.id)).toEqual(['other']);
  if(mode==='sections'){expect(Object.keys(moved.files!)).toHaveLength(2);expect(moved.files![f.pool]).toBe(before.files![f.pool]);expect(f.data.get(moved.files![target.id]!)).toContain('A grandchild');}
  await f.service.history(f.path);let current=await f.service.viewDocument(f.path);expect(thoughts(freeThoughts(current)!).map(node=>node.id)).toEqual(['root','child','grandchild','other']);expect(thoughts(current.sections.find(section=>section.id===target.id)!)).toHaveLength(0);
  await f.service.history(f.path,true);current=await f.service.viewDocument(f.path);expect(thoughts(current.sections.find(section=>section.id===target.id)!).map(node=>node.id)).toEqual(['root','child','grandchild']);expect(f.data.get('Paper.md')).toBe(f.original);expect(f.data.get(f.path)).not.toContain('em-note:');
 });
 it.each(['document','sections'] as const)('starts a heading note without a free thought and reuses the same section (%s)',async mode=>{
  const f=await fixture(mode),assignment=await f.assignment('B'),before=await f.service.viewDocument(f.path);
  const id=await f.service.ensureHeadingSection(f.path,assignment);
  expect(await f.service.ensureHeadingSection(f.path,assignment)).toBe(id);
  await f.service.execute(f.path,{kind:'add',id:'direct',placement:'last',section:id,text:'Direct entry'});
  const doc=await f.service.viewDocument(f.path);
  expect(doc.sections).toHaveLength(2);
  expect(doc.outline!.find(h=>h.title==='B')?.section).toBe(id);
  expect(doc.sections.find(s=>s.id===id)?.raw).toContain('Direct entry');
  expect(freeThoughts(doc)?.raw).toEqual(freeThoughts(before)?.raw);
  expect(f.data.get('Paper.md')).toEqual(f.original);
  if(mode==='sections')expect(Object.keys(doc.files!)).toHaveLength(2);
 });
 it('rejects stale targets when starting a heading note',async()=>{
  const f=await fixture('sections'),target=await f.assignment('A');
  f.data.set('Paper.md','# Replaced');
  const before=new Map(f.data);
  await expect(f.service.ensureHeadingSection(f.path,target)).rejects.toThrow();
  expect(f.data).toEqual(before);
 });
 it('reassigns to another heading and returns branches to the free area without copying',async()=>{
  const f=await fixture(),first=await f.assign('A'),section=first.sections.find(section=>section.state==='linked')!,next=await f.assign('B',{path:f.path,id:'root',section:section.id}),target=next.sections.find(section=>section.title==='B')!;
  expect(thoughts(next.sections.find(item=>item.id===section.id)!)).toHaveLength(0);expect(thoughts(target).map(node=>node.id)).toEqual(['root','child','grandchild']);
  await f.service.executeOutlineMany(f.path,dragOperations({path:f.path,id:'root',section:target.id},f.pool,undefined,'last'));const current=await f.service.viewDocument(f.path);expect(thoughts(freeThoughts(current)!).map(node=>node.id)).toEqual(['other','root','child','grandchild']);expect(current.sections.flatMap(thoughts).filter(node=>node.id==='root')).toHaveLength(1);
 });
 it('assigns several complete roots in one undoable operation',async()=>{
  const f=await fixture(),target=await f.assignment('A'),data={...f.drag,nodes:[{id:'root',section:f.pool},{id:'other',section:f.pool}]};await f.service.executeOutlineMany(f.path,dragOperations(data,target.heading.key,undefined,'last'),target);const moved=await f.service.viewDocument(f.path);expect(thoughts(freeThoughts(moved)!)).toHaveLength(0);expect(thoughts(moved.sections.find(section=>section.state==='linked')!).map(node=>node.id)).toEqual(['root','child','grandchild','other']);
  await f.service.history(f.path);expect(thoughts(freeThoughts(await f.service.viewDocument(f.path))!).map(node=>node.id)).toEqual(['root','child','grandchild','other']);
 });
 it('keeps free thoughts unchanged through arbitrary source rewrites without generating chapters',async()=>{
  const f=await fixture('sections'),before=await f.service.viewDocument(f.path),writes=f.writes.length;
  f.data.set('Paper.md','# Entirely new\n\nRewritten body\n\n## Another chapter\n');await f.service.sync(f.path);const current=await f.service.viewDocument(f.path);expect(current.sections).toHaveLength(1);expect(current.sections[0]!.id).toBe(f.pool);expect(current.sections[0]!.raw).toBe(before.sections[0]!.raw);expect(current.outline?.map(heading=>heading.title)).toEqual(['Entirely new','Another chapter']);expect(f.writes).toHaveLength(writes);
 });
 it('preserves assigned notes when their source heading disappears and allows returning them to the pool',async()=>{
  const f=await fixture('sections'),moved=await f.assign('A'),section=moved.sections.find(section=>section.state==='linked')!,member=moved.files![section.id]!;f.data.set('Paper.md','# B\n\nBody B\n');await f.service.sync(f.path);const doc=await f.service.viewDocument(f.path);expect(doc.sections.find(item=>item.id===section.id)?.state).toBe('review');expect(f.data.get(member)).toContain('A grandchild');
  expect(assignmentTargets(doc,section.id)[0]?.section).toBe(f.pool);await f.service.executeOutlineMany(f.path,dragOperations({path:f.path,id:'root',section:section.id},f.pool,undefined,'last'));expect(thoughts(freeThoughts(await f.service.viewDocument(f.path))!).some(node=>node.id==='grandchild')).toBe(true);
 });
 it('refuses obsolete target headings before creating a section or modifying any note',async()=>{
  const f=await fixture('sections'),target=await f.assignment('A'),before=new Map(f.data);f.data.set('Paper.md','# Replacement\n\nChanged\n');await expect(f.service.executeOutlineMany(f.path,dragOperations(f.drag,target.heading.key,undefined,'last'),target)).rejects.toThrow();expect(f.data.get(f.path)).toBe(before.get(f.path));expect(f.data.size).toBe(before.size);expect(thoughts(freeThoughts(await f.service.readForView(f.path))!).some(node=>node.id==='root')).toBe(true);
 });
 it('maps a target through ordinary live text insertions without requiring stable IDs in the source',async()=>{
  const f=await fixture(),target=await f.assignment('B'),before=Text.of(f.original.split('\n')),changes=ChangeSet.of({from:4,insert:'Extra paragraph\n'},before.length),after=changes.apply(before);f.service.live('Paper.md',before,after,changes,false);f.data.set('Paper.md',after.toString());await f.service.executeOutlineMany(f.path,dragOperations(f.drag,target.heading.key,undefined,'last'),target);const doc=await f.service.viewDocument(f.path);expect(doc.sections.find(section=>section.state==='linked')?.title).toBe('B');expect(doc.outline?.find(heading=>heading.title==='B')?.from).toBe(after.toString().indexOf('# B'));
 });
 it('retains all thought content if saving the assignment fails',async()=>{
  const f=await fixture(),target=await f.assignment('B'),original=f.data.get(f.path);vi.spyOn(f.app.vault,'process').mockRejectedValueOnce(new Error('Cannot save'));await expect(f.service.executeOutlineMany(f.path,dragOperations(f.drag,target.heading.key,undefined,'last'),target)).rejects.toThrow('Cannot save');expect(f.data.get(f.path)).toBe(original);expect(f.data.get('Paper.md')).toBe(f.original);
 });
 it('adds the free area to an existing companion idempotently and retains its current assignments',async()=>{
  const f=companionFixture();services.push(f.service);const path=await f.service.create('Paper.md'),before=await f.service.viewDocument(path);await f.service.execute(path,{kind:'add',section:before.sections[0]!.id,placement:'last',text:'Already assigned'});const first=await f.service.enableWorkbench(path),second=await f.service.enableWorkbench(path),doc=await f.service.viewDocument(path);expect(first).toBe(second);expect(doc.sections.filter(section=>section.state==='general')).toHaveLength(1);expect(doc.sections.find(section=>section.id===before.sections[0]!.id)?.raw).toContain('Already assigned');expect(doc.sections.filter(section=>section.state==='linked').map(section=>section.id)).toEqual(before.sections.map(section=>section.id));
 });
 it('keeps the working style and free area after a restart',async()=>{
  const f=await fixture('sections'),restored=new CompanionService(f.app,f.service.snapshot(),()=>f.settings,f.persist);services.push(restored);await restored.sync(f.path);const doc=await restored.viewDocument(f.path);expect(doc.organization).toBe('free');expect(freeThoughts(doc)?.id).toBe(f.pool);expect(thoughts(freeThoughts(doc)!).map(node=>node.text)).toContain('A grandchild');
 });
 it('offers only eligible headings, with context for duplicate names',()=>{
  const doc=reconcile(withWorkbench(emptyCompanion('Main.md')),'# A\n## Same\n# B\n## Same\n').document,targets=assignmentTargets(doc,freeThoughts(doc)!.id);expect(targets.map(target=>target.title)).toEqual(['A · Zeile 1','A › Same · Zeile 2','B · Zeile 3','B › Same · Zeile 4']);expect(parseCompanion(serializeCompanion(doc)).organization).toBe('free');
 });
});
