import {MarkdownView,type Editor,type Plugin,type View} from 'obsidian';
import {EditorView} from '@codemirror/view';

/** Use the event's editor, rather than a workspace getter that can still point at another split. */
export function registerActiveDocument(plugin:Plugin,changed:(view:MarkdownView)=>void):void{
 const capture=(view:View|undefined)=>{if(view?.getViewType()==='markdown'&&(view as MarkdownView).file)changed(view as MarkdownView);};
 plugin.registerEvent(plugin.app.workspace.on('active-leaf-change',leaf=>capture(leaf?.view)));
 plugin.registerEvent(plugin.app.workspace.on('file-open',file=>{
  const view=plugin.app.workspace.getActiveViewOfType(MarkdownView);if(file&&view?.file?.path===file.path)capture(view);
 }));
 plugin.registerEditorExtension(EditorView.domEventHandlers({focus:(_event,editor)=>{
  const leaf=plugin.app.workspace.getLeavesOfType('markdown').find(leaf=>((leaf.view as MarkdownView).editor as Editor&{cm?:EditorView})?.cm===editor);
  // Embedded thought editors carry file context too, but do not select a root document.
  if(leaf)capture(leaf.view);
 }}));
}
