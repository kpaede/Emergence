import {evaluate,reloadPlugin} from './obsidian-cli.mjs';
if(!process.env.EMERGENCE_SKIP_RELOAD)await reloadPlugin({preserveSettingsDraft:true});
async function check(chatOnly){
 const plugin=app.plugins.plugins.emergence,v=await plugin.open('analysis'),main=v.controller;
 if(main.abort||main.applyingIdea)throw Error('A user action is running.');
 const wc=require('@electron/remote').getCurrentWindow().webContents,throttle=wc.getBackgroundThrottling();
 const saved={state:v.state,tab:v.tab,style:v.contentEl.style.cssText,settings:JSON.stringify(main.settings()),history:JSON.stringify(plugin.shortcutRuns.snapshot()),theme:app.customCss.styleEl.textContent,note:app.workspace.activeEditor?.editor?.getValue(),editor:app.workspace.activeEditor?.editor};
 const settings=JSON.parse(saved.settings),test=new main.constructor(app,()=>settings,async()=>{},[],async()=>{}),reports={};let unsubscribe;
 const wait=()=>new Promise(resolve=>setTimeout(resolve,80)),assert=(key,value)=>{reports[key]=!!value;if(!value)throw Error(key);};
 const panel=()=>v.panels.get('analysis'),find=key=>panel().querySelector('[data-em-focus="agency-'+key+'"]');
 try{
  wc.setBackgroundThrottling(false);
  const tab=app.setting.pluginTabs.find(t=>t.id==='emergence');
  const isolated=new tab.constructor(app,plugin),settingEl=document.createElement('div');
  isolated.draft=structuredClone(plugin.settings);delete isolated.draft.geminiApi;
  const dispose=isolated.renderEditor({settingEl},'model');
  try{
   for(const id of ['ollama','codex','gemini-api','antigravity-cli','gemini-cli','claude-cli']){
    const box=settingEl.querySelector('[data-em-disclosure="'+id+'"]');
    assert('provider-'+id,box&&!box.open&&box.querySelector('.setting-item'));
   }
   const api=settingEl.querySelector('[data-em-disclosure="gemini-api"]'),menus=[...api.querySelectorAll('select')].filter(s=>s.querySelector('option[value=free],option[value=gemini-helium],option[value=full]'));
   assert('apiDefaults',menus[0].value==='free'&&menus[1].value==='gemini-3.5-flash-lite'&&menus[2].value==='last'&&api.textContent.includes('500 RPD'));
   menus[1].value='gemini-helium';menus[1].dispatchEvent(new Event('change'));
   assert('apiModelLimits',api.textContent.includes('20 RPD'));
   menus[0].value='paid';menus[0].dispatchEvent(new Event('change'));
   assert('apiPaidLimits',!api.textContent.includes('20 RPD'));
  }finally{dispose();}
  test.shortcutRuns=new plugin.shortcutRuns.constructor(undefined,async()=>{},()=>test.notify());
  v.controller=test;v.state={...JSON.parse(JSON.stringify(saved.state)),analysis:{agency:{task:'ask',executor:'local',drafts:{ask:{text:'Testfrage',context:'note',runOnly:false,webSearch:true,wikipedia:true},ideas:{text:'',context:'prompt',runOnly:false}}}}};
  unsubscribe=test.subscribe(()=>v.update(true));v.switchTab('analysis');v.update(true);await wait();
  if(!chatOnly){
  assert('noResearchChipsInAsk',panel().querySelectorAll('.em-agency-chip').length===1);
  let chip=panel().querySelector('.em-agency-chip'),cross=chip.querySelector('.em-agency-chip-remove');
  assert('removeIconPresent',!!cross.querySelector('svg')&&cross.getAttribute('aria-hidden')==='true');
  const nativeWindow=require('@electron/remote').getCurrentWindow();require('@electron/remote').app.focus({steal:true});nativeWindow.focus();nativeWindow.webContents.focus();for(let attempt=0;attempt<15&&!document.hasFocus();attempt++)await wait();await wait();chip=panel().querySelector('.em-agency-chip');cross=chip.querySelector('.em-agency-chip-remove');chip.focus();if(getComputedStyle(cross).opacity!=='1')throw Error(JSON.stringify({crossOpacity:getComputedStyle(cross).opacity,connected:cross.isConnected,focus:chip.matches(':focus'),active:document.activeElement?.className,docFocus:document.hasFocus()}));reports.removeIconVisibleOnKeyboardFocus=true;chip.click();await wait();assert('contextRemovedInOneClick',v.state.analysis.agency.drafts.ask.context==='prompt'&&!panel().querySelector('.em-agency-chip'));
  const send=find('start'),arrow=send.querySelector('svg'),buttonStyle=getComputedStyle(send),arrowStyle=getComputedStyle(arrow);
  assert('sendArrowUsesButtonForeground',arrowStyle.stroke===buttonStyle.color&&arrowStyle.opacity==='1');
  assert('sendArrowHasVisibleSize',parseFloat(arrowStyle.width)>=18&&parseFloat(arrowStyle.strokeWidth)>=2);
  const rgb=color=>color.match(/[\d.]+/g).slice(0,3).map(Number),luminance=color=>rgb(color).map(x=>{x/=255;return x<=0.04045?x/12.92:((x+0.055)/1.055)**2.4;}).reduce((sum,x,i)=>sum+x*[0.2126,0.7152,0.0722][i],0),light=luminance(buttonStyle.color),dark=luminance(buttonStyle.backgroundColor),contrast=(Math.max(light,dark)+0.05)/(Math.min(light,dark)+0.05);
  reports.sendArrowContrast=Math.round(contrast*100)/100;assert('sendArrowContrastPasses',contrast>=3);
  const source='Agency scroll test.md',fields=['Überbau','Unterbau','Reibung'];
  settings.profiles[0].outputs=[{id:'relations',enabled:true,kind:'relations',allowedEdgeTypes:[],eligibleNodeTypes:[],targetProperty:'',writeMode:'review',minEvidence:'medium'}];settings.activeProfile=settings.profiles[0].id;
  test.activePath=source;Object.defineProperty(test,'analysisFields',{get:()=>fields});
  test.graph.snapshot={version:1,builtAt:1,nodes:[{id:source,title:'Scrolltest',aliases:[],tags:[],type:'md',exists:true,mtime:1,size:1}],edges:[],fields,groups:[],rules:Object.fromEntries(fields.map(field=>[field,{label:field,description:'Test-Zielfeld',class:'taxonomic',hierarchical:false,acyclic:false,transitive:false,symmetric:false,inverse:'',direction:'forward',allowSelf:false,writable:true,targetProperty:field,eligibleNodeTypes:[],provenance:'user'}])),partial:false,diagnostics:[],unresolved:[]};
  const analysis={id:'agency-scroll-check',source,sourceVersion:'test',associative:true,fields,suggestions:Array.from({length:100},(_,i)=>({id:'concept-'+i,analysisId:'agency-scroll-check',source,sourceVersion:'test',operation:'add',target:'Testbegriff '+(i+1)+'.md',targetKind:'unresolved',field:'',property:'',value:'[[Testbegriff '+(i+1)+']]',reason:'Test',evidence:'Scrolltest',evidenceSource:'title',contract:'breadcrumbs-v2',confidence:'high',status:'pending',outputId:'relations'})),candidates:[],artifacts:[],completed:1,total:1,status:'complete',errors:[]};
  const run=await test.shortcutRuns.begin({id:'scroll-check',name:'Long idea list',label:''},source);run.agency={task:'ideas',executor:'local',prompt:'',context:'prompt',runOnly:false,review:{analysis,applied:[]}};await test.shortcutRuns.complete(run);test.review.restore(run.agency.review);
  v.state.analysis.agency.task='ideas';v.state.analysis.agency.displayed={ideas:run.id};test.agencySelectedRun=run.id;
  const assignments=[];test.applyIdea=async(id,field)=>{assignments.push({id,field});};
  reports.widths=[];
  for(const width of [320,390,736]){
   v.contentEl.style.cssText='position:fixed;left:8px;top:8px;width:'+width+'px;height:680px;z-index:99999;background:var(--background-primary)';v.update(true);await wait();
   const body=panel().querySelector('.em-agency-result-body'),dock=panel().querySelector('.em-agency-idea-targets'),before=dock.getBoundingClientRect();
   body.scrollTop=body.scrollHeight;await wait();const after=dock.getBoundingClientRect(),listRect=body.getBoundingClientRect();
   assert('targetsOutsideScrollAt'+width,!body.contains(dock)&&before.bottom<=listRect.top+1);assert('targetsStayPutAt'+width,Math.abs(before.top-after.top)<1&&Math.abs(before.bottom-after.bottom)<1);if(!(body.scrollTop>500&&body.clientHeight>100))throw Error(JSON.stringify({width,top:body.scrollTop,height:body.clientHeight,scrollHeight:body.scrollHeight,rows:body.querySelectorAll('.em-idea-row').length,connected:body.isConnected,panelHeight:panel().clientHeight,dockHeight:dock.clientHeight,parts:[...panel().children].map(el=>({cls:el.className,height:el.getBoundingClientRect().height,text:el.classList.contains('em-agency-feedback')?el.textContent:undefined})),resultParts:[...body.parentElement.children].map(el=>({cls:el.className,height:el.getBoundingClientRect().height}))}));reports['longListScrollsAt'+width]=true;assert('widthFitsAt'+width,panel().scrollWidth<=panel().clientWidth+1);
   const last=body.querySelector('.em-idea-row:last-child .em-term-handle'),target=dock.querySelector('[data-idea-field="Überbau"]');
   const transfer=new DataTransfer();last.dispatchEvent(new DragEvent('dragstart',{bubbles:true,dataTransfer:transfer}));target.dispatchEvent(new DragEvent('dragover',{bubbles:true,cancelable:true,dataTransfer:transfer}));target.dispatchEvent(new DragEvent('drop',{bubbles:true,cancelable:true,dataTransfer:transfer}));last.dispatchEvent(new DragEvent('dragend',{bubbles:true,dataTransfer:transfer}));await wait();
   assert('canDropLastConceptAt'+width,assignments.at(-1)?.id==='concept-99'&&assignments.at(-1)?.field==='Überbau');reports.widths.push({width,targetsFixed:true,lastConceptDroppable:true});
  }
  }
  v.state.analysis.agency.task='ask';v.state.analysis.agency.executor='local';
  v.update(true);await wait();
  assert('noConversationPicker',!panel().querySelector('.em-agency-chat-picker'));
  const chatId=v.state.analysis.agency.chat?.id;
  assert('newConversationStarted',chatId);
  for(let n=0;n<6;n++){
   const message=await test.shortcutRuns.begin({id:'local',name:'Test',label:''},'');
   message.agency={task:'ask',executor:'local',prompt:'Message '+n,chatId,context:'prompt',runOnly:false};
   message.outputs.push({kind:'text',text:'Antwort '.repeat(130)});
   await test.shortcutRuns.complete(message);
  }
  for(const width of [320,736]){
   v.contentEl.style.cssText='position:fixed;left:8px;top:8px;width:'+width+'px;height:680px;z-index:99999;background:var(--background-primary)';v.update(true);await wait();
   const body=panel().querySelector('.em-agency-result-body');
   assert('conversationAt'+width,body.querySelectorAll('.em-agency-turn').length===6&&find('older')&&find('newer'));
   assert('chatWidthAt'+width,panel().scrollWidth<=panel().clientWidth+1);
   body.scrollTop=150;await wait();v.update(true);await wait();
   const after=panel().querySelector('.em-agency-result-body');
   if(Math.abs(after.scrollTop-150)>=2)throw Error(JSON.stringify({width,top:after.scrollTop,stored:v.state.analysis.agency.resultScroll?.[after.dataset.emRunId],height:after.clientHeight,total:after.scrollHeight}));
   reports['chatScrollAt'+width]=true;
  }
  find('newer').click();await wait();
  assert('newEmptyFeed',!panel().querySelector('.em-agency-turn')&&find('newer').disabled);
  find('older').click();await wait();
  assert('restorePreviousFeed',panel().querySelectorAll('.em-agency-turn').length===6);
  assert('nativeDocumentUntouched',saved.editor?.getValue()===saved.note);assert('userSettingsUntouched',JSON.stringify(main.settings())===saved.settings);assert('userHistoryUntouched',JSON.stringify(plugin.shortcutRuns.snapshot())===saved.history);assert('themeUntouched',app.customCss.styleEl.textContent===saved.theme);
  return reports;
 }finally{wc.setBackgroundThrottling(throttle);await v.answerEditors?.flush();unsubscribe?.();v.answerEditors?.park();test.dispose();v.controller=main;v.state=saved.state;v.contentEl.style.cssText=saved.style;v.switchTab(saved.tab);v.update(true);}
}
evaluate(`(()=>{window.__emAgencyControls={done:false};(${check.toString()})(${process.argv.includes('--chat-only')}).then(report=>window.__emAgencyControls={done:true,report}).catch(error=>window.__emAgencyControls={done:true,error:error.stack});return true;})()`);
let done=false;for(let i=0;i<100;i++){const value=evaluate('window.__emAgencyControls');if(value.done){done=true;if(value.error)throw Error(value.error);console.log(JSON.stringify(value.report,null,2));break;}await new Promise(resolve=>setTimeout(resolve,100));}if(!done)throw Error('Agency controls check timed out.');evaluate('delete window.__emAgencyControls');
