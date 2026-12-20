import {resolve} from 'node:path';
import {command,evaluate,reloadPlugin} from './obsidian-cli.mjs';

if(command('vault',['info=path'])!==resolve('../../..'))throw Error('Select the development vault.');
if(!process.env.EMERGENCE_SKIP_RELOAD)await reloadPlugin();

async function check(){
 const plugin=app.plugins.plugins.emergence,service=plugin.companionService,standalone='excerpt-outline-mindmap-editor';
 const external=!!app.plugins.plugins[standalone];
 if(['mindmap-view','eome-argument-workshop'].some(type=>app.workspace.getLeavesOfType(type).length))throw Error('An external EOME document is open.');
 const root='Emergence EOME check '+crypto.randomUUID(),oldLeaf=app.workspace.activeLeaf;
 const alreadyOpen=app.workspace.getLeavesOfType('emergence-companion').length;
 const main=await plugin.open('companion'),panel=main.companionPanel,saved=panel.snapshotSession(),active=plugin.controller.activePath;
 const checks=[],leaves=[];
 const savedHostStyle=panel.nativeHost.getAttribute('style');
 const savedRootStyle=panel.root.getAttribute('style');
 const savedThrottling=require('@electron/remote').getCurrentWindow().webContents.getBackgroundThrottling();
 let EditorView;
 const fill=async(selector,text)=>{
  await until(()=>{
   const field=panel.nativeHost.querySelector(selector);
   if(!field)return false;
   field.click();
   const fallback=field.querySelector('textarea');
   if(fallback){fallback.value=text;fallback.dispatchEvent(new Event('input',{bubbles:true}));return true;}
   EditorView??=panel.native.view.inline?.editor?.activeCM?.constructor;
   const element=field.querySelector('.cm-editor');
   const view=element&&EditorView?.findFromDOM(element);
   if(!view||!element.isConnected)return false;
   view.focus();
   view.dispatch({changes:{from:0,to:view.state.doc.length,insert:text}});
   return true;
  },'Activate '+selector);
 };
 const assert=(name,ok)=>{if(!ok)throw Error(name);checks.push(name);};
 const until=async(test,name)=>{for(let i=0;i<200;i++){if(test())return;await new Promise(r=>setTimeout(r,50));}throw Error(name+' | '+panel.nativeHost.querySelector('.em-companion-native-error')?.textContent+' | '+panel.message.textContent+' | '+JSON.stringify({mode:panel.native.view?.mode,side:panel.nativeHost.querySelector('.eome-arg-side')?.className,field:[...panel.nativeHost.querySelectorAll('.eome-arg-essay-section .eome-panel-field')].slice(0,1).map(f=>({tab:f.tabIndex,focus:!!f.onfocus,rect:f.getBoundingClientRect().toJSON()})),active:document.activeElement?.className}));};
 const select=async(mode,type)=>{
  panel.viewPick.value=mode;
  panel.viewPick.dispatchEvent(new Event('change'));
  await until(()=>panel.mode===mode&&!panel.native.pending&&(type?panel.native.view?.getViewType()===type:!panel.readerHost.hidden),'Open '+mode);
 };
 let folder;
 try{
  require('@electron/remote').getCurrentWindow().webContents.setBackgroundThrottling(false);
  panel.nativeHost.style.width='360px';
  panel.nativeHost.style.maxWidth='100%';
  if(external)await app.plugins.disablePlugin(standalone);
  assert('EOME runs without a loaded standalone plugin',!app.plugins.plugins[standalone]);
  folder=await app.vault.createFolder(root);
  const note=await app.vault.create(root+'/Mapping.md','---\neome-outline-format: 2\n---\n- A standalone thought\n');
  const leaf=app.workspace.getLeaf('tab');leaves.push(leaf);
  await leaf.openFile(note);app.workspace.setActiveLeaf(leaf);
  assert('Classic mind map command',app.commands.executeCommandById('emergence:open-classic-mindmap'));
  await until(()=>leaf.view.getViewType()==='emergence-mindmap-view'&&leaf.view.cy?.nodes().length===1,'Open regular mind map');
  assert('Standalone workshop command',app.commands.executeCommandById('emergence:open-argument-workshop'));
  await until(()=>leaf.view.getViewType()==='emergence-eome-argument-workshop'&&leaf.view.containerEl.querySelector('.eome-arg-card'),'Open regular workshop');
  assert('Standalone workshop reads existing Markdown',(await app.vault.read(note)).endsWith('- A standalone thought\n'));
  const fixture=['---','eome-view: workshop','eome-outline-format: 2','---','- Kartentyp: Aussage','  ID: c-a','  A free choice','  Still first paragraph','  ','  Second paragraph','  - Option one','  - Option two','\t- Kartentyp: Begriff','\t  ID: c-b','\t  Will','\t- Kartentyp: Verbindungsknoten','\t  ID: j-c','\t  Bezeichnung: My junction','\t  Ausgehend von: [Will](#^c-b)','\t  Ziel: [Choice](#^c-a)','\t  Beziehungstyp: Stützung','\t- Kartentyp: Aussage','\t  ID: c-d','\t  Verbindung r-one: [My junction](#^j-c)','\t  Beziehungstyp: Kritik','\t  Linienbeschriftung: Challenge','\t  Verbindung r-two: [Challenge](#^c-d "r-one")','\t  Beziehungstyp: Keine','\t  Critique',''].join('\n');
  await app.vault.modify(note,fixture);
  await until(()=>leaf.view.map.querySelector('[data-content=junction]'),'Show test junction');
  await until(()=>leaf.view.controller?.snapshot?.source.includes('[A free choice'),'External label sync');
  await new Promise(resolve=>setTimeout(resolve,500));
  const w=leaf.view;
  await app.workspace.openLinkText('#^j-c',note.path);
  assert('EOME jump targets a nested junction',w.selectedWorkshopCard==='j-c');
  const breaks=(root,selector)=>{
   const el=[...root.querySelectorAll(selector)].find(e=>e.textContent.includes('Still first paragraph'));
   if(!el)return false;
   const walker=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);
   const coords=[];
   let node;
   while((node=walker.nextNode())) for(const phrase of ['A free choice','Still first paragraph','Second paragraph']){
     const i=node.data.indexOf(phrase);if(i<0)continue;
     const r=document.createRange();r.setStart(node,i);r.setEnd(node,i+1);coords.push(r.getBoundingClientRect().top);
   }
   return coords.length===3&&coords[1]>coords[0]+1&&coords[2]>coords[1]+1;
  };
  await until(()=>breaks(w.map,'.eome-arg-card-body'),'Paragraphs and single breaks in workshop');
  assert('Workshop shows both breaks',true);
  const hub=w.map.querySelector('[data-content=junction]');
  assert('Junction uses compact round target',hub.offsetWidth===32 && hub.offsetHeight===32 && getComputedStyle(hub).borderRadius==='50%');
  hub.querySelector('.eome-arg-card-title').dispatchEvent(new MouseEvent('dblclick',{bubbles:true}));
  const name=w.map.querySelector('.eome-caption-input');
  name.value='Edited junction';
  name.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}));
  await until(()=>w.controller.snapshot.source.includes('[Edited junction](#^j-c)'),'Update junction references').catch(e=>{throw Error(e+' '+w.message.textContent+' '+w.controller?.snapshot?.source);});
  assert('Metarelation title retained',w.controller.snapshot.source.includes('[Challenge](#^c-d "r-one")'));
  const capture=async (host,filename)=>{
   await new Promise(resolve=>setTimeout(resolve,300));
   const win=require('@electron/remote').getCurrentWindow(),rect=host.getBoundingClientRect();
   require('fs').writeFileSync('/private/tmp/emergence-eome-'+filename+'.png',(await win.capturePage({x:Math.round(rect.x),y:Math.round(rect.y),width:Math.round(rect.width),height:Math.round(rect.height)})).toPNG());
  };
  w.zoom='fit';w.scaleMap();w.viewport?.home();
  await capture(w.contentEl,'junction');
  const typography=el=>{
    const css=getComputedStyle(el);
    return [css.fontFamily,css.fontSize,css.fontWeight,css.fontStyle,css.letterSpacing].join('|');
  };
  const identicalLabels=()=>{
    const automatic=w.map.querySelector('[data-relation-id$=":$out"] text');
    const custom=w.map.querySelector('[data-edge=r-one] .eome-edge-caption p');
    const junction=w.map.querySelector('.eome-junction-label');
    const fonts=[automatic,custom,junction].map(el=>el&&typography(el));
    assert('Consistent label typography',fonts.every(f=>f&&f===fonts[0])&&getComputedStyle(junction).fontWeight==='400');
  };
  identicalLabels();
  const dot=w.map.querySelector('[data-content=junction] .eome-arg-card-title');
  assert('Visible junction name',getComputedStyle(dot).overflow==='visible' && dot.textContent==='Edited junction');
  const wire=w.map.querySelector('[data-card-placement=c-a] .eome-connect');
  const pointer=(el,type,rect)=>el.dispatchEvent(new PointerEvent(type,{bubbles:true,cancelable:true,isPrimary:true,pointerType:'mouse',pointerId:91,button:0,clientX:rect.left+rect.width/2,clientY:rect.top+rect.height/2}));
  const destination=dot.getBoundingClientRect();
  pointer(wire,'pointerdown',wire.getBoundingClientRect());
  pointer(dot,'pointermove',destination);
  pointer(dot,'pointerup',destination);
  await until(()=>w.controller.snapshot.relations.some(r=>r.source==='c-a'&&r.target==='j-c'),'Drag wire to junction');
  assert('Wire lands on the junction',!w.contentEl.querySelector('.eome-property-fields'));
  await w.restore(false);
  w.openTools();
  const paletteRoot=w.contentEl.querySelector('.eome-arg-palette');
  w.map.querySelector('[data-edge="r-one"]').dispatchEvent(new MouseEvent('click',{bubbles:true}));
  assert('Only direct palette controls for a selected line',!paletteRoot.querySelector('.eome-property-fields,.eome-tool-section-heading button') && /^(Relation|Beziehung)$/.test(paletteRoot.querySelectorAll('h4')[1].textContent));
  identicalLabels();
  assert('Selected relation is marked',!!paletteRoot.querySelector('.eome-type-choice.is-active button[data-family=critique]'));
  await capture(w.contentEl.querySelector('.eome-arg-palette'),'junction-tools');
  app.commands.executeCommandById('emergence:open-classic-mindmap');
  await until(()=>leaf.view.cy?.nodes().length===4,'Classic view of junction');
  const classic=leaf.view,concept=classic.getFlatNodes().find(n=>n.text.includes('ID: c-b'));
  await classic.executeEditNodeCommand(concept,concept.text.replace('Will','New wording'));
  assert('Classic edit updates participant label',(await app.vault.read(note)).includes('[New wording](#^c-b)'));
  await capture(classic.contentEl,'classic');
  assert('Classic shows both breaks',breaks(classic.contentEl,'.mindmap-node-content'));
  checks.push('Classic links · '+JSON.stringify([...classic.contentEl.querySelectorAll('a.internal-link')].map(a=>[a.textContent,a.dataset.href,a.title])));
  const nodes=classic.getFlatNodes();
  await classic.executeMoveSubtreeCommand(nodes.find(n=>n.text.includes('ID: c-b')),nodes.find(n=>n.text.includes('ID: j-c')),false,'last','after');
  const moved=classic.getFlatNodes().find(n=>n.text.includes('ID: c-b')).line;
  assert('Moving keeps the participant link',moved!==11&&(await app.vault.read(note)).includes('[New wording](#^c-b)'));
  await plugin.openMarkdownReplacingLeaf(note,leaf);
  await leaf.setViewState({type:'markdown',state:{file:note.path,mode:'source'}});
  await until(()=>leaf.view.editor?.getValue().includes('New wording'),'Source mode');
  await app.workspace.openLinkText('#^c-b',note.path);
  assert('Markdown jump to correct item',leaf.view.editor.getCursor().line===moved);
  const md=leaf.view.editor;
  md.replaceRange('External edit',{line:moved+2,ch:3},{line:moved+2,ch:14});
  await leaf.view.save();
  await until(()=>md.getValue().includes('[External edit](#^c-b)'),'Update from Markdown').catch(async e=>{throw Error(e+' '+leaf.view.getViewType()+' '+JSON.stringify([md.getValue(),await app.vault.read(note)]));});
  assert('Refresh after Markdown edit',md.getValue().includes('[External edit](#^c-b)'));
  assert('Body paragraphs and lists retained',md.getValue().includes('  Second paragraph\n  - Option one\n  - Option two'));
  const spokes=['---','eome-outline-format: 2','---','- Kartentyp: Verbindungsknoten','  ID: ring','  Bezeichnung: Synthese','  Position: 484, 364'];
  for(let i=0;i<8;i++){
   if(i%2)spokes.push('  Verbindung out'+i+': [Grund '+i+'](#^n'+i+')','  Beziehungstyp: Stützung');
   else spokes.push('  Verbindung in'+i+': [Grund '+i+'](#^n'+i+')','  Beziehungstyp: '+(i===2?'Entwicklung/Lösung':'Spannung'),'  Richtung: Vom Ziel');
  }
  for(let i=0;i<8;i++){
   const a=i*Math.PI/4;
   spokes.push('- Kartentyp: Aussage','  ID: n'+i,'  Breite: 144','  Position: '+Math.round(428+330*Math.cos(a))+', '+Math.round(332+330*Math.sin(a)),'  Grund '+i);
  }
  const radial=await app.vault.create(root+'/Ring.md',spokes.join('\n')+'\n');
  await leaf.openFile(radial);await plugin.openWorkshopReplacingLeaf(radial,leaf);
  await until(()=>leaf.view.map?.querySelectorAll('[data-relation-id] polygon').length===8,'8 spokes');
  const rv=leaf.view;
  await new Promise(resolve=>setTimeout(resolve,300));
  const ring=rv.map.querySelector('[data-card-placement=ring]'),cx=parseFloat(ring.style.left)+16,cy=parseFloat(ring.style.top)+16;
  const ports=[...rv.map.querySelectorAll('[data-relation-id]')].map(g=>{
    const p=g.querySelector('path.eome-arg-edge-hit').getPointAtLength(0);
    return Math.hypot(p.x-cx,p.y-cy);
  });
  assert('Eight wires dock just outside the notch bottoms',ports.length===8 && ports.every(d=>Math.abs(d-13.5)<.05));
  const contour=()=>rv.map.querySelector('.eome-ring path').getAttribute('d');
  assert('Eight notches',contour().split('C ').length===17);
  for(const g of rv.map.querySelectorAll('[data-relation-id]')){
   const p=g.querySelector('.eome-arg-edge-hit').getPointAtLength(0);
   const phi=Math.atan2(p.y-cy,p.x-cx);
   const center=contour().split('C ').slice(1).filter((_,i)=>!(i%2)).map(c=>c.trim().split(' ').slice(-2).map(Number));
   if(!center.some(([x,y])=>Math.hypot(x-16-11.75*Math.cos(phi),y-16-11.75*Math.sin(phi))<.01))throw Error('Port outside its notch');
  }
  assert('All arrow axes coincide with their notch centers',true);
  for(const panel of rv.contentEl.querySelectorAll('.eome-arg-palette,.eome-arg-side')){
    if(!panel.classList.contains('is-pane-closed'))panel.querySelector('.eome-pane-toggle')?.click();
  }
  await new Promise(resolve=>setTimeout(resolve,300));
  rv.zoom='fit';rv.scaleMap();rv.viewport?.home();
  assert('Short custom labels survive overview zoom',rv.map.querySelector('[data-relation-id=in2] .eome-short-gloss')?.textContent==='Lösung');
  await capture(rv.map,'ring');
  rv.zoom=2.5;rv.scaleMap();
  const bounds=rv.map.getBoundingClientRect(),center=ring.getBoundingClientRect();
  rv.map.scrollBy({left:center.left+center.width/2-bounds.left-bounds.width/2,top:center.top+center.height/2-bounds.top-bounds.height/2,behavior:'instant'});
  await new Promise(resolve=>setTimeout(resolve,300));
  const detail=ring.getBoundingClientRect();
  const rect={x:Math.round(detail.left+detail.width/2-145),y:Math.round(detail.top+detail.height/2-125),width:290,height:250};
  require('fs').writeFileSync('/private/tmp/emergence-eome-notches.png',(await require('@electron/remote').getCurrentWindow().capturePage(rect)).toPNG());
  const oldContour=contour();
  const before=rv.map.querySelector('[data-relation-id] .eome-arg-edge-hit').getAttribute('d');
  const hand=ring.querySelector('button.eome-arg-card-title'),start=hand.getBoundingClientRect();
  pointer(hand,'pointerdown',start);
  pointer(hand,'pointermove',{left:start.left+35,top:start.top+52,width:start.width,height:start.height});
  await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
  assert('Live docking in drag frame',before!==rv.map.querySelector('[data-relation-id] .eome-arg-edge-hit').getAttribute('d'));
  assert('Notches move with endpoints',oldContour!==contour());
  hand.dispatchEvent(new PointerEvent('pointercancel',{bubbles:true,pointerId:91}));
  const drops=await app.vault.create(root+'/Drops.md','---\neome-outline-format: 2\n---\n- ID: a\n  Old\n\t- ID: c\n\t  Verbindung r: [Old](#^a)\n\t  Beziehungstyp: Stützung\n\t  Reason\n- ID: b\n  New\n- ID: d\n  Third\n');
  await leaf.openFile(drops);
  await plugin.openWorkshopReplacingLeaf(drops,leaf);
  await until(()=>leaf.view.cards?.size===4,'Render drop targets');
  const dd=leaf.view;
  dd.openTools();
  const pickFamily=family=>dd.contentEl.querySelector('.eome-tool-grid button[data-family='+family+']').click();
  const edgeR=()=>dd.controller.snapshot.relations.find(r=>r.id==='r');
  const moveTo=async id=>{
    dd.zoom='fit';dd.scaleMap();dd.viewport?.home();
    await new Promise(resolve=>setTimeout(resolve,300));
    const grip=dd.cards.get('c').querySelector('.eome-arg-card-title'),dest=dd.cards.get(id);
    const box=dest.getBoundingClientRect();
    const point={left:box.left+box.width*.55,top:box.top+box.height*.75,width:0,height:0};
    assert('Visible target '+id,dest.contains(document.elementFromPoint(point.left,point.top)));
    pointer(grip,'pointerdown',grip.getBoundingClientRect());
    pointer(dest,'pointermove',point);
    pointer(dest,'pointerup',point);
    await until(()=>edgeR()?.target===id&&!dd.controller.busy,'Retarget to '+id);
    assert('Just one stored line to '+id,dd.map.querySelectorAll('.eome-arg-edge').length===1);
  };
  pickFamily('critique');
  await moveTo('b');
  assert('Chosen type after move',edgeR().family==='critique');
  const selectR=()=>dd.map.querySelector('[data-edge=r] .eome-arg-edge-hit').dispatchEvent(new MouseEvent('click',{bubbles:true}));
  selectR();
  pickFamily('tension');
  await until(()=>edgeR()?.family==='tension'&&!dd.controller.busy,'Edit moved relation');
  dd.contentEl.querySelectorAll('.eome-stroke-row button')[1].click();
  await until(()=>edgeR()?.pattern==='dashed'&&!dd.controller.busy,'Edit moved pattern');
  await moveTo('d');
  assert('Style after second move',edgeR().pattern==='dashed'&&edgeR().family==='tension');
  await moveTo('a');
  selectR();
  dd.map.dispatchEvent(new KeyboardEvent('keydown',{key:'Delete',bubbles:true,cancelable:true}));
  await until(()=>!edgeR()&&!dd.controller.busy,'Keyboard delete');
  assert('No phantom after Delete',!dd.map.querySelector('.eome-arg-edge'));
  await dd.restore(false);
  await until(()=>edgeR()&&!dd.controller.busy,'Restore line');
  selectR();
  dd.contentEl.querySelector('.eome-tool-grid button[data-family=support]').closest('.eome-tool-grid').lastElementChild.querySelector('button').click();
  await until(()=>!edgeR()&&!dd.controller.busy,'Remove through palette');
  assert('No phantom after palette removal',!dd.map.querySelector('.eome-arg-edge'));
  const perf=await app.vault.create(root+'/Performance.md','---\neome-outline-format: 2\n---\n'+Array.from({length:50},(_,i)=>(i?'\t':'')+'- Kartentyp: Aussage\n'+(i?'\t':'')+'  ID: n'+i+'\n'+(i?'\t  Verbindung r'+i+': [Root](#^n0)\n\t  Beziehungstyp: Stützung\n\t  Reason '+i:'  Root')).join('\n')+'\n');
  await leaf.openFile(perf);
  await plugin.openWorkshopReplacingLeaf(perf,leaf);
  await until(()=>leaf.view.cards?.size===50,'Render 50 cards').catch(e=>{throw Error(e+' '+[leaf.view.file?.name,leaf.view.cards?.size,leaf.view.controller?.snapshot?.graph.cards.length,leaf.view.message?.textContent].join(' · '));});
  const times=[];
  for(let n=0;n<6;n++) {
    await new Promise(resolve=>requestAnimationFrame(resolve));
    const start=performance.now();
    leaf.view.render();
    leaf.view.map.getBoundingClientRect();
    if(n)times.push(performance.now()-start);
  }
  checks.push('50 cards · median synchronous render with layout '+times.sort((a,b)=>a-b)[2].toFixed(1)+' ms');
  const embedNote=await app.vault.create(root+'/Embeds.md',['```mindmap-eome',note.path,'```','','```argument-workshop-eome',note.path,'```'].join('\n'));
  await leaf.setViewState({type:'markdown',state:{file:embedNote.path,mode:'preview'}});
  await until(()=>leaf.view.containerEl.querySelector('.mindmap-eome-wrapper')&&leaf.view.containerEl.querySelector('.eome-arg-embed .eome-arg-card'),'Both Markdown embeds');

  for(const storage of ['document','sections']){
   const sourceText='# First\n\nSource body.\n\n# Second\n\nAnother paragraph.\n';
   const source=await app.vault.create(root+'/'+storage+'.md',sourceText);
   const path=await service.create(source.path,{mode:storage,location:'beside',folder:''});
   const doc=await service.read(path),[first,second]=doc.sections;
   await service.executeMany(path,[{kind:'add',section:first.id,placement:'last',text:'Original thought',id:'original'},{kind:'add',section:first.id,placement:'last',text:'Second thought',id:'second'},{kind:'add',section:second.id,placement:'last',text:'Protected section',id:'protected'}]);
   const other=(await service.read(path)).sections[1].raw;
   await panel.closeThoughts();
   panel.pinned=true;panel.path=path;panel.sourcePath=source.path;panel.selected=first.id;panel.followCursor=false;
   await plugin.open('companion');await panel.refresh(true);
   await until(()=>panel.viewPick.querySelector('option[value=workshop]')&&panel.readPath===path,'Companion mode selector');
   await select('workshop','emergence-eome-argument-workshop');
   const editor=panel.native.view;
   const palette=editor.contentEl.querySelector('.eome-arg-palette'),preview=palette.querySelector('.eome-tool-preview');
   palette.querySelector('.eome-pane-toggle').click();
   assert(storage+' drag card in fixed palette header',palette.querySelector('.eome-arg-palette-heading').contains(preview));
   const previewTop=preview.getBoundingClientRect().top,list=palette.querySelector('.eome-arg-palette-list');
   list.scrollTop=500;list.scrollLeft=400;
   assert(storage+' drag card stays fixed on scroll',Math.abs(preview.getBoundingClientRect().top-previewTop)<1);
   const chip=palette.querySelector('.eome-type-choice'),label=chip.querySelector('button'),arrow=chip.querySelector('.eome-variant-arrow');
   assert(storage+' compact type choices',arrow.getBoundingClientRect().left-label.getBoundingClientRect().right<4&&chip.clientWidth<160);
   if(storage==='document'){
    list.scrollTop=0;list.scrollLeft=0;
    const win=require('@electron/remote').getCurrentWindow();
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
    win.webContents.invalidate();
    const rect=palette.getBoundingClientRect();
    require('fs').writeFileSync('/private/tmp/emergence-eome-palette.png',(await win.capturePage({x:Math.round(rect.x),y:Math.round(rect.y),width:Math.round(rect.width),height:Math.round(rect.height)})).toPNG());
   }
   palette.querySelector('.eome-pane-toggle').click();
   assert(storage+' builds two argument cards',editor.controller.snapshot.document.cards.length===2);
   assert(storage+' narrow editor width',editor.map.closest('.eome-arg-columns').clientWidth<=380);
   assert(storage+' compact tools',!!editor.contentEl.querySelector('.eome-arg-side.is-pane-closed')&&!!editor.contentEl.querySelector('.eome-arg-palette.is-pane-closed'));
   if(storage==='document'){
    const win=require('@electron/remote').getCurrentWindow(),rect=panel.nativeHost.getBoundingClientRect();
    assert('Visible narrow map',rect.width>250&&editor.map.clientHeight>=110);
    require('fs').writeFileSync('/private/tmp/emergence-eome-narrow.png',(await win.capturePage({x:Math.round(rect.x),y:Math.round(rect.y),width:Math.round(rect.width),height:Math.round(rect.height)})).toPNG());
   }
   const secondId=editor.controller.snapshot.document.cards[1].properties.entity;
   await editor.commitEdit(text=>text.replace('Original thought','Verbindung test-relation: [stale](#^'+secondId+')\n  Beziehungstyp: Stützung\n  Changed argument'));
   await panel.native.flush();
   const after=(await service.read(path)).sections[0].raw;
   assert(storage+' keeps both companion IDs',after.includes('<!-- em-note:original -->')&&after.includes('<!-- em-note:second -->')&&after.includes('Changed argument'));
   await panel.native.history(false);
   assert(storage+' undoes conversion',(await service.read(path)).sections[0].raw.includes('Original thought <!-- em-note:original -->'));
   await panel.native.history(true);
   const menus=()=>[...document.querySelectorAll('.menu')].filter(el=>el.isShown()).length;
   const count=menus(),node=editor.map.querySelector('.eome-arg-card'),edge=editor.map.querySelector('[data-edge=test-relation]');
   assert(storage+' relation rendered',!!edge);
   for(const target of [node,edge]){
    const context=new MouseEvent('contextmenu',{bubbles:true,cancelable:true});
    target.dispatchEvent(context);
    assert(storage+' context menu suppressed '+target.tagName,context.defaultPrevented&&menus()===count);
   }
   const body=editor.map.querySelector('.eome-arg-card-body');
   body.dispatchEvent(new MouseEvent('dblclick',{bubbles:true}));
   await until(()=>editor.inline,'Open card text');
   await fill('.eome-arg-inline-input','Inline argument\nAnother line\n\nA new paragraph');
   await panel.native.flush();
   assert(storage+' flushes inline card text',(await service.read(path)).sections[0].raw.includes('Inline argument'));
   editor.map.querySelector('.eome-arg-comment-count').click();
   await until(()=>editor.contentEl.querySelector('.eome-arg-compose .cm-content,.eome-arg-compose textarea'),'Open comment editor');
   await until(()=>[...editor.controller.snapshot.threads.values()].flat().some(c=>c.id&&!c.verdict&&!c.text),'Neutral empty note');
   assert(storage+' focuses the empty note',document.activeElement?.closest('.eome-arg-compose'));
   const noteId=[...editor.controller.snapshot.threads.values()].flat().find(c=>c.id&&!c.verdict&&!c.text).id;
   document.activeElement.blur();
   await panel.native.flush();
   assert(storage+' retains a blank note after blur',(await service.read(path)).sections[0].raw.includes(noteId));
   editor.map.querySelector('.eome-arg-comment-count').click();
   await until(()=>document.activeElement?.closest('.eome-arg-compose'),'Reopen blank note');
   await fill('.eome-arg-compose .eome-panel-field','A review comment');
   await panel.native.flush();
   assert(storage+' edits the original blank note',[...editor.controller.snapshot.threads.values()].flat().some(c=>c.id===noteId&&c.text==='A review comment'));
   assert(storage+' saves review comments',(await service.read(path)).sections[0].raw.includes('A review comment'));
   editor.contentEl.querySelector('button[data-mode=essay]').click();
   await until(()=>editor.contentEl.querySelector('.eome-arg-essay-section .eome-panel-field'),'Open essay editor');
   await fill('.eome-arg-essay-section .eome-panel-field','An essay paragraph');
   await panel.native.flush();
   assert(storage+' essay relation cue',editor.contentEl.querySelector('.eome-essay-connection')?.textContent.includes('Second thought'));
   assert(storage+' saves essay paragraphs',(await service.read(path)).sections[0].raw.includes('An essay paragraph'));
   if(storage==='document'){
    const cue=editor.contentEl.querySelector('.eome-essay-connections');
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
    cue.scrollIntoView({block:'center'});
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
    const win=require('@electron/remote').getCurrentWindow(),rect=panel.nativeHost.getBoundingClientRect();
    require('fs').writeFileSync('/private/tmp/emergence-eome-essay.png',(await win.capturePage({x:Math.round(rect.x),y:Math.round(rect.y),width:Math.round(rect.width),height:Math.round(rect.height)})).toPNG());
   }
   const previousCount=editor.controller.snapshot.document.cards.length;
   editor.openTools();
   palette.querySelector('button[data-content=junction]').click();
   preview.click();
   await until(()=>editor.controller.snapshot.document.cards.length===previousCount+1,'Insert new junction');
   await until(()=>editor.map.querySelector('[data-content=junction] .eome-connect'),'Junction connector');
   assert(storage+' creates junction from palette',!!editor.controller.snapshot.document.cards.find(c=>c.properties.definition?.junction));
   await editor.restore(false);await panel.native.flush();
   assert(storage+' undo junction creation',editor.controller.snapshot.document.cards.length===previousCount);
   const cardCount=editor.controller.snapshot.document.cards.length;
   const secondCard=[...editor.map.querySelectorAll('.eome-arg-card-body')].find(body=>body.textContent.includes('Second thought'));
   secondCard.click();
   await select('eome','emergence-mindmap-view');
   await until(()=>panel.native.view?.cy?.nodes().length===cardCount,'Classic section mind map');
   assert(storage+' carries workshop selection into the mind map',panel.native.view.getFlatNodes().some(node=>panel.native.view.selectedNodeLines.has(node.line)&&node.text.includes('Second thought')));
   const classicEditor=panel.native.view;
   const renamed=classicEditor.getFlatNodes().find(n=>n.text.endsWith('Second thought'));
   await classicEditor.executeEditNodeCommand(renamed,renamed.text.replace('Second thought','Renamed thought'));
   await panel.native.flush();
   const relabeled=(await service.read(path)).sections[0].raw;
   assert(storage+' updates related captions in classic mode',relabeled.includes('[Renamed thought](#^'+secondId+')'));
   assert(storage+' keeps both IDs when relabeling',relabeled.includes('<!-- em-note:second -->')&&relabeled.includes('<!-- em-note:original -->'));
   await select('reader');
   assert(storage+' carries selection into the outline',panel.reader.focused==='second');
   await select('workshop','emergence-eome-argument-workshop');
   assert(storage+' reopens saved argument',panel.native.view.controller.snapshot.document.cards.some(card=>card.markdown.includes('Inline argument\nAnother line\n\nA new paragraph')));
   assert(storage+' protects source and neighboring section',await app.vault.read(source)===sourceText&&(await service.read(path)).sections[1].raw===other);
   await select('reader');
  }
  await panel.closeThoughts();
  panel.root.style.width='1100px';panel.root.style.maxWidth='none';
  panel.nativeHost.style.width='1000px';
  await select('workshop','emergence-eome-argument-workshop');
  const wide=panel.native.view;
  assert('Both companion workshop panels start collapsed at wide widths',wide.contentEl.querySelector('.eome-arg-palette.is-pane-closed')&&wide.contentEl.querySelector('.eome-arg-side.is-pane-closed'));
  const nav=panel.sections.closest('.em-companion-nav-pane').getBoundingClientRect(),content=panel.editorHost.getBoundingClientRect();
  assert('Outline stays above the editor when widening the sidebar',nav.bottom<=content.top+2);
  assert('Outline divider remains horizontal',panel.split.handle.getAttribute('aria-orientation')==='horizontal');
  for(const storage of ['document','sections']){
   const sourceText='# First\n\nText\n\n## Second\n\nSecond text\n\n# Third\n\nFinal text\n';
   const source=await app.vault.create(root+'/Free-'+storage+'.md',sourceText);
   const path=await service.create(source.path,{mode:storage,location:'beside',folder:''},undefined,'free');
   await leaf.openFile(source);
   await panel.closeThoughts();
   service.setViewMode(path,'reader');
   panel.pinned=true;panel.path=path;panel.sourcePath=source.path;panel.selected='';panel.followCursor=true;
   await plugin.open('companion');await panel.refresh(true);
   await until(()=>panel.readPath===path&&!panel.readerHost.hidden&&panel.sections.querySelector('[data-em-section-state=unassigned]'),'Initial free area');
   const start=()=>panel.sectionProblem.querySelector('[data-companion-action=start-section]');
   const choose=async title=>{
    const heading=panel.document.outline.find(h=>h.title===title);
    panel.sections.querySelector('[data-em-section="'+heading.key+'"]').click();
    await until(()=>!panel.navigating&&panel.selected===heading.key&&start()&&!panel.sectionProblem.hidden,'Select '+title);
   };
   await choose('First');
   assert(storage+' selecting a heading creates no section',(await service.read(path)).sections.length===1);
   start().click();
   await until(()=>panel.reader.editing&&panel.readerHost.querySelector('.cm-content'),'Start reader at heading');
   panel.reader.editor.markdown.native.editor.setValue('Direct heading entry');
   await panel.reader.editor.commit();await panel.reader.flush();
   await until(()=>!panel.reader.editing,'Save direct note');
   await choose('Second');
   panel.viewPick.value='workshop';
   panel.viewPick.dispatchEvent(new Event('change'));
   await until(()=>panel.mode==='workshop'&&start()&&!panel.sectionProblem.hidden,'Switch at unassigned heading');
   start().click();
   await until(()=>panel.native.view?.controller?.snapshot&&!panel.native.pending,'Open workshop at heading');
   const sectionEditor=panel.native.view;
   sectionEditor.contentEl.querySelector('.eome-arg-map-empty button').click();
   await until(()=>sectionEditor.inline,'New card at heading');
   await fill('.eome-arg-inline-input','Workshop heading entry');
   await panel.native.flush();
   const doc=await service.read(path);
   assert(storage+' direct reader note',doc.sections.find(s=>s.title==='First')?.raw.includes('Direct heading entry'));
   assert(storage+' direct workshop card',doc.sections.find(s=>s.title==='Second')?.raw.includes('Workshop heading entry'));
   assert(storage+' no stray notes or chapters',!doc.sections.find(s=>s.state==='general').raw.trim()&&doc.sections.length===3&&await app.vault.read(source)===sourceText);
  }
  if(external){
   await app.plugins.enablePlugin(standalone);
   assert('Separate EOME can be reenabled alongside Emergence',!!app.plugins.plugins[standalone]);
   await app.plugins.disablePlugin(standalone);
   assert('Emergence reclaims embeds after EOME unload',!app.plugins.plugins[standalone]);
  }
  return checks;
 }finally{
  try{await panel.retireThoughts();for(const leaf of leaves)leaf.detach();if(folder)await app.vault.delete(folder,true);}
  finally{
   if(external&&!app.plugins.plugins[standalone])await app.plugins.enablePlugin(standalone);
   if(savedRootStyle===null)panel.root.removeAttribute('style');else panel.root.setAttribute('style',savedRootStyle);
   if(savedHostStyle===null)panel.nativeHost.removeAttribute('style');else panel.nativeHost.setAttribute('style',savedHostStyle);
   require('@electron/remote').getCurrentWindow().webContents.setBackgroundThrottling(savedThrottling);
   panel.restoreSession(saved);plugin.controller.activePath=active;
   if(alreadyOpen){panel.context();await panel.refresh(true);}else main.leaf.detach();
   if(oldLeaf)app.workspace.setActiveLeaf(oldLeaf,{focus:false});
   await service.flush();
  }
 }
}
evaluate(`(()=>{window.__emEomeCheck={done:false};(${check.toString()})().then(checks=>window.__emEomeCheck={done:true,checks},error=>window.__emEomeCheck={done:true,failure:String(error.stack??error)});return true;})()`);
let result;
for(let i=0;i<300;i++){
 result=evaluate('window.__emEomeCheck');
 if(result.done)break;
 await new Promise(r=>setTimeout(r,250));
}
if(!result?.done||result.failure)throw Error(JSON.stringify(result));
console.log(JSON.stringify(result.checks,null,2));
evaluate('delete window.__emEomeCheck');
