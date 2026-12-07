import {describe,expect,it} from 'vitest';
import {ChangeSet,Text} from '@codemirror/state';
import {emptyCompanion,serializeCompanion} from '../src/companion/codec';
import {reconcile} from '../src/companion/reconcile';
import {headingChange} from '../src/companion/live';
import {checkboxOutline,CheckboxMarkerCache} from '../src/companion/outline-checkboxes';

const tasks=(source:string)=>checkboxOutline([],source);
describe('checkbox position markers',()=>{
 it('recognizes open, completed, empty, nested, ordered and quoted Markdown tasks',()=>{
  const source='- [ ] Open\n  - [x] Child\n1. [X] Ordered\n> - [ ] Quote\n- [ ]\n- [x]\n';
  expect(tasks(source).map(task=>[task.title,task.checked,task.line])).toEqual([['Open',false,0],['Child',true,1],['Ordered',true,2],['Quote',false,3],['',false,4],['',true,5]]);
  for(const task of tasks(source))expect(task.from).toBe(Text.of(source.split('\n')).line(task.line+1).from);
 });
 it('excludes properties, code, comments, HTML, math and inline checkbox-like text',()=>{
  const source='---\ntasks:\n  - [ ] Property\n---\n\n```md\n- [ ] Code\n```\n\n    - [x] Indented code\n\n<!--\n- [ ] Comment\n-->\n\n<div>\n- [ ] HTML\n</div>\n\n$$\n- [ ] Math\n$$\n\nText - [ ] inline\n\n- [ ] Visible\n';
  expect(tasks(source).map(task=>task.title)).toEqual(['Visible']);
  expect(tasks('---\n- [ ] Still in properties\n')).toEqual([]);expect(tasks('---\n---\n- [ ] Visible\n').map(task=>task.title)).toEqual(['Visible']);
 });
 it('preserves heading hierarchy and section identities without storing task metadata',()=>{
  const source='- [ ] Before\n# A\n- [ ] One\n## B\n- [x] Two\n### C\n',doc=reconcile(emptyCompanion('Main.md'),source).document,outline=doc.outline!;
  expect(doc.sections.map(section=>section.title)).toEqual(['A','B','C']);
  expect(outline.map(heading=>[heading.title,heading.parent])).toEqual([['Before',-1],['A',-1],['One',1],['B',1],['Two',3],['C',3]]);
  expect(serializeCompanion(doc)).not.toContain('task-');
 });
 it('reuses the task index when companion edits retain the same source snapshot',()=>{
  const source=Text.of(['# Main','- [ ] Task']),cache=new CheckboxMarkerCache();expect(checkboxOutline([],source,cache)).toHaveLength(1);
  Object.defineProperty(source,'toString',{value:()=>{throw new Error('Unchanged source must not be copied again');}});
  expect(checkboxOutline([],source,cache).map(task=>task.title)).toEqual(['Task']);
  expect(checkboxOutline([],Text.of(['# Main','- [x] Done']),cache)[0]).toMatchObject({title:'Done',checked:true});
 });
 it.each([
  ['# A\nText\n','# A\n- [ ] New\n'],
  ['# A\n- [ ] Task\n','# A\n- [x] Task\n'],
  ['# A\n- [x] Task\n','# A\nText\n'],
  ['# A\n> 1. [ ] Quote\n','# A\n> 1. [X] Quote\n'],
 ])('refreshes tasks after insertion, completion and removal', (old,next)=>{
  const before=Text.of(old.split('\n')),changes=ChangeSet.of({from:0,to:before.length,insert:next},before.length),after=changes.apply(before);
  expect(headingChange(before,after,changes)).toBe(true);
 });
});
