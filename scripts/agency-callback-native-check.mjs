import {execFileSync} from 'node:child_process';
import {evaluate} from './obsidian-cli.mjs';
const poll=expression=>{
 for(let i=0;i<80;i++){const value=evaluate(expression);if(value?.done){if(value.error)throw Error(value.error);return value;}}
 throw Error('Agency callback check timed out.');
};
let id;
try{
 evaluate(`(()=>{const p=app.plugins.plugins.emergence,v=app.workspace.getLeavesOfType('emergence-workspace')[0].view;if(p.controller.abort||p.controller.applyingIdea)throw Error('A user action is running.');if(p.shortcutRuns.items.length>=20)throw Error('History is full; callback test would evict a user result.');
  window.__emAgencyCallbackSaved={state:v.state,tab:v.tab,selected:p.controller.agencySelectedRun,history:JSON.stringify(p.shortcutRuns.snapshot())};window.__emAgencyCallback={done:false};
  p.shortcutRuns.begin({id:'native-callback-check',name:'Agency local callback check',label:''},'').then(async run=>{
   window.__emAgencyCallback.id=run.id;run.agency={task:'ask',executor:'native-callback-check',prompt:'Local callback check',context:'prompt',runOnly:false};await p.shortcutRuns.running(run);
   v.state=JSON.parse(JSON.stringify(v.state));p.controller.agencySelectedRun=run.id;v.switchTab('analysis');v.state.analysis.agency.task='ask';v.state.analysis.agency.selectedRun=run.id;(v.state.analysis.agency.displayed??={}).ask=run.id;v.update(true);
   window.__emAgencyCallback={done:true,id:run.id,callbacks:p.shortcutRuns.callbacks(run,app.vault.getName())};
  }).catch(error=>window.__emAgencyCallback={...window.__emAgencyCallback,done:true,error:String(error)});return true;})()`);
 const ready=poll('window.__emAgencyCallback');id=ready.id;
 const png='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Y9ZlW8AAAAASUVORK5CYII=';
 const response=JSON.stringify({schema:'emergence.shortcut-result.v1',text:'Local partial callback received',images:[{name:'Local preview.png',dataUrl:png}]});
 execFileSync('/usr/bin/open',['-g',ready.callbacks.partial+'&seq=1&result='+encodeURIComponent(response)]);
 poll(`(()=>{const run=app.plugins.plugins.emergence.shortcutRuns.items.find(r=>r.id===${JSON.stringify(id)});return {done:run?.status==='partial',error:run?.status==='error'?run.error:undefined};})()`);
 const report=evaluate(`(()=>{const p=app.workspace.getLeavesOfType('emergence-workspace')[0].view.panels.get('analysis');return {
  partialVisible:p.textContent.includes('Teilantwort eingetroffen'),textVisible:p.textContent.includes('Local partial callback received'),imageVisible:!!p.querySelector('.em-shortcut-output img'),
  noTextActionButtons:![...p.querySelectorAll('button')].some(b=>['Antwort kopieren','Als Notiz speichern','Ergebnis entfernen'].includes(b.textContent)),saveImageAvailable:!!p.querySelector('button[aria-label="Bild speichern"]'),
  oneSelectedResult:p.querySelectorAll('.em-agency-results').length===1,noIntermediateWindow:!document.querySelector('.em-shortcut-modal')};})()`);
 if(Object.values(report).some(value=>!value))throw Error(JSON.stringify(report));
 execFileSync('/usr/bin/open',['-g',ready.callbacks.success+'&seq=2&result='+encodeURIComponent('Final local callback received')]);
 poll(`(()=>{const run=app.plugins.plugins.emergence.shortcutRuns.items.find(r=>r.id===${JSON.stringify(id)});return {done:run?.status==='complete',error:run?.status==='error'?run.error:undefined};})()`);
 console.log(JSON.stringify({nativeProtocolRoundtrip:true,finalReceived:true,...report},null,2));
}finally{
 id??=evaluate('window.__emAgencyCallback?.id');
 if(id){
  evaluate(`(()=>{window.__emAgencyCallback={done:false};app.plugins.plugins.emergence.shortcutRuns.remove(${JSON.stringify(id)}).then(()=>window.__emAgencyCallback={done:true}).catch(error=>window.__emAgencyCallback={done:true,error:String(error)});return true;})()`);poll('window.__emAgencyCallback');
 }
 const restored=evaluate(`(()=>{const saved=window.__emAgencyCallbackSaved,v=app.workspace.getLeavesOfType('emergence-workspace')[0].view;
  if(saved){app.plugins.plugins.emergence.controller.agencySelectedRun=saved.selected;v.state=saved.state;v.switchTab(saved.tab);v.update(true);}const restored=!saved||saved.history===JSON.stringify(app.plugins.plugins.emergence.shortcutRuns.snapshot());delete window.__emAgencyCallbackSaved;delete window.__emAgencyCallback;return restored;})()`);
 if(!restored)throw Error('User history changed during callback check.');
}
