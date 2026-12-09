import {describe,expect,it,vi} from 'vitest';
import {ShortcutRuns} from '../src/shortcuts/runs';
import {answerText,originalAnswer} from '../src/agency/answer-text';
import {previousAnswer} from '../src/agency/previous-answer';
import type {EmergenceController} from '../src/controller';

describe('editable native answer documents',()=>{
 it('keeps the original response and edits separate, including through persistence',async()=>{
  const changed=vi.fn(),persist=vi.fn(async()=>{}),store=new ShortcutRuns(undefined,persist,changed),run=await store.begin({id:'test',name:'Test',label:''},'');
  run.outputs=[{kind:'text',text:'# First'},{kind:'text',text:'**Second**'}];await store.complete(run);const notifications=changed.mock.calls.length;
  expect(originalAnswer(run)).toBe('# First\n\n**Second**');run.answerEdit='# Edited';await store.saveEdits();
  expect(changed).toHaveBeenCalledTimes(notifications);expect(answerText(run)).toBe('# Edited');expect(originalAnswer(run)).toBe('# First\n\n**Second**');
  const restored=new ShortcutRuns(store.snapshot(),async()=>{},()=>{});expect(answerText(restored.items[0]!)).toBe('# Edited');expect(originalAnswer(restored.items[0]!)).toBe(originalAnswer(run));
 });
 it('attaches exactly the edited text displayed by the editor and does not replace an intentionally empty edit with the original',async()=>{
  const store=new ShortcutRuns(undefined,async()=>{},()=>{}),run=await store.begin({id:'test',name:'Test',label:''},'');run.outputs=[{kind:'text',text:'Original'}];await store.complete(run);
  const c={shortcutRuns:store,agencySelectedRun:run.id} as EmergenceController;run.answerEdit='Changed';expect(previousAnswer(c)?.text).toBe('Changed');
  run.answerEdit='';expect(answerText(run)).toBe('');expect(previousAnswer(c)).toBeUndefined();delete run.answerEdit;expect(previousAnswer(c)?.text).toBe('Original');
 });
});
