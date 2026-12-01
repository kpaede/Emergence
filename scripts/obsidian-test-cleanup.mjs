/** Finish TextFileView's delayed saves before deleting a native check's source files. */
export async function closeTestLeaves(leaves,root){
 for(const leaf of leaves){
  const view=leaf.view,path=view?.file?.path;
  if(!path?.startsWith(root+'/'))continue;
  if(typeof view.save!=='function')throw Error('Temporary editor cannot be saved before cleanup.');
  await view.save();
  if(leaf.view!==view||view.file?.path!==path)throw Error('Temporary editor changed while closing.');
  // detach() returns immediately; setViewState waits for onUnloadFile and its final save.
  await leaf.setViewState({type:'empty'});
  leaf.detach();
 }
}
