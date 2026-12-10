import {evaluate,reloadPlugin} from './obsidian-cli.mjs';
await reloadPlugin();
async function check(){
 const plugin=app.plugins.plugins.emergence,v=await plugin.open('analysis'),main=v.controller;
 if(main.abort||main.applyingIdea||plugin.shortcutRuns.items.some(run=>['preparing','running','partial'].includes(run.status)))throw Error('A user action is running.');
 const shortcut=main.settings().shortcuts.find(s=>s.name==='Emergence to ChatGPT');if(!shortcut)throw Error('Configured test shortcut not found.');
 const saved={state:v.state,tab:v.tab,settings:JSON.stringify(main.settings()),history:JSON.stringify(plugin.shortcutRuns.snapshot()),active:app.workspace.activeEditor,note:app.workspace.activeEditor?.editor?.getValue()};
 const settings=JSON.parse(saved.settings),test=new main.constructor(app,()=>settings,async()=>{},[],async()=>{}),reports={};let unsubscribe;
 const wait=()=>new Promise(resolve=>setTimeout(resolve,150));
 try{
  test.shortcutRuns=new plugin.shortcutRuns.constructor(undefined,async()=>{},()=>test.notify());
  const protocol='emergence-shortcut-check-'+crypto.randomUUID(),callbacks=test.shortcutRuns.callbacks.bind(test.shortcutRuns);
  test.shortcutRuns.callbacks=(run,vault)=>Object.fromEntries(Object.entries(callbacks(run,vault)).map(([key,url])=>[key,url.replace('emergence-shortcut-result',protocol)]));
  // Plugin unload unregisters this isolated handler; the script reloads after completion.
  plugin.registerObsidianProtocolHandler(protocol,params=>{void test.shortcutRuns.receive(params).catch(error=>{window.__emShortcutTransport.callbackIssue=error.message;});});
  v.controller=test;v.state={...JSON.parse(JSON.stringify(saved.state)),analysis:{agency:{task:'ask',executor:shortcut.id,drafts:{ask:{text:'Antworte ausschließlich mit EMERGENCE-URL-OK.',context:'prompt',runOnly:false},ideas:{text:'',context:'prompt',runOnly:false}}}}};
  unsubscribe=test.subscribe(()=>v.update(true));v.switchTab('analysis');v.update(true);
  const send=async()=>{
   const count=test.shortcutRuns.items.length;v.panels.get('analysis').querySelector('[data-em-focus="agency-start"]').click();
   for(let i=0;i<600;i++){await wait();const run=test.shortcutRuns.items[0];if(test.shortcutRuns.items.length>count&&['complete','error','cancelled'].includes(run.status)){if(run.status!=='complete')throw Error(run.error||run.status);return run;}}
   throw Error('No callback received within 90 seconds.');
  };
  const first=await send();if(!first.outputs.some(o=>o.kind==='text'&&o.text.includes('EMERGENCE-URL-OK')))throw Error('Unexpected first test output.');reports.actualUrlHandoffAndCallback=true;
  first.outputs=[{kind:'text',text:'Dies ist künstlicher Testkontext. '+('Es werden keine Notizinhalte übergeben. '.repeat(70))+' Die Testkennung lautet EMERGENCE-URL-FOLGE-OK.'}];await test.shortcutRuns.saved();
  const draft=v.state.analysis.agency.drafts.ask;draft.text='Welche Testkennung steht im Kontext? Antworte ausschließlich mit dieser Kennung.';draft.includePrevious=true;v.update(true);
  const second=await send();if(!second.outputs.some(o=>o.kind==='text'&&o.text.includes('EMERGENCE-URL-FOLGE-OK')))throw Error('Previous-answer test output did not match.');reports.actualPreviousAnswerHandoffAndCallback=true;
  if(saved.active?.editor?.getValue()!==saved.note||JSON.stringify(main.settings())!==saved.settings||JSON.stringify(plugin.shortcutRuns.snapshot())!==saved.history)throw Error('User state changed.');reports.noteSettingsHistoryUnchanged=true;
  return reports;
 }finally{await v.answerEditors?.flush();unsubscribe?.();v.answerEditors?.park();test.dispose();v.controller=main;v.state=saved.state;v.switchTab(saved.tab);v.update(true);}
}
evaluate(`(()=>{window.__emShortcutTransport={done:false};(${check.toString()})().then(report=>window.__emShortcutTransport={done:true,report}).catch(error=>window.__emShortcutTransport={done:true,error:error.stack});return true;})()`);
try{
 let done=false;for(let i=0;i<500;i++){const value=evaluate('window.__emShortcutTransport');if(value.done){done=true;if(value.error)throw Error(value.error);console.log(JSON.stringify(value.report,null,2));break;}await new Promise(resolve=>setTimeout(resolve,200));}if(!done)throw Error('Native Shortcuts transport test timed out.');
}finally{
 if(evaluate('window.__emShortcutTransport?.done')){evaluate('delete window.__emShortcutTransport');await reloadPlugin();}
}
