import {evaluate} from './obsidian-cli.mjs';

/** Original Obsidian editor; all response and persistence data are isolated. */
async function check(){
 const plugin=app.plugins.plugins.emergence,v=app.workspace.getLeavesOfType('emergence-workspace')[0].view,main=v.controller;
 if(main.abort||main.applyingIdea)throw Error('A user action is running.');
 const nativeWindow=require('@electron/remote').getCurrentWindow(),wasFocused=nativeWindow.isFocused();
 require('@electron/remote').app.focus({steal:true});nativeWindow.focus();
 const saved={state:v.state,tab:v.tab,settings:JSON.stringify(main.settings()),history:JSON.stringify(plugin.shortcutRuns.snapshot()),active:app.workspace.activeEditor,note:app.workspace.activeEditor?.editor?.getValue(),files:app.vault.getFiles().length};
 const settings=JSON.parse(saved.settings),test=new main.constructor(app,()=>settings,async()=>{},[],async()=>{}),reports={};let unsubscribe;
 const wait=()=>new Promise(resolve=>setTimeout(resolve,100)),assert=(key,value)=>{reports[key]=!!value;if(!value)throw Error(key);};
 try{
  test.graph.snapshot=main.graph.snapshot;test.activePath=main.activePath;
  let saves=0;test.shortcutRuns=new plugin.shortcutRuns.constructor(undefined,async()=>{saves++;},()=>test.notify());
  const markdown='# Test heading\n\n**Bold** and *italic*.\n\n- First item\n- Second item\n\n> Quotation\n\n`inline code`\n\n```ts\nconst value = 42;\n```\n';
  const run=await test.shortcutRuns.begin({id:'local-editor-check',name:'Markdown check',label:''},'');run.outputs=[{kind:'text',text:markdown}];await test.shortcutRuns.complete(run);
  v.controller=test;v.state={...JSON.parse(JSON.stringify(saved.state)),analysis:{agency:{task:'ask',executor:'local',answerMode:'live',displayed:{ask:run.id},drafts:{ask:{text:'',context:'prompt',runOnly:false},ideas:{text:'',context:'note',runOnly:false}}}}};
  unsubscribe=test.subscribe(()=>v.update(true));v.switchTab('analysis');v.update(true);await wait();
  const surface=()=>v.panels.get('analysis').querySelector('[data-native-answer-editor]'),native=()=>v.answerEditors?.editor?.native;
  assert('originalNativeEditor',!!surface()&&!!native()?.cm);
  assert('filelessOwner',native().editor&&v.answerEditors.editor.owner.file===null);
  assert('markdownDocumentIntact',native().cm.state.doc.toString()===markdown);
  assert('nativeFormatting',!!surface().querySelector('.cm-strong')&&!!surface().querySelector('.HyperMD-header'));
  const cm=native().cm;require('@electron/remote').app.focus({steal:true});nativeWindow.focus();nativeWindow.webContents.focus();for(let attempt=0;attempt<15&&!document.hasFocus();attempt++)await wait();v.answerEditors.editor.focus();await wait();cm.dispatch({selection:{anchor:markdown.indexOf('Bold'),head:markdown.indexOf('Bold')+4}});await wait();
  if(!(cm.hasFocus&&cm.state.selection.main.head-cm.state.selection.main.anchor===4))throw Error(JSON.stringify({cursorSelection:cm.state.selection.main,cmFocus:cm.hasFocus,docFocus:document.hasFocus(),activeClass:document.activeElement?.className}));reports.cursorAndPartialSelection=true;
  assert('sourceRevealedAtCursor',surface().textContent.includes('**'));
  const instance=native(),range={anchor:cm.state.selection.main.anchor,head:cm.state.selection.main.head};test.status='Native editor refresh check';test.notify();await wait();
  assert('editorSurvivesRefresh',native()===instance&&native().cm.state.selection.main.anchor===range.anchor&&native().cm.state.selection.main.head===range.head);
  native().cm.dispatch({changes:{from:markdown.length,insert:'\nOwn local edit.'}});await v.answerEditors.flush();
  assert('editsAreSeparate',run.answerEdit?.endsWith('Own local edit.')&&run.outputs[0].text===markdown);
  assert('localEditPersisted',saves>2);
  v.state.analysis.agency.answerMode='source';v.update(true);await wait();assert('sourceMode',native().sourceMode===true&&native().cm.state.doc.toString().startsWith('# Test heading'));
  v.state.analysis.agency.answerMode='read';v.update(true);await wait();if(native().sourceMode||native().cm.contentDOM.contentEditable!=='false')throw Error(JSON.stringify({readingSource:native().sourceMode,editable:native().cm.contentDOM.contentEditable,readOnly:native().cm.state.readOnly,requested:v.state.analysis.agency.answerMode}));reports.readingMode=true;
  v.state.analysis.agency.answerMode='live';v.update(true);await wait();assert('liveMode',!native().sourceMode&&native().cm.contentDOM.contentEditable==='true');
  const root=surface().getBoundingClientRect();assert('visibleEditor',root.height>30&&root.width>100);
  const w=require('@electron/remote').getCurrentWindow(),panel=v.panels.get('analysis').getBoundingClientRect(),shot=await w.capturePage({x:Math.round(panel.x),y:Math.round(panel.y),width:Math.round(panel.width),height:Math.min(Math.round(panel.height),w.getContentBounds().height-Math.round(panel.y))});require('fs').writeFileSync('/tmp/emergence-native-markdown.png',shot.toPNG());
  assert('noFilesCreated',app.vault.getFiles().length===saved.files);assert('noteUnchanged',saved.active?.editor?.getValue()===saved.note);assert('userHistoryUnchanged',JSON.stringify(plugin.shortcutRuns.snapshot())===saved.history);assert('userSettingsUnchanged',JSON.stringify(main.settings())===saved.settings);
  return reports;
 }finally{await v.answerEditors?.flush();unsubscribe?.();v.answerEditors?.park();test.dispose();v.controller=main;v.state=saved.state;v.switchTab(saved.tab);v.update(true);if(!wasFocused)nativeWindow.blur();}
}
evaluate(`(()=>{window.__emAgencyMarkdown={done:false};(${check.toString()})().then(report=>window.__emAgencyMarkdown={done:true,report}).catch(error=>window.__emAgencyMarkdown={done:true,error:error.stack});return true;})()`);
let done=false;
for(let i=0;i<100;i++){const result=evaluate('window.__emAgencyMarkdown');if(result.done){done=true;if(result.error)throw Error(result.error);console.log(JSON.stringify(result.report,null,2));break;}await new Promise(resolve=>setTimeout(resolve,100));}
if(!done)throw Error('Native Markdown check timed out.');evaluate('delete window.__emAgencyMarkdown');
