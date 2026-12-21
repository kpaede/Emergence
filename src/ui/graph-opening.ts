import {around} from 'monkey-around';
import {WorkspaceLeaf, type ItemView, type TFile} from 'obsidian';

/** Obsidian emits file-open after reading the file, which can take seconds for
 * cloud-backed notes. Observe only foreground Markdown opens in this workspace.
 * Leave the original promise, active document and editor state to Obsidian. */
export function registerGraphOpening(view: ItemView, preview: (file: TFile, opening: Promise<void>) => void): void {
 const workspace = view.app.workspace;
 view.register(around(WorkspaceLeaf.prototype, {
  openFile: next => function(this: WorkspaceLeaf, file, state) {
   const opening = next.call(this, file, state);
   if (state?.active !== false && file.extension === 'md' && this.getRoot() === workspace.rootSplit &&
       (state?.active || this === workspace.getMostRecentLeaf(workspace.rootSplit))) {
    preview(file, opening);
   }
   return opening;
  },
 }));
}
