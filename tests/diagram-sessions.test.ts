import {describe,expect,it,vi} from 'vitest';
import type {App} from 'obsidian';
import {MermaidHistory} from '../src/mermaid/history';
import {restoreDiagram,type DiagramSession} from '../src/diagrams/session';

const snapshot=():DiagramSession=>({source:'Unsaved diagram',history:{entries:['First','Unsaved diagram'],index:1},binding:{path:'Note.md',index:0}});
function editor(fileExists=true,source='Unsaved diagram'){
 const process=vi.fn(),host={app:{vault:{getFileByPath:()=>fileExists?{path:'Note.md'}:null,process}} as unknown as App,source:'Initial',openBlock:vi.fn(async()=>{host.source=source;}),newDraft:vi.fn(async(value:string)=>{host.source=value;})};return {host,process};
}
describe('closed diagram sessions',()=>{
 it('reopens an unchanged binding and preserves an independent undo/redo history',async()=>{
  const {host,process}=editor();await restoreDiagram(host,snapshot());expect(host.newDraft).not.toHaveBeenCalled();expect(host.openBlock).toHaveBeenCalledOnce();expect(process).not.toHaveBeenCalled();
  const history=new MermaidHistory('First');history.push('Second');history.push('Third');history.undo();const saved=history.snapshot();history.push('Other');
  const restored=new MermaidHistory('');restored.restore(saved);expect(restored.undo()).toBe('First');expect(restored.redo()).toBe('Second');expect(restored.redo()).toBe('Third');
 });
 it.each([false,true])('recovers the exact draft when the original is missing or changed (file exists: %s)',async exists=>{
  const {host,process}=editor(exists,'Changed externally');await restoreDiagram(host,snapshot());expect(host.source).toBe('Unsaved diagram');expect(host.newDraft).toHaveBeenCalledOnce();expect(process).not.toHaveBeenCalled();
 });
 it('keeps an uninserted draft independent of any note',async()=>{
  const {host}=editor();const saved=snapshot();delete saved.binding;await restoreDiagram(host,saved);expect(host.openBlock).not.toHaveBeenCalled();expect(host.newDraft).toHaveBeenCalledWith(saved.source);
 });
});
