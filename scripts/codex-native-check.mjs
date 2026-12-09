import {evaluate,reloadPlugin} from './obsidian-cli.mjs';
const executable=process.env.EMERGENCE_CODEX||'codex',inference=process.env.EMERGENCE_CODEX_TEST==='1';
await reloadPlugin();
evaluate(`(()=>{window.__emCodexCheck={done:false};app.plugins.plugins.emergence.controller.checkCodex({enabled:true,executable:${JSON.stringify(executable)},model:''},new AbortController().signal).then(models=>window.__emCodexCheck={done:true,report:{chatgptAccount:true,models:models.map(model=>({model:model.model,isDefault:model.isDefault}))}}).catch(error=>window.__emCodexCheck={done:true,error:error.message});return true;})()`);
async function wait(key,limit=120){for(let i=0;i<limit;i++){const value=evaluate('window.'+key);if(value.done){if(value.error)throw Error(value.error);return value.report;}await new Promise(resolve=>setTimeout(resolve,250));}throw Error('Codex native check timed out.');}
try{console.log(JSON.stringify(await wait('__emCodexCheck'),null,2));}finally{evaluate('delete window.__emCodexCheck');}
if(inference){
 async function conversation(executable,images,imageOnly){
  const plugin=app.plugins.plugins.emergence,v=app.workspace.getLeavesOfType('emergence-workspace')[0].view,main=v.controller;
  if(main.abort||main.applyingIdea)throw Error('A user action is running.');
  const saved={state:v.state,tab:v.tab,settings:JSON.stringify(main.settings()),history:JSON.stringify(plugin.shortcutRuns.snapshot()),active:app.workspace.activeEditor,note:app.workspace.activeEditor?.editor?.getValue(),files:app.vault.getFiles().length};
  const settings=JSON.parse(saved.settings);settings.codex={enabled:true,executable,model:''};
  const test=new main.constructor(app,()=>settings,async()=>{},[],async()=>{}),reports={};let unsubscribe;
  const assert=(key,value)=>{reports[key]=!!value;if(!value)throw Error(key);};
  const wait=()=>new Promise(resolve=>setTimeout(resolve,100));
  try{
   test.shortcutRuns=new plugin.shortcutRuns.constructor(undefined,async()=>{},()=>test.notify());
   v.controller=test;v.state={...JSON.parse(JSON.stringify(saved.state)),analysis:{agency:{task:'ask',executor:'codex-cli',drafts:{ask:{text:'Merke dir für dieses Gespräch die Kennung EMERGENCE-ROBIN-729. Antworte nur mit BEREIT.',context:'prompt',runOnly:false},ideas:{text:'',context:'prompt',runOnly:false}}}}};
   unsubscribe=test.subscribe(()=>v.update(true));v.switchTab('analysis');v.update(true);
   const send=async()=>{
    const count=test.shortcutRuns.items.length;v.panels.get('analysis').querySelector('[data-em-focus="agency-start"]').click();
    for(let i=0;i<1200;i++){await wait();const run=test.shortcutRuns.items[0];if(test.shortcutRuns.items.length>count&&['complete','error','cancelled'].includes(run.status)){if(run.status!=='complete')throw Error(run.error||run.status);return run;}}
    test.cancel();throw Error('Codex inference timed out.');
   };
   if(!imageOnly){const first=await send();assert('textReturned',first.outputs.some(output=>output.kind==='text'&&/BEREIT/iu.test(output.text)));assert('conversationStored',!!first.agency.codex?.threadId&&!!first.agency.codex?.turnId);
   const draft=v.state.analysis.agency.drafts.ask;draft.text='Welche Kennung hatte ich dir zuvor genannt? Antworte nur mit dieser Kennung.';draft.continueConversation=true;v.update(true);
   const second=await send();assert('conversationContinued',second.outputs.some(output=>output.kind==='text'&&output.text.includes('EMERGENCE-ROBIN-729')));assert('branchFromDisplayedAnswer',second.agency.codex?.threadId!==first.agency.codex.threadId);
   }const draft=v.state.analysis.agency.drafts.ask;if(images){draft.text='Erzeuge mit dem nativen Bildgenerierungswerkzeug ein einziges kleines Bild: ein blaues Quadrat auf weißem Hintergrund. Gib das Bild zurück. Kein Code und keine Änderungen an Notizen.';draft.continueConversation=false;v.update(true);const image=await send();if(!image.outputs.some(output=>output.kind==='image'&&output.dataUrl.startsWith('data:image/')))throw Error('No image returned: '+image.outputs.filter(output=>output.kind==='text').map(output=>output.text).join('\n'));reports.generatedImageReturned=true;assert('imagePreviewVisible',!!v.panels.get('analysis').querySelector('.em-shortcut-image img, .em-agency-image img, img'));}
   assert('oneAnswerVisible',v.panels.get('analysis').querySelectorAll('[data-em-run-id]').length===1);
   assert('noNoteCreated',app.vault.getFiles().length===saved.files);assert('noteUnchanged',saved.active?.editor?.getValue()===saved.note);assert('historyUnchanged',JSON.stringify(plugin.shortcutRuns.snapshot())===saved.history);assert('settingsUnchanged',JSON.stringify(main.settings())===saved.settings);
   return reports;
  }finally{test.cancel();await v.answerEditors?.flush();unsubscribe?.();v.answerEditors?.park();test.dispose();v.controller=main;v.state=saved.state;v.switchTab(saved.tab);v.update(true);}
 }
 evaluate(`(()=>{window.__emCodexConversation={done:false};(${conversation.toString()})(${JSON.stringify(executable)},${process.env.EMERGENCE_CODEX_IMAGE_TEST==='1'},${process.env.EMERGENCE_CODEX_IMAGE_ONLY==='1'}).then(report=>window.__emCodexConversation={done:true,report}).catch(error=>window.__emCodexConversation={done:true,error:error.stack});return true;})()`);
 try{console.log(JSON.stringify(await wait('__emCodexConversation',900),null,2));}finally{evaluate('delete window.__emCodexConversation');}
}
