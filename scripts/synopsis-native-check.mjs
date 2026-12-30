import {buildSync} from 'esbuild';
import {mkdtempSync,writeFileSync,readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {evaluate,command} from './obsidian-cli.mjs';
const layoutOnly=process.argv.includes('--layout-only');
const out=mkdtempSync('/tmp/emergence-synopsis-');
buildSync({entryPoints:['tests/synopsis-fixture.ts'],bundle:true,platform:'node',format:'cjs',outfile:resolve(out,'fixture.cjs')});
const source=evaluate('app.plugins.plugins.emergence.controller.activePath');
const vaultRoot=command('vault',['info=path']);
const hash=()=>createHash('sha256').update(readFileSync(resolve(vaultRoot,source))).digest('hex'),before=layoutOnly?undefined:hash();
const code=String.raw`(()=>{
 const v=app.workspace.getLeavesOfType('emergence-graph')[0]?.view,p=v?.graphPanel;
 const controller=v?.controller??app.plugins.plugins.emergence.controller;
 const Renderer=LAYOUT_ONLY&&app.plugins.plugins[TEST_PLUGIN]?.renderer||p?.semantic.constructor;
 if(!Renderer)throw Error('Open the Emergence graph to test its renderer.');
 const w=require('@electron/remote').getCurrentWindow(),wc=w.webContents;
 const previous={body:document.body.className,bg:wc.getBackgroundThrottling(),tab:v?.tab,focus:p?.focusPath,follow:p?.follow,explore:p?.explore,synopsis:JSON.stringify(controller.settings().synopsis),active:controller.activePath,settings:JSON.stringify(controller.settings())};
 const state=window.__emSynCheck={done:false,report:{cases:[],screenshots:[],errors:[],unhandledRejections:[]},previous};
 const error=e=>state.report.errors.push(String(e.error??e.message));const rejection=e=>state.report.unhandledRejections.push(String(e.reason?.stack??e.reason));window.addEventListener('error',error);window.addEventListener('unhandledrejection',rejection);wc.setBackgroundThrottling(false);
 const pause=()=>new Promise(r=>window.setTimeout(r,50));
 const waitFor=async(check)=>{for(let i=0;i<100;i++){if(check())return true;await pause();}return false;};
 const assert=(ok,message)=>{if(!ok)throw new Error(message);};
 let panel,wrap;
 const cleanup=()=>{panel?.destroy();wrap?.remove();panel=wrap=undefined;};
 const screenshot=async(name,root)=>{wc.invalidate();await pause();const r=root.getBoundingClientRect();const shot=await w.capturePage({x:Math.round(r.x),y:Math.round(r.y),width:Math.round(r.width),height:Math.min(Math.round(r.height),w.getContentBounds().height-20)});require('fs').writeFileSync(OUT+'/'+name,shot.toPNG());state.report.screenshots.push(name);};
 (async()=>{
  const stress=require(OUT+'/fixture.cjs').synopsisFixture();
  for(const theme of ['light','dark'])for(const width of [280,328,500])for(const scale of [1,2]){
   const fixture=structuredClone(stress);
   if(width===500){
    fixture.nodes.find(n=>n.id==='Dekonstruktion.md').title='Ästhetik';
    fixture.edges=fixture.edges.filter(e=>e.source!=='Dekonstruktion.md'||!['Literaturtheorie.md','Texttheorie.md'].includes(e.target));
    for(const [field,titles] of [['Ähnlichkeit',['Awe und Wonder','Erhabenheit','Kunst','Urteil']],['Reibung',['Kritik']],['Unterbau',['Schönheit','Farbe','Klang']]]){
     for(const title of titles){
      const id=title+'.md';
      fixture.nodes.push({...fixture.nodes[0],id,title,exists:title!=='Klang'});
      fixture.edges.push({...fixture.edges[0],id,field,target:id});
     }
    }
   }
   cleanup();document.body.removeClass('theme-light','theme-dark');document.body.addClass('theme-'+theme);
   wrap=document.body.createDiv({cls:'em-workspace'});wrap.style.cssText='position:fixed;top:10px;left:10px;width:'+width+'px;height:800px;z-index:99999;background:var(--background-primary)';
   const host=wrap.createDiv(),settings=JSON.parse(JSON.stringify(controller.settings()));delete settings.graphStructure;delete settings.synopsis;
   const clicks=[];panel=new Renderer(host,()=>settings,{activate:(note,event)=>clicks.push({id:note.id,button:event.button}),inspect:()=>{},backlinks:()=>['Spur.md','Aporie.md','Kunst.md']},()=>{},undefined,{ready:()=>true,move:()=>{}});
   panel.render(fixture,'Dekonstruktion.md');if(scale===2)host.style.fontSize=(parseFloat(getComputedStyle(host).fontSize)*2)+'px';
   assert(await waitFor(()=>getComputedStyle(host).getPropertyValue('--em-syn-inset').trim()==='12px'),'Synopsis stylesheet not loaded');
   await pause();panel.geometry.draw();
   const notes=[...host.querySelectorAll('a.em-syn-note')],existing=notes.filter(n=>!n.hasClass('is-unresolved')),missing=notes.filter(n=>n.hasClass('is-unresolved'));
   const typography=n=>{const s=getComputedStyle(n);return [s.fontFamily,s.fontSize,s.fontWeight,s.fontStyle,s.lineHeight].join('|');},canonical=typography(existing[0]),color=getComputedStyle(existing[0]).color;
   const rect=host.getBoundingClientRect(),focus=host.querySelector('.em-syn-focus'),f=focus.getBoundingClientRect();
   const groups=[...host.querySelectorAll('section[data-syn-relation]')],counts=Object.fromEntries(groups.map(g=>[g.dataset.synRelation,Number(g.querySelector('.em-syn-count').textContent)]));
   const geometries=panel.geometry.last,base=host.querySelector('.em-syn-diagram').getBoundingClientRect();
   let crossings=0;for(const note of [...notes,...host.querySelectorAll(".em-syn-head")]){const range=document.createRange();range.selectNodeContents(note);for(const r of note.matches('.em-syn-head')?[note.getBoundingClientRect()]:range.getClientRects())for(const s of geometries.segments){
    const left=r.left-base.left+1,right=r.right-base.left-1,top=r.top-base.top+1,bottom=r.bottom-base.top-1;
    if(s.y1===s.y2&&s.y1>top&&s.y1<bottom&&Math.max(s.x1,s.x2)>left&&Math.min(s.x1,s.x2)<right)crossings++;
    if(s.x1===s.x2&&s.x1>left&&s.x1<right&&Math.max(s.y1,s.y2)>top&&Math.min(s.y1,s.y2)<bottom)crossings++;
   }}
   const endpointConnected=geometries.endpoints.every(pt=>geometries.segments.some(s=>Math.abs(s.y1-s.y2)<0.1?Math.abs(s.y1-pt.y)<=0.6&&pt.x>=Math.min(s.x1,s.x2)-0.6&&pt.x<=Math.max(s.x1,s.x2)+0.6:Math.abs(s.x1-pt.x)<=0.6&&pt.y>=Math.min(s.y1,s.y2)-0.6&&pt.y<=Math.max(s.y1,s.y2)+0.6));
   const svgStyles=[...host.querySelectorAll('.em-syn-edges path')].map(path=>{const s=getComputedStyle(path);return [s.stroke,s.strokeWidth,s.strokeDasharray].join('|');});
   const box=selector=>host.querySelector(selector).getBoundingClientRect();
   const leftHead=box('.em-syn-similar .em-syn-head'),rightHead=box('.em-syn-friction .em-syn-head');
   const leftList=box('.em-syn-similar ul'),rightList=box('.em-syn-friction ul');
   const near=(a,b)=>Math.abs(a-b)<0.6;
   const axis=(leftHead.top+leftHead.bottom)/2,inline=host.querySelector('.em-syn-middle').classList.contains('is-inline');
   const center=(f.left+f.right)/2-base.left,head=box('.em-syn-narrower .em-syn-head'),endpoint=geometries.endpoints.find(e=>e.kind==='narrower');
   const beside=head.right-base.left+4<center-4,stop=head.top-base.top+(beside?head.height/2:-8);
   assert(endpoint.x<center&&geometries.segments.some(s=>near(s.x1,endpoint.x)&&near(s.x2,center)&&near(s.y1,stop)&&near(s.y2,stop)),'Missing left turn to bottom heading');
   assert(beside?near(endpoint.x,head.right-base.left+4):near(endpoint.y,head.top-base.top-2),'Bottom endpoint misses heading');
   assert(geometries.segments.some(s=>near(s.x1,center)&&near(s.x2,center)&&near(s.y1,f.bottom-base.top)&&near(s.y2,stop)),'Missing central axis '+JSON.stringify({center,stop,focusBottom:f.bottom-base.top,segments:geometries.segments}));
   assert(geometries.segments.every(s=>s.y2<=endpoint.y+0.6&&s.x1>=0&&s.x2<=base.width),'Axis outside core');
   assert(geometries.endpoints.filter(pt=>pt.note).length===(width===500?2:4),'Individual direct edges');
   for(const [kind,x] of [['similar',leftHead.right+4],['friction',rightHead.left-4]]){
    assert(geometries.endpoints.some(pt=>pt.kind===kind&&near(pt.y,axis-base.top)&&near(pt.x,x-base.left)),'Heading connection '+kind);
   }
   assert(inline?near(axis,(f.top+f.bottom)/2)&&leftHead.right+11.9<=f.left&&rightHead.left-11.9>=f.right:axis>f.bottom,'Side placement');
   if(width===500&&scale===1)assert(inline&&near(f.height,parseFloat(getComputedStyle(focus).lineHeight)+12),'Reference focus should fit');
   assert(near(leftList.top,rightList.top)&&near(box('.em-syn-narrower').top-Math.max(leftList.bottom,rightList.bottom),16),'Side rhythm');
   for(const list of host.querySelectorAll('.em-syn-flow,.em-syn-parents')){
    assert(near(list.getBoundingClientRect().top-list.previousElementSibling.getBoundingClientRect().bottom,7),'Heading gap');
    for(const item of list.children)if(list.matches('.em-syn-flow')){
     const same=item.previousElementSibling&&near(item.getBoundingClientRect().top,item.previousElementSibling.getBoundingClientRect().top);
     assert((getComputedStyle(item,'::before').content==='"·"')===!!same,'Misplaced separator');
    }
   }
   const result={inline,headersAligned:near(axis,(rightHead.top+rightHead.bottom)/2),theme,width,scale,renderedNotes:notes.length,counts,horizontalOverflow:host.scrollWidth>host.clientWidth+1,allTitlesPresent:notes.every(n=>n.textContent&&!n.textContent.includes('…')),uniformTypography:notes.every(n=>focus.contains(n)?Math.abs(parseFloat(getComputedStyle(n).fontSize)/parseFloat(getComputedStyle(host).fontSize)-4/3)<0.01:typography(n)===canonical),uniformExistingColor:existing.every(n=>getComputedStyle(n).color===color),distinctMissing:missing.length>0&&missing.every(n=>getComputedStyle(n).color!==color&&getComputedStyle(n).opacity==='1'),plainLinks:notes.every(n=>n.matches(':hover,:focus-visible')||getComputedStyle(n).textDecorationLine==='none'),focusCentered:Math.abs((f.left+f.width/2)-(rect.left+host.clientWidth/2))<2,oneFocus:host.querySelectorAll('.em-syn-focus').length===1,parentsLeftAligned:host.querySelectorAll('.em-syn-parent-path').length===(width===500?2:4),correctSides:host.querySelector('.em-syn-similar').getBoundingClientRect().left<host.querySelector('.em-syn-friction').getBoundingClientRect().left,orthogonal:geometries.segments.every(s=>s.x1===s.x2||s.y1===s.y2),lineStyleUniform:new Set(svgStyles).size===1,endpointConnected,crossings,depths:[...host.querySelectorAll('.em-graph-depth-caption')].map(el=>el.textContent),realHrefs:notes.every(n=>n.getAttribute('href')&&n.getAttribute('href')!=='#'),addKinds:[...host.querySelectorAll('[data-syn-add]')].map(b=>b.dataset.synAdd),allGroupsVisible:groups.length===7&&groups.every(g=>getComputedStyle(g).display!=='none')};
   state.report.cases.push(result);
   if(crossings)await screenshot("collision.png",wrap);
   assert(result.headersAligned&&!result.horizontalOverflow&&result.allTitlesPresent&&result.uniformTypography&&result.uniformExistingColor&&result.distinctMissing&&result.plainLinks&&result.focusCentered&&result.oneFocus&&result.parentsLeftAligned&&result.correctSides&&result.orthogonal&&result.lineStyleUniform&&result.endpointConnected&&result.crossings===0&&result.realHrefs&&result.allGroupsVisible,'Layout failed '+theme+' '+width+' '+scale+': '+JSON.stringify(result));
   assert(result.addKinds.length===5&&!result.addKinds.includes('literature')&&!result.addKinds.includes('links'),'Plus-Aktionen falsch zugeordnet');
   assert(JSON.stringify(Object.values(counts))===JSON.stringify(width===500?[2,12,7,15,4,48,74]:[4,8,6,12,4,48,74]),'Stress counts incomplete');
   if(scale===1){host.scrollTop=0;await screenshot('synopse-'+theme+'-'+width+'-oben.png',wrap);host.scrollTop=host.querySelector('.em-syn-literature').offsetTop-8;await screenshot('synopse-'+theme+'-'+width+'-literatur.png',wrap);host.scrollTop=host.scrollHeight;await screenshot('synopse-'+theme+'-'+width+'-verweise.png',wrap);}
   notes.find(n=>n.textContent==='Ästhetik').click();assert(clicks.length===1&&clicks[0].id==='Ästhetik.md','Internal link callback failed');
   const reference=host.querySelector('a.em-syn-note');reference.focus({preventScroll:true});assert(document.activeElement===reference,'Link is not keyboard focusable');
   assert(!host.querySelector('select')&&host.querySelectorAll('.em-graph-depth-caption').length===1&&host.querySelector('.em-syn-broader .em-graph-depth-caption').textContent==='3','Unexpected level control or caption');
   settings.synopsis={depths:{narrower:2,similar:3},depthEnabled:{narrower:true,similar:false}};
   panel.render(fixture,'Dekonstruktion.md');
   assert(!host.querySelector('.em-syn-similar .em-graph-depth-caption,.em-syn-similar .em-syn-nested')&&host.querySelector('.em-syn-narrower .em-graph-depth-caption').textContent==='2','Depth states leaked');
   panel.geometry.draw();assert(host.querySelector('[data-syn-list="narrower"] .em-syn-nested'),'Depth 2 did not expand');
   for(const child of host.querySelectorAll('[data-syn-parent]')){
    const parent=document.getElementById(child.dataset.synParent);
    assert(parent&&parent.closest('li')===child.closest('.em-syn-nested').parentElement,'Wrong predecessor');
   }
   if(width===280&&scale===2){
    const deep=JSON.parse(JSON.stringify(fixture));deep.version++;
    let previous='Différance.md';for(let i=0;i<24;i++){const id='sehr/tiefer/Pfad/Stufe '+i+'.md';deep.nodes.push({id,title:'Tiefere Notiz '+i+' – Unicode αλήθεια und langer Begriff',aliases:[],tags:[],type:'md',exists:i%3!==0,mtime:0,size:0});deep.edges.push({id:'deep-'+i,source:previous,target:id,field:'Unterbau',layer:'breadcrumbs',explicit:true,provenance:'synthetic',occurrences:[]});previous=id;}
    deep.edges.push({id:'self',source:'Dekonstruktion.md',target:'Dekonstruktion.md',field:'Überbau',layer:'breadcrumbs',explicit:true,provenance:'synthetic',occurrences:[]},{id:'cycle',source:'Philosophie.md',target:'Dekonstruktion.md',field:'Überbau',layer:'breadcrumbs',explicit:true,provenance:'synthetic',occurrences:[]});
    settings.synopsis.depthEnabled={};settings.synopsis.depths=Object.fromEntries(['broader','narrower','similar','friction','examples','literature','links'].map(r=>[r,'all']));
    const started=performance.now();panel.render(deep,'Dekonstruktion.md');await pause();panel.geometry.draw();
    const all=[...host.querySelectorAll('a.em-syn-note')],base=host.querySelector('.em-syn-diagram').getBoundingClientRect();let crossings=0;
    for(const note of all){const range=document.createRange();range.selectNodeContents(note);for(const r of range.getClientRects())for(const seg of panel.geometry.last.segments){const l=r.left-base.left+1,rr=r.right-base.left-1,t=r.top-base.top+1,b=r.bottom-base.top-1;if(seg.y1===seg.y2&&seg.y1>t&&seg.y1<b&&Math.max(seg.x1,seg.x2)>l&&Math.min(seg.x1,seg.x2)<rr)crossings++;if(seg.x1===seg.x2&&seg.x1>l&&seg.x1<rr&&Math.max(seg.y1,seg.y2)>t&&Math.min(seg.y1,seg.y2)<b)crossings++;}}
    const check={theme,deepNotes:all.filter(n=>n.dataset.emNote.startsWith('sehr/tiefer/')).length,horizontalOverflow:host.scrollWidth>host.clientWidth+1,crossings,elapsedMs:Math.round(performance.now()-started)};
    (state.report.deepCases??=[]).push(check);assert(check.deepNotes===24&&!check.horizontalOverflow&&crossings===0,'Deep paths/cycles failed: '+JSON.stringify(check));
   }

  }
  cleanup();document.body.className=previous.body;
  if(LAYOUT_ONLY){assert(!state.report.errors.length,'Runtime JavaScript error');return;}
  // Actual Obsidian editor navigation, followed by restoration of the original editor state.
  p.follow=true;p.focus(previous.active);p.explore=false;p.exploreBox.checked=false;
  const main=app.workspace.getMostRecentLeaf(app.workspace.rootSplit),originalFile=main.view.file,editorState=main.view.getEphemeralState?.();
  const target=[...p.semantic.model.neighbors(previous.active,'broader')].find(id=>p.semantic.model.notes.get(id).exists)??previous.active;
  state.report.navigationTarget=target===previous.active?'current-note':'direct-parent';
  const link=[...p.semanticHost.querySelectorAll('a.em-syn-note')].find(a=>a.dataset.emNote===target);const clickStart=performance.now();link.click();
  state.report.immediateFocus=p.semanticHost.querySelector('.em-syn-focus a')?.dataset.emNote===target;
  state.report.clickToPanelMs=Math.round(performance.now()-clickStart);
  assert(state.report.immediateFocus,'Graph waited for the editor read');
  await waitFor(()=>main.view.file?.path===target&&p.focusPath===target);
  state.report.navigation={normalClickOpenedMain:main.view.file?.path===target,sidebarPreserved:v.leaf.getRoot()===app.workspace.rightSplit,followsNote:p.focusPath===target};
  assert(Object.values(state.report.navigation).every(Boolean),'Actual note navigation failed');
  await main.openFile(originalFile,{active:true,eState:editorState});await pause();
  p.exploreBox.checked=true;p.exploreBox.dispatchEvent(new Event('change'));const exploreLink=[...p.semanticHost.querySelectorAll('a.em-syn-note')].find(a=>a.dataset.emNote===target);exploreLink.click();await pause();
  state.report.explore={mainUnchanged:main.view.file?.path===originalFile.path,sourceUnchanged:v.controller.activePath===originalFile.path,graphMoved:p.focusPath===target};assert(Object.values(state.report.explore).every(Boolean),'Explore mode changed the editor');
  p.exploreBox.checked=false;p.exploreBox.dispatchEvent(new Event('change'));
  state.report.settingsOnlyDepth=!p.semanticHost.querySelector('select')&&JSON.stringify(v.controller.settings())===previous.settings;
  assert(state.report.settingsOnlyDepth,'Navigation modified settings or exposed a depth selector');
  assert(!state.report.errors.length,'Runtime JavaScript error');
  state.report.environmentIssue=state.report.unhandledRejections.length?'Bestehende Media-Extended-Meldung; siehe console-comparison.json':null;
  assert(state.report.unhandledRejections.every(message=>message==='provider destroyed'),'Neue unbehandelte Promise-Ablehnung');
 })().then(()=>{state.done=true;}).catch(e=>{state.failure=String(e.stack??e);state.done=true;}).finally(async()=>{
  cleanup();document.body.className=previous.body;window.removeEventListener('error',error);window.removeEventListener('unhandledrejection',rejection);wc.setBackgroundThrottling(previous.bg);
  if(LAYOUT_ONLY){state.report.settingsRestored=JSON.stringify(controller.settings())===previous.settings;state.cleaned=true;return;}
  const c=v.controller;
  const original=app.vault.getFileByPath(previous.active),main=app.workspace.getMostRecentLeaf(app.workspace.rootSplit);if(original&&main.view.file?.path!==original.path)await main.openFile(original,{active:true});
  p.explore=previous.explore;p.exploreBox.checked=previous.explore;p.follow=previous.follow;p.focusPath=previous.focus;p.semantic.invalidate();p.renderStructure();state.report.settingsRestored=JSON.stringify(c.settings())===previous.settings;state.cleaned=true;
 });
 return true;
})()`;
evaluate(code.replaceAll('LAYOUT_ONLY',String(layoutOnly)).replaceAll('OUT',JSON.stringify(out)).replaceAll('TEST_PLUGIN',JSON.stringify(process.env.EMERGENCE_TEST_PLUGIN??'')));
let final;
// Keep CLI responses small. A full multi-width report can fill the pipe
// before the Obsidian CLI exits, even when every assertion has passed.
for(let i=0;i<240;i++){
 const state=evaluate('({done:window.__emSynCheck.done,cleaned:window.__emSynCheck.cleaned,failure:window.__emSynCheck.failure})');
 if(state.done&&state.cleaned){
  const summary=evaluate('(()=>{const {cases,...rest}=window.__emSynCheck.report;return {count:cases.length,rest};})()');
  const cases=Array.from({length:summary.count},(_,i)=>evaluate('window.__emSynCheck.report.cases['+i+']'));
  final={...state,report:{...summary.rest,cases}};
  break;
 }
 await new Promise(r=>setTimeout(r,150));
}
if(!final)throw new Error('Native synopsis checks timed out; see window.__emSynCheck.');
final.report.sourceNoteUnchanged=layoutOnly?null:hash()===before;final.report.layoutOnly=layoutOnly;final.report.checkedAt=new Date().toISOString();
writeFileSync(resolve(out,'native-checks.json'),JSON.stringify(final,null,2)+'\n');
console.log(JSON.stringify({out,done:final.done,error:final.failure,cases:final.report.cases.map(c=>({width:c.width,theme:c.theme,scale:c.scale,notes:c.renderedNotes,crossings:c.crossings,overflow:c.horizontalOverflow})),navigation:final.report.navigation,explore:final.report.explore,settingsOnlyDepth:final.report.settingsOnlyDepth,sourceNoteUnchanged:final.report.sourceNoteUnchanged,screenshots:final.report.screenshots.length,environmentIssue:final.report.environmentIssue},null,2));
if(final.failure||!layoutOnly&&!final.report.sourceNoteUnchanged)throw new Error(final.failure??'Source note changed');
command('eval',['code=delete window.__emSynCheck']);
