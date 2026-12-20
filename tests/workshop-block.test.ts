import {describe,expect,it} from 'vitest';
import {type App,TFile} from 'obsidian';
import {blockBody,blockDocument,inlineSource,workshopBlocks,workshopLanguage} from '../src/eome/block-source';
import {MermaidBinding} from '../src/mermaid/binding';

const fence='```';
const note=['Start',fence+'emergence-argument','- A',fence,'Between',fence+'argument-workshop-eome','- B',fence,'End'].join('\r\n');
function setup(){
 let text=note;
 const app={workspace:{getLeavesOfType:()=>[]},vault:{read:async()=>text,process:async(_:unknown,update:(value:string)=>string)=>{text=update(text);}}} as unknown as App;
 const binding=new MermaidBinding(app,Object.assign(new TFile(),{path:'test.md'}),text,workshopBlocks(text)[1]!,workshopLanguage);
 return {binding,read:()=>text,edit:(next:string)=>{text=next;}};
}
describe('embedded argument workshop',()=>{
 it('distinguishes plain paths from outlines and strips only a synthetic header',()=>{
  expect(inlineSource('Folder/My document.md\n')).toBe(false);
  expect(inlineSource('- ID: test\n  My claim')).toBe(true);
  expect(blockBody(blockDocument('- A'),'- A')).toBe('- A\n');
  const source='---\neome-outline-format: 2\n---\n- A';
  expect(blockBody(blockDocument(source),source)).toBe(source+'\n');
 });
 it('keeps new prose, adjacent fences, paragraphs and line endings intact',async()=>{
  const {binding,edit,read}=setup();edit('Added\r\n'+note);
  await binding.save('- B\n  \n  Second');
  expect(read()).toBe('Added\r\n'+note.replace('- B','- B\r\n  \r\n  Second'));
  binding.dispose();
 });
 it('does not overwrite concurrent edits or accept a nested closing fence',async()=>{
  const {binding,edit,read}=setup();edit(note.replace('- B','- C'));
  await expect(binding.save('- D')).rejects.toThrow();expect(read()).toContain('- C');
  binding.dispose();
  const next=setup();await expect(next.binding.save('- B\n'+fence)).rejects.toThrow();
  expect(next.read()).toBe(note);next.binding.dispose();
 });
});
