import {evaluate} from './obsidian-cli.mjs';

/** Real Obsidian controls, isolated controller/history, no model or note writes. */
async function check(){
 const plugin=app.plugins.plugins.emergence,v=app.workspace.getLeavesOfType('emergence-workspace')[0]?.view,main=plugin.controller;
 if(!v||main.abort||main.applyingIdea)throw Error('Workspace unavailable or a user action is running.');
 const saved={state:v.state,tab:v.tab,style:v.contentEl.style.cssText,settings:JSON.stringify(main.settings()),history:JSON.stringify(plugin.shortcutRuns.snapshot()),theme:app.customCss.styleEl.textContent,review:JSON.stringify(main.review.snapshot()),source:main.activePath};
 const settings=JSON.parse(saved.settings),test=new main.constructor(app,()=>settings,async()=>{},[],async()=>{}),reports={};let unsubscribe;
 const assert=(name,value)=>{reports[name]=!!value;if(!value)throw Error(name);};
 const wait=()=>new Promise(resolve=>setTimeout(resolve,70));
 try{
  test.graph.snapshot=main.graph.snapshot;test.activePath=main.activePath;
  let requests=0,lastMessages=[];test.provider.chat=async options=>{requests++;lastMessages=options.messages;return 'Lokale Testantwort';};test.refreshKnowledgeGraph=async()=>{};
  test.shortcutRuns=new plugin.shortcutRuns.constructor(undefined,async()=>{},()=>test.notify());
  v.controller=test;v.state={...JSON.parse(JSON.stringify(saved.state)),analysis:{agency:{task:'ask',executor:'local',drafts:{ask:{text:'Testfrage',context:'prompt',runOnly:false},ideas:{text:'Ideenauftrag',context:'note',runOnly:false}}}}};
  unsubscribe=test.subscribe(()=>v.update(true));v.switchTab('analysis');v.update(true);
  const panel=()=>v.panels.get('analysis'),find=key=>panel().querySelector('[data-em-focus="'+key+'"]');
  assert('singleStart',panel().querySelectorAll('[data-em-action]').length===1);
  assert('promptBeforeExecutor',!!(find('agency-prompt').compareDocumentPosition(find('agency-executor'))&Node.DOCUMENT_POSITION_FOLLOWING));
  assert('independentQuestion',!find('agency-start').disabled);
  const native=document.body.createEl('textarea');assert('nativeThemeFont',getComputedStyle(find('agency-prompt')).fontFamily===getComputedStyle(native).fontFamily);native.remove();
  find('agency-task-ideas').click();assert('ideasHaveNoPrompt',!find('agency-prompt'));assert('inlineProfile',!!find('agency-profile'));
  assert('onlyFieldDescriptions',!!panel().querySelector('[data-em-disclosure="analysis-descriptions"]')&&!panel().querySelector('[data-em-disclosure="analysis-settings"]'));
  find('agency-task-ask').click();assert('questionDraftRetained',find('agency-prompt').value==='Testfrage');
  find('agency-start').click();for(let i=0;i<80&&v.state.analysis.agency.busy;i++)await wait();
  assert('localQuestionCompleted',requests===1&&test.shortcutRuns.items[0]?.status==='complete'&&panel().textContent.includes('Lokale Testantwort'));
  const previous=test.shortcutRuns.items[0];assert('previousAnswerOffByDefault',!v.state.analysis.agency.drafts.ask.includePrevious);find('agency-context-menu').click();await wait();const previousItem=[...document.querySelectorAll('.menu-item')].find(item=>item.textContent.includes('Vorherige Antwort anhängen'));if(previousItem){previousItem.click();await wait();}else {
   if(!app.vault.getConfig('nativeMenus'))throw Error('Context menu did not open.');
   reports.contextMenuUsesNativeMacOS=true;
   const w=require('@electron/remote').getCurrentWindow();w.webContents.sendInputEvent({type:'keyDown',keyCode:'Escape'});w.webContents.sendInputEvent({type:'keyUp',keyCode:'Escape'});
   // Native macOS menu item callbacks are covered at the Menu API boundary in unit tests.
   v.state.analysis.agency.drafts.ask.includePrevious=true;v.update(true);
  }
  const followup=find('agency-prompt');followup.value='Erkläre die Antwort genauer';followup.dispatchEvent(new Event('input',{bubbles:true}));find('agency-start').click();for(let i=0;i<80&&v.state.analysis.agency.busy;i++)await wait();
  assert('previousAnswerAttached',requests===2&&test.shortcutRuns.items[0]?.agency?.previousAnswer?.runId===previous.id&&lastMessages.some(message=>message.content.includes('Lokale Testantwort')));
  const old=await test.shortcutRuns.begin({id:'older',name:'Älterer Testauftrag',label:''},'');old.outputs=[{kind:'text',text:'Ältere Testantwort'}];await test.shortcutRuns.complete(old);v.update(true);
  assert('oneResultVisible',panel().querySelectorAll('.em-agency-answer').length===1&&!panel().textContent.includes('Ältere Testantwort'));
  assert('noHistoryDropdown',!find('agency-history'));find('agency-newer').click();await wait();
  assert('historySelectable',panel().textContent.includes('Ältere Testantwort')&&!panel().textContent.includes('Lokale Testantwort'));
  reports.layouts=[];
  for(const width of [320,390,736])for(const mode of ['ask','ideas']){
   v.contentEl.style.cssText='position:fixed;left:8px;top:8px;width:'+width+'px;height:760px;z-index:99999;background:var(--background-primary)';
   v.state.analysis.agency.task=mode;v.update(true);await wait();
   const composer=panel().querySelector('.em-agency-composer'),body=panel().querySelector('.em-agency-results'),fits=panel().scrollWidth<=panel().clientWidth+1;const modeLabelsFit=[...panel().querySelectorAll('.em-agency-modes > button')].every(button=>button.scrollWidth<=button.clientWidth+1);if(!modeLabelsFit)throw Error('Mode labels overlap at '+width);reports.layouts.push({width,mode,fits,modeLabelsFit,composerBelowResults:composer.getBoundingClientRect().top>=body.getBoundingClientRect().bottom-1});if(!fits)throw Error('Overflow at '+width+' '+mode);
   const bounds=panel().getBoundingClientRect(),w=require('@electron/remote').getCurrentWindow();const screenshot=await w.capturePage({x:Math.round(bounds.x),y:Math.round(bounds.y),width:Math.round(bounds.width),height:Math.min(Math.round(bounds.height),w.getContentBounds().height-Math.round(bounds.y))});require('fs').writeFileSync('/tmp/emergence-agency-'+mode+'-'+width+'.png',screenshot.toPNG());
  }
  if(settings.shortcuts?.length){v.state.analysis.agency.task='ask';v.state.analysis.agency.executor=settings.shortcuts[0].id;v.update(true);await wait();const selected=find('agency-executor');assert('selectedAppleShortcutIcon',selected.querySelectorAll('svg').length>=2);const bounds=panel().getBoundingClientRect(),w=require('@electron/remote').getCurrentWindow(),shot=await w.capturePage({x:Math.round(bounds.x),y:Math.round(bounds.y),width:Math.round(bounds.width),height:Math.min(Math.round(bounds.height),w.getContentBounds().height-Math.round(bounds.y))});require('fs').writeFileSync('/tmp/emergence-agency-shortcut.png',shot.toPNG());}
  assert('nativeDocumentUntouched',main.activePath===saved.source);
  assert('userSettingsUntouched',JSON.stringify(main.settings())===saved.settings);
  assert('userHistoryUntouched',JSON.stringify(plugin.shortcutRuns.snapshot())===saved.history);
  assert('userReviewUntouched',JSON.stringify(main.review.snapshot())===saved.review);
  assert('themeUntouched',app.customCss.styleEl.textContent===saved.theme);
  return reports;
 }finally{unsubscribe?.();test.dispose();v.controller=main;v.state=saved.state;v.contentEl.style.cssText=saved.style;v.switchTab(saved.tab);v.update(true);}
}
evaluate(`(()=>{window.__emAgencyCheck={done:false};(${check.toString()})().then(report=>window.__emAgencyCheck={done:true,report}).catch(error=>window.__emAgencyCheck={done:true,error:error.stack});return true;})()`);
let done=false;
for(let i=0;i<90;i++){
 const result=evaluate('window.__emAgencyCheck');
 if(result.done){done=true;if(result.error)throw Error(result.error);console.log(JSON.stringify(result.report,null,2));break;}
 await new Promise(resolve=>setTimeout(resolve,100));
}
if(!done)throw Error('Agency native check timed out.');
evaluate('delete window.__emAgencyCheck');
