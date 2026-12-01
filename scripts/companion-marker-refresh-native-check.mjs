import {closeTestLeaves} from './obsidian-test-cleanup.mjs';
import {basename,resolve} from 'node:path';
import {command,evaluate,reloadPlugin} from './obsidian-cli.mjs';
process.env.OBSIDIAN_VAULT??=basename(resolve('../../..'));
if(command('vault',['info=path'])!==resolve('../../..'))throw Error('Wrong vault.');
if(evaluate('window.__emMarkerRefreshCheck?.done===false'))throw Error('A marker check is already running.');
if(!process.env.EMERGENCE_SKIP_RELOAD)reloadPlugin();
async function check(){
 const plugin=app.plugins.plugins.emergence,v=app.workspace.getLeavesOfType('emergence-workspace')[0].view,p=v.companionPanel,s=plugin.companionService,win=require('@electron/remote').getCurrentWindow();
 if(p.reader.pending||p.native.pending||p.dialogs.size)throw Error('An editor or dialog is active.');
 const saved={path:p.path,source:p.sourcePath,selected:p.selected,pinned:p.pinned,follow:p.followCursor,tab:v.tab,active:v.controller.activePath,leaf:app.workspace.activeLeaf,background:win.webContents.getBackgroundThrottling(),collapsed:new Set(p.navigation.collapsed)},root='Emergence marker refresh check '+crypto.randomUUID(),checks={},leaves=[];let created=false;
 const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms)),until=async predicate=>{for(let n=0;n<240;n++){if(await predicate())return;await wait(25);}throw Error('UI timeout: '+p.message.textContent);},assert=(name,value)=>{checks[name]=!!value;if(!value)throw Error(name);};window.__emMarkerRefreshFixture={root,checks};
 try{
  win.webContents.setBackgroundThrottling(false);p.pinned=true;p.followCursor=false;p.navigation.collapsed.clear();if(app.vault.getAbstractFileByPath(root))throw Error('Temporary folder exists.');await app.vault.createFolder(root);created=true;
  for(const mode of ['document','sections']){
   const initial='# Before\n\nalpha omega\n\n# After\n\nTail\n',source=await app.vault.create(root+'/'+mode+'.md',initial),leaf=app.workspace.getLeaf('tab');leaves.push(leaf);await leaf.openFile(source);await leaf.setViewState({type:'markdown',state:{file:source.path,mode:'source',source:true}});await until(()=>leaf.view.editor?.cm);const editor=leaf.view.editor,path=await s.create(source.path,{mode,location:'beside',folder:''},{ignore:[],markers:['binhier']},'free');s.setViewMode(path,'reader');p.path=path;p.sourcePath=source.path;p.selected='';v.switchTab('companion');await p.activate();await until(()=>p.readPath===path&&p.document?.source===source.path);
   const before=await s.viewDocument(path),stored=new Map();for(const file of [path,...Object.values(before.files??{})])stored.set(file,await app.vault.read(app.vault.getFileByPath(file)));assert(mode+': header has no repeated document name',p.root.querySelector('.em-companion-header').innerText.trim()==='');
   editor.setCursor({line:2,ch:5});const button=p.root.querySelector('.em-companion-nav-title button');await until(()=>!button.hidden&&!button.disabled);button.click();
   await until(()=>p.document?.outline?.some(h=>h.kind==='marker')&&p.sections.querySelector('.em-companion-marker:not([hidden])'));
   const line=p.sections.querySelector('.em-companion-marker-line'),bounds=line.getBoundingClientRect(),scroll=p.sections.querySelector('.em-companion-outline-scroll').getBoundingClientRect();assert(mode+': inserting a marker updates the visible outline automatically',bounds.width>20&&bounds.height>0&&bounds.y>=scroll.y&&bounds.y<=scroll.bottom);assert(mode+': insertion preserves all original text',editor.getValue()==='# Before\n\nalpha\n###### binhier\n omega\n\n# After\n\nTail\n');assert(mode+': marker creates no companion section',p.document.sections.length===1&&p.document.sections[0].state==='general');
   editor.undo();await until(()=>editor.getValue()===initial&&!p.document.outline.some(h=>h.kind==='marker')&&!p.sections.querySelector('.em-companion-marker'));assert(mode+': native Undo removes the marker from the outline automatically',true);
   editor.setValue(initial+'\n# New heading\n');await until(()=>p.document.outline.some(h=>h.title==='New heading')&&[...p.sections.querySelectorAll('.tree-item-inner')].some(e=>e.textContent==='New heading'));assert(mode+': an unassigned new heading also refreshes automatically',true);
   for(const [file,text]of stored)assert(mode+': navigation does not write '+(file===path?'the companion index':'a chapter file'),await app.vault.read(app.vault.getFileByPath(file))===text);
  }
  return checks;
 }finally{
  try{
   p.pinned=true;p.filePreparation?.close();p.reader.retire();await p.native.retire();const views=leaves.map(leaf=>leaf.view);await closeTestLeaves(leaves,root);await s.flush();
   assert('Temporary source editors are unloaded before deletion',views.every(view=>!view.file?.path?.startsWith(root+'/')));
   if(created){const folder=app.vault.getAbstractFileByPath(root);if(folder?.path===root)await app.vault.delete(folder,true);}
   await wait(2400);
   assert('No delayed-save error appears after deleting the test files',![...document.querySelectorAll('.notice')].some(notice=>notice.textContent.includes(root)&&notice.textContent.includes('ENOENT')));
  }finally{
   for(const key of p.documentChoices.keys())if(key.startsWith(root+'/'))p.documentChoices.delete(key);p.navigation.collapsed=saved.collapsed;p.path=saved.path;p.sourcePath=saved.source;p.selected=saved.selected;p.pinned=saved.pinned;p.followCursor=saved.follow;v.controller.activePath=saved.active;v.switchTab(saved.tab);p.context();if(saved.tab==='companion')await p.activate();if(saved.leaf)app.workspace.setActiveLeaf(saved.leaf,{focus:false});win.webContents.setBackgroundThrottling(saved.background);await plugin.saveSettings();
  }
 }
}
evaluate(`(()=>{const closeTestLeaves=${closeTestLeaves.toString()};window.__emMarkerRefreshCheck={done:false};(${check.toString()})().then(checks=>window.__emMarkerRefreshCheck={done:true,checks}).catch(error=>window.__emMarkerRefreshCheck={done:true,failure:error.stack,checks:window.__emMarkerRefreshFixture?.checks});return true;})()`);
let result;for(let n=0;n<600;n++){result=evaluate('window.__emMarkerRefreshCheck');if(result.done)break;await new Promise(resolve=>setTimeout(resolve,100));}
if(!result?.done||result.failure)throw Error(JSON.stringify(result));console.log(JSON.stringify(result,null,2));evaluate('delete window.__emMarkerRefreshCheck;delete window.__emMarkerRefreshFixture');
