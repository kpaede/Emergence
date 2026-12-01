import {basename,resolve} from 'node:path';
import {command,evaluate,reloadPlugin} from './obsidian-cli.mjs';
process.env.OBSIDIAN_VAULT??=basename(resolve('../../..'));
if(command('vault',['info=path'])!==resolve('../../..'))throw Error('Wrong vault.');
if(evaluate('window.__emCreationCheck?.done===false'))throw Error('Creation check already running.');
if(!process.env.EMERGENCE_SKIP_RELOAD)reloadPlugin();
async function check(){
 const plugin=app.plugins.plugins.emergence,v=app.workspace.getLeavesOfType('emergence-workspace')[0].view,p=v.companionPanel,s=plugin.companionService;
 if(p.reader.pending||p.native.pending||p.dialogs.size)throw Error('An editor or dialog is active.');
 const saved={path:p.path,source:p.sourcePath,creationMode:p.creationMode,selected:p.selected,pinned:p.pinned,follow:p.followCursor,tab:v.tab,active:v.controller.activePath,leaf:app.workspace.activeLeaf},root='Emergence creation check '+crypto.randomUUID(),checks={};let created=false;
 const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms)),until=async predicate=>{for(let n=0;n<240;n++){if(await predicate())return;await wait(25);}throw Error('UI timeout: '+p.message.textContent);},assert=(name,value)=>{checks[name]=!!value;if(!value)throw Error(name);};
 window.__emCreationFixture={saved,root,checks};
 try{
  if(app.vault.getAbstractFileByPath(root))throw Error('Temporary folder already exists.');await app.vault.createFolder(root);created=true;
  for(const mode of ['document','sections']){
   const text='# [[Target|Visible wiki label]]\n\nBody.\n\n## [Visible Markdown label](target.md)\n\nBody.\n\n### [[Folder/Note#Section]]\n\nBody.\n',source=await app.vault.create(root+'/'+mode+'.md',text);p.pinned=true;p.followCursor=false;p.path=source.path;p.sourcePath=source.path;p.selected='';v.switchTab('companion');await p.activate();await until(()=>p.document?.source===source.path&&p.document.outlineOnly===true);
   assert(mode+': header has no repeated document name or dropdown',!p.root.querySelector('.em-companion-header select')&&p.root.querySelector('.em-companion-header').innerText.trim()==='');
   assert(mode+': only companion creation is offered',p.noteActions.root.querySelectorAll('button').length===1&&p.noteActions.root.textContent==='Begleitdokument anlegen');
   assert(mode+': no misleading free-thought creation banner',!p.root.textContent.includes('Freie Gedanken anlegen')&&!p.root.textContent.includes('bisher nur die Gliederung'));
   const labels=()=>[...p.sections.querySelectorAll('.em-companion-outline-scroll .tree-item-inner')].map(e=>e.textContent);
   assert(mode+': standalone outline displays only the visible link labels',labels().join('|')==='Visible wiki label|Visible Markdown label|Folder/Note > Section'&&!p.sections.querySelector('a'));
   p.noteActions.root.querySelector('button').click();await until(()=>p.dialogs.size===1);const dialog=[...p.dialogs][0];assert(mode+': no separate working-style choice',!dialog.contentEl.querySelector('[data-companion-control=organization]'));const choice=dialog.contentEl.querySelector('[data-companion-control=storage-choice]');choice.value='custom';choice.dispatchEvent(new Event('change',{bubbles:true}));const location=dialog.contentEl.querySelector('[data-companion-control=location]');location.value='beside';location.dispatchEvent(new Event('change',{bubbles:true}));const select=dialog.contentEl.querySelector('[data-companion-control=mode]');select.value=mode;select.dispatchEvent(new Event('change',{bubbles:true}));dialog.contentEl.querySelector('button.mod-cta').click();await until(()=>!p.dialogs.size&&!p.document?.outlineOnly&&p.document?.source===source.path&&p.readPath===p.path);
   const path=p.path;if(!path.startsWith(root+'/'))throw Error('Created companion outside temporary folder.');const doc=await s.viewDocument(path),pool=doc.sections.find(section=>section.state==='general');assert(mode+': creation includes free thoughts in the chosen storage layout',doc.organization==='free'&&doc.storage.mode===mode&&!!pool);assert(mode+': free thoughts are fixed below the outline without an extra button',!p.noteActions.root.getBoundingClientRect().height&&!!p.sections.querySelector('.em-companion-free-footer [data-em-section="'+pool.id+'"]'));assert(mode+': companion outline uses plain link labels',labels().join('|')==='Visible wiki label|Visible Markdown label|Folder/Note > Section'&&!p.sections.querySelector('a'));
   await s.execute(path,{kind:'add',id:'creation-note-'+mode,section:pool.id,placement:'last',text:'Free thought '+mode});const reread=await s.readForView(path);assert(mode+': free thought is stored in this companion',reread.sections.find(section=>section.id===pool.id).raw.includes('Free thought '+mode));assert(mode+': source and raw heading identities stay unchanged',await app.vault.read(source)===text&&reread.outline[0].title==='[[Target|Visible wiki label]]');
  }
  return checks;
 }finally{
  p.pinned=true;for(const dialog of [...p.dialogs])dialog.close();p.filePreparation?.close();p.reader.retire();await p.native.retire();await s.flush();if(created){const folder=app.vault.getAbstractFileByPath(root);if(folder?.path===root)await app.vault.delete(folder,true);}for(const key of p.documentChoices.keys())if(key.startsWith(root+'/'))p.documentChoices.delete(key);await plugin.saveSettings();p.path=saved.path;p.sourcePath=saved.source;p.creationMode=saved.creationMode;p.selected=saved.selected;p.pinned=saved.pinned;p.followCursor=saved.follow;v.controller.activePath=saved.active;v.switchTab(saved.tab);p.context();if(saved.tab==='companion')await p.activate();if(saved.leaf)app.workspace.setActiveLeaf(saved.leaf,{focus:false});
 }
}
evaluate(`(()=>{window.__emCreationCheck={done:false};(${check.toString()})().then(checks=>window.__emCreationCheck={done:true,checks}).catch(error=>window.__emCreationCheck={done:true,failure:error.stack,checks:window.__emCreationFixture?.checks});return true;})()`);
let result;for(let n=0;n<600;n++){result=evaluate('window.__emCreationCheck');if(result.done)break;await new Promise(resolve=>setTimeout(resolve,100));}
if(!result?.done||result.failure)throw Error(JSON.stringify(result));console.log(JSON.stringify(result,null,2));evaluate('delete window.__emCreationCheck;delete window.__emCreationFixture');
