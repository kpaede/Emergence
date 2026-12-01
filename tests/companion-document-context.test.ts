import {describe,expect,it} from 'vitest';
import {companionPathForDocument} from '../src/companion/document-context';

const pairs=[{path:'A notes.md',source:'A.md',revision:0},{path:'A other.md',source:'A.md',revision:0},{path:'B notes.md',source:'B.md',revision:0}];
const choose=(overrides:Partial<Parameters<typeof companionPathForDocument>[0]>={})=>companionPathForDocument({file:'B.md',source:'B.md',previousSource:'A.md',current:'A notes.md',pairs,...overrides});
describe('companion selection follows its source document',()=>{
 it('switches to the companion of the newly active document',()=>{expect(choose()).toBe('B notes.md');});
 it('shows a plain outline for a document without companion notes',()=>{expect(choose({file:'C.md',source:'C.md'})).toBe('C.md');});
 it('returns to the remembered choice when switching back to a source with several companions',()=>{expect(choose({file:'A.md',source:'A.md',previousSource:'B.md',current:'B notes.md',remembered:'A other.md'})).toBe('A other.md');});
 it('opens an existing companion instead of retaining a stale outline-only selection',()=>{expect(choose({file:'A.md',source:'A.md',previousSource:'A.md',current:'A.md'})).toBe('A notes.md');expect(choose({file:'A.md',source:'A.md',remembered:'A.md'})).toBe('A notes.md');});
 it('selects the directly opened companion, respecting its source',()=>{expect(choose({file:'A other.md',source:'A.md',remembered:'A notes.md'})).toBe('A other.md');});
 it('ignores stale or unrelated remembered companions',()=>{expect(choose({remembered:'Deleted.md'})).toBe('B notes.md');expect(choose({remembered:'A notes.md'})).toBe('B notes.md');});
 it('keeps the previous context when no main document is available',()=>{expect(choose({file:'',source:undefined})).toBeUndefined();});
});
