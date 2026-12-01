import {basename,resolve} from 'node:path';
import {command,evaluate,reloadPlugin} from './obsidian-cli.mjs';
import {closeTestLeaves} from './obsidian-test-cleanup.mjs';
process.env.OBSIDIAN_VAULT??=basename(resolve('../../..'));
if(command('vault',['info=path'])!==resolve('../../..'))throw Error('Wrong vault.');
if(evaluate('window.__emSplitFocusCheck?.done===false'))throw Error('A split check is already running.');
if(!process.env.EMERGENCE_SKIP_RELOAD)reloadPlugin();
async function check(){
 const plugin=app.plugins.plugins.emergence,v=app.workspace.getLeavesOfType('emergence-workspace')[0].view,p=v.companionPanel,s=plugin.companionService;
 if(p.reader.pending||p.native.pending||p.dialogs.size)throw Error('An editor or dialog is active; check cancelled.');
 const win=require('@electron/remote').getCurrentWindow(),saved={path:p.path,source:p.sourcePath,selected:p.selected,pinned:p.pinned,follow:p.followCursor,tab:v.tab,active:v.controller.activePath,leaf:app.workspace.activeLeaf,rootLeaf:app.workspace.getMostRecentLeaf(app.workspace.rootSplit),background:win.webContents.getBackgroundThrottling(),leftCollapsed:app.workspace.leftSplit.collapsed,rightSize:app.workspace.rightSplit.size},root='Emergence split focus check '+crypto.randomUUID(),leaves=[],checks={},timings=[];let created=false;
 const wait=ms=>new Promise(r=>setTimeout(r,ms)),until=async predicate=>{for(let n=0;n<600;n++){if(predicate())return;await wait(10);}throw Error('UI timeout: '+JSON.stringify({message:p.message.textContent,controller:v.controller.activePath,path:p.path,source:p.document?.source,readPath:p.readPath,loading:!!p.loading,root:app.workspace.activeLeaf?.view.file?.path,activeEditor:app.workspace.activeEditor?.file?.path,focus:document.activeElement?.outerHTML.slice(0,250),leaves:leaves.map(l=>({path:l.view.file?.path,focus:l.view.editor.cm.hasFocus,visible:l.view.containerEl.getBoundingClientRect().width}))}));},assert=(name,value)=>{checks[name]=!!value;if(!value)throw Error(name);};
 try{
  win.webContents.setBackgroundThrottling(false);win.focus();win.webContents.focus();p.pinned=true;app.workspace.leftSplit.collapse();app.workspace.rightSplit.setSize(360);app.workspace.trigger('resize');await wait(150);
  await app.vault.createFolder(root);created=true;
  for(const name of ['Left','Right']){
   const text='# '+name+' title\n\nBody.\n\n'+Array.from({length:100},(_,n)=>'## '+name+' child '+n+'\n\n'+('Paragraph content. '.repeat(60))+'\n\n').join('');
   const file=await app.vault.create(root+'/'+name+'.md',text),leaf=app.workspace.getLeaf(name==='Left'?'tab':'split','vertical');leaves.push(leaf);await leaf.openFile(file);await leaf.setViewState({type:'markdown',state:{file:file.path,mode:'source',source:true}});
  }
  const companion=await s.create(leaves[0].view.file.path,{mode:'document',location:'beside',folder:''},undefined,'free');
  p.pinned=false;p.followCursor=false;v.switchTab('companion');await p.activate();
  const clickEditor=leaf=>{const at=leaf.view.editor.cm.coordsAtPos(3);if(!at)throw Error('Source editor is not visible.');const zoom=win.webContents.getZoomFactor();for(const type of ['mouseDown','mouseUp'])win.webContents.sendInputEvent({type,x:Math.round((at.left+5)*zoom),y:Math.round((at.top+5)*zoom),button:'left',clickCount:1});};
  for(const leaf of [leaves[0],leaves[1],leaves[0],leaves[1]]){
   await until(()=>leaf.view.containerEl.getBoundingClientRect().width>100);
   const start=performance.now();clickEditor(leaf);
   await until(()=>v.controller.activePath===leaf.view.file.path&&p.document?.source===leaf.view.file.path&&p.readPath===p.path&&!p.loading);
   timings.push({operation:'focus '+leaf.view.file.basename,ms:Math.round(performance.now()-start)});
   assert('Outline follows '+leaf.view.file.basename+' split',p.sections.textContent.includes(leaf.view.file.basename+' title'));
   assert('Focus selects companion or standalone outline',p.path===(leaf===leaves[0]?companion:leaf.view.file.path));
  }
  for(const leaf of [leaves[0],leaves[1]]){
   clickEditor(leaf);await until(()=>p.document?.source===leaf.view.file.path&&p.readPath===p.path&&!p.loading);
   const editor=leaf.view.editor,line=editor.getLine(0),start=performance.now();editor.replaceRange(' changed',{line:0,ch:line.length});
   await until(()=>[...p.sections.querySelectorAll('.tree-item-inner')].some(row=>row.textContent===leaf.view.file.basename+' title changed'));
   timings.push({operation:'edit '+leaf.view.file.basename,ms:Math.round(performance.now()-start)});
   assert('No companion creation prompt while typing in '+leaf.view.file.basename,!p.root.querySelector('.em-companion-note-actions,[data-companion-action=create-companion]'));
   const row=p.sections.querySelector('[data-em-section]'),revision=p.navigation.revision;editor.replaceRange(' extra body',{line:2,ch:editor.getLine(2).length});await wait(450);
   assert('Body typing preserves outline rows in '+leaf.view.file.basename,p.sections.querySelector('[data-em-section]')===row&&p.navigation.revision===revision);
  }
  const right=leaves[1];right.view.editor.setValue('Plain text without headings.');await until(()=>p.document?.outline?.length===0);assert('Removing the last heading clears the outline',!p.sections.querySelector('.em-companion-outline-scroll [data-em-section]'));
  return {checks,timings};
 }finally{
  p.pinned=true;p.filePreparation?.close();p.reader.retire();await p.native.retire();await s.flush();await closeTestLeaves(leaves,root);
  if(created){const folder=app.vault.getAbstractFileByPath(root);if(folder?.path===root)await app.vault.delete(folder,true);}
  for(const key of p.documentChoices.keys())if(key.startsWith(root+'/'))p.documentChoices.delete(key);await plugin.saveSettings();
  if(saved.rootLeaf)app.workspace.setActiveLeaf(saved.rootLeaf,{focus:false});p.path=saved.path;p.sourcePath=saved.source;p.selected=saved.selected;p.pinned=saved.pinned;p.followCursor=saved.follow;v.controller.activePath=saved.active;v.switchTab(saved.tab);p.context();if(saved.tab==='companion')await p.activate();if(saved.leaf)app.workspace.setActiveLeaf(saved.leaf,{focus:false});app.workspace.rightSplit.setSize(saved.rightSize);if(!saved.leftCollapsed)app.workspace.leftSplit.expand();app.workspace.trigger('resize');win.webContents.setBackgroundThrottling(saved.background);
 }
}
evaluate(`(()=>{const closeTestLeaves=${closeTestLeaves.toString()};window.__emSplitFocusCheck={done:false};(${check.toString()})().then(result=>window.__emSplitFocusCheck={done:true,...result}).catch(error=>window.__emSplitFocusCheck={done:true,failure:error.stack});return true;})()`);
let result;for(let n=0;n<900;n++){result=evaluate('window.__emSplitFocusCheck');if(result.done)break;await new Promise(r=>setTimeout(r,100));}
if(!result?.done||result.failure)throw Error(JSON.stringify(result));console.log(JSON.stringify(result,null,2));evaluate('delete window.__emSplitFocusCheck');
