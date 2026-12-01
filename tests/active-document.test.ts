// @vitest-environment jsdom
import {afterEach,describe,expect,it,vi} from 'vitest';
import {EditorView} from '@codemirror/view';
import type {MarkdownView,Plugin} from 'obsidian';
import {registerActiveDocument} from '../src/active-document';

afterEach(()=>vi.restoreAllMocks());
function fixture(){
 const events=new Map<string,(...args:never[])=>void>(),leftEditor={} as EditorView,rightEditor={} as EditorView;
 const view=(name:string,editor:EditorView)=>({getViewType:()=> 'markdown',file:{path:name},editor:{cm:editor}} as unknown as MarkdownView),left=view('Left.md',leftEditor),right=view('Right.md',rightEditor);
 const app={workspace:{on:vi.fn((name:string,fn:(...args:never[])=>void)=>{events.set(name,fn);return {};}),getActiveViewOfType:()=>right,getLeavesOfType:()=>[{view:left},{view:right}]}},plugin={app,registerEvent:vi.fn(),registerEditorExtension:vi.fn()} as unknown as Plugin;
 const handler=vi.spyOn(EditorView,'domEventHandlers').mockReturnValue([]),changed=vi.fn();registerActiveDocument(plugin,changed);
 const focus=(editor:EditorView)=>handler.mock.calls[0]![0].focus!.call(editor,new FocusEvent('focus'),editor);return {events,left,right,leftEditor,rightEditor,changed,focus};
}
describe('active document across editor splits',()=>{
 it('uses the leaf from the event even when the global getter still returns the other split',()=>{
  const f=fixture();f.events.get('active-leaf-change')!({view:f.left} as never);expect(f.changed).toHaveBeenLastCalledWith(f.left);
 });
 it('follows actual editor focus without requiring another file-open event',()=>{
  const f=fixture();f.focus(f.leftEditor);expect(f.changed).toHaveBeenLastCalledWith(f.left);f.focus(f.rightEditor);expect(f.changed).toHaveBeenLastCalledWith(f.right);
 });
 it('does not let an embedded thought editor replace the main document',()=>{
  const f=fixture(),embedded={} as EditorView;f.focus(embedded);expect(f.changed).not.toHaveBeenCalled();f.events.get('active-leaf-change')!(undefined as never);expect(f.changed).not.toHaveBeenCalled();
 });
});
