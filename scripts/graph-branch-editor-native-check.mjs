import {evaluate} from './obsidian-cli.mjs';

// Exercise the real plugin tab against an isolated draft. Never persist test
// settings, open the settings window or touch the working note.
async function check(testId){
 const plugin=app.plugins.plugins.emergence,qa=app.plugins.plugins[testId];
 const live=app.setting.pluginTabs.find(t=>t.id==='emergence');
 const Tab=qa?.tab??live.constructor,saved=JSON.stringify(plugin.settings),draft=live.draft;
 const fake=Object.create(qa??plugin),graph=qa?.fixture()??plugin.controller.graph.snapshot;
 let saves=0;
 fake.settings=qa?.defaults()??JSON.parse(saved);
 fake.settings.synopsis={};delete fake.settings.graphStructure;
 fake.controller={app,graph:{snapshot:graph},writer:{invalidate(){}},notify(){},invalidateAssignments(){}};
 fake.saveSettings=async()=>{saves++;};fake.workspaces={views:()=>[]};
 const tab=new Tab(app,fake),shell=document.body.createDiv({cls:'vertical-tab-content'}),el=shell.createDiv();
 shell.style.cssText='position:fixed;left:-4100px;top:0;width:720px;height:740px;overflow:auto';
 const ctrl=k=>el.querySelector('[data-graph-control="'+k+'"]'),pick=k=>el.querySelector('[data-graph-edit="'+k+'"]');
 const change=(x,val,type='change')=>{x.value=val;x.dispatchEvent(new Event(type,{bubbles:true}));};
 const wait=ms=>new Promise(r=>setTimeout(r,ms)),checks=[];
 const assert=(ok,key)=>{if(!ok)throw Error(key);checks.push(key);};
 let cleanup;
 try{
  cleanup=tab.renderEditor({settingEl:el},'graph');
  assert(!tab.dirty&&!saves&&!!pick('broader'),'Read-only initialization');
  for(const width of [280,328,720]){
   shell.style.width=width+'px';await wait(40);
   assert(el.scrollWidth<=el.clientWidth+1&&el.querySelectorAll('.em-g-map [data-graph-drop]').length===4,'Spatial layout at '+width);
  }
  change(ctrl('depth'),'all');change(ctrl('depth'),'1');
  ctrl('resume').click();assert(ctrl('depth').value==='all','Pause and resume unlimited depth');
  pick('similar').click();change(ctrl('position'),'right');
  ctrl('up').click();assert(tab.draft.synopsis.placements.similar.order===0,'Move and reorder');
  pick('similar').dispatchEvent(new KeyboardEvent('keydown',{altKey:true,key:'ArrowDown',bubbles:true}));
  assert(tab.draft.synopsis.placements.similar.order===1,'Keyboard reorder');
  pick('similar').closest('.em-g-row').dispatchEvent(new DragEvent('dragstart',{bubbles:true,dataTransfer:new DataTransfer()}));
  el.querySelector('[data-graph-drop=bottom]').dispatchEvent(new DragEvent('drop',{bubbles:true,cancelable:true}));
  assert(tab.draft.synopsis.placements.similar.position==='bottom','Drag to actual direction');
  for(const id of ['links','literature','backlinks','tags']){
   pick(id).click();assert(!!ctrl('depth')===['links','literature'].includes(id),'Applicable controls for '+id);
  }
  ctrl('visible').click();change(ctrl('tag-roots'),'#Test, #Foo','input');
  pick('backlinks').click();ctrl('hide-duplicates').click();ctrl('hide-companion').click();
  change(ctrl('add-kind'),'markdown');ctrl('add-area').click();
  const id=tab.draft.synopsis.custom[0],input=ctrl('label');
  change(input,'QA Heading','input');change(ctrl('content'),'**Test-Markdown**','input');
  assert(pick(id).textContent==='QA Heading'&&input===ctrl('label')&&!ctrl('position')&&!ctrl('depth'),'Stable input and list-only placement');
  el.querySelector('.em-g-sample').open=true;await wait(120);
  assert(!el.querySelector('.em-g-embed')&&!el.querySelector('.em-graph-settings-canvas').textContent.includes('Test-Markdown')&&el.querySelector('.em-syn-focus'),'Synthetic preview only');
  ctrl('visible').click();assert(!!pick(id).closest('[data-graph-drop=hidden]'),'Hidden group retained');
  ctrl('visible').click();await tab.save();
  assert(saves===1&&!tab.dirty&&fake.settings.synopsis.sources[id].text==='**Test-Markdown**'&&fake.settings.synopsis.hideDuplicateBacklinks&&fake.settings.synopsis.showTags,'Save isolated draft');
  ctrl('reset').click();assert(pick(id).textContent==='Markdown','Presentation reset keeps content');
  [...tab.mounts][0].discardButton.click();assert(pick(id).textContent==='QA Heading','Discard');
  pick(id).click();ctrl('remove-area').click();assert(!pick(id),'Delete only custom group');
  assert(saved===JSON.stringify(plugin.settings)&&draft===live.draft,'Original settings and draft untouched');
 }finally{cleanup?.();shell.remove();}
 return checks;
}
evaluate(`(()=>{window.__emGraphBranchCheck={done:false};(${check.toString()})(${JSON.stringify(process.env.EMERGENCE_TEST_PLUGIN??'')}).then(report=>window.__emGraphBranchCheck={done:true,report},error=>window.__emGraphBranchCheck={done:true,failure:String(error.stack??error)});return true;})()`);
let result;
for(let i=0;i<60;i++){result=evaluate('window.__emGraphBranchCheck');if(result.done)break;await new Promise(resolve=>setTimeout(resolve,100));}
console.log(JSON.stringify(result,null,2));
if(!result?.done||result.failure)process.exitCode=1;else evaluate('delete window.__emGraphBranchCheck');
