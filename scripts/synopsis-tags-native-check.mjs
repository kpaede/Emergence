import {evaluate} from './obsidian-cli.mjs';

// Real Obsidian property editor and suggestion list. All saves use a
// separate controller with an in-memory file manager and a synthetic note.
async function check(){
 const panel=app.workspace.getLeavesOfType('emergence-graph')[0]?.view.graphPanel;
 if(!panel?.semantic?.actions?.tagEditor||app.setting.win||document.querySelector('.modal-container'))throw Error('Open the Graph view and close dialogs first');
 const view=panel.semantic, c=panel.controller,original=document.activeElement;
 const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
 const assert=(ok,message)=>{if(!ok)throw Error(message);};
 const file={basename:'Sample',path:'Sample.md',extension:'md'},properties={tags:['A/B/C','D/E','Hidden'],other:'Text #A/B/C here'};
 let writes=0;
 const sandbox={workspace:{getLeavesOfType:()=>[]},vault:{getFileByPath:path=>path===file.path?file:null},
  fileManager:{processFrontMatter:async(target,update)=>{assert(target===file,'Unexpected write target');update(properties);writes++;}}};
 const isolated=new c.constructor(sandbox,()=>({}),async()=>{},[]);
 const root=document.body.createDiv({cls:'em-workspace'});
 root.style.cssText='position:fixed;left:8px;top:8px;width:345px;height:520px;z-index:100;background:var(--background-primary)';
 const host=root.createDiv(),clicked=[];
 const source=view.focus;
 const editor=view.actions.tagEditor(source);
 const entries=properties.tags.map((name,index)=>({kind:'tags',tag:'#'+name,index}));
 entries.push({kind:'property',tag:'#A/B/C',path:['other'],offset:5,text:properties.other},{kind:'body',tag:'#A/B/C'});
 const data={entries,key:'tags',values:properties.tags.slice(),valid:true};
 const snapshot={...view.model.snapshot,edges:[],unresolved:[],fields:[],nodes:[{id:source,title:'Sample',type:'md',exists:true,aliases:[],tags:[],mtime:0,size:0}]};
 const preview=new view.constructor(host,()=>({synopsis:{showTags:true,tagRoots:['A','D']}}),
  {activate:()=>{},inspect:()=>{},tags:()=>data,tagEditor:()=>({input:editor.input,save:(before,change)=>isolated.updateSynopsisTag(file,before,change)}),
   openTag:tag=>clicked.push(tag),backlinks:()=>[]});
 const find=selector=>host.querySelector('.em-syn-tags '+selector);
 const input=()=>find('.multi-select-input');
 const press=(el,key)=>el.dispatchEvent(new KeyboardEvent('keydown',{key,bubbles:true,cancelable:true}));
 const double=async el=>{
  for(const detail of [1,2])el.dispatchEvent(new MouseEvent('click',{bubbles:true,detail}));
  el.dispatchEvent(new MouseEvent('dblclick',{bubbles:true,detail:2,cancelable:true}));
  await wait(410);
 };
 const enter=async value=>{
  const field=input();assert(field,'Expected native input');field.setText(value);press(field,'Enter');await wait(100);
 };
 try{
  preview.render(snapshot,source);await wait(120);preview.geometry.draw();
  const ordinary='[data-tag-kind=tags]', other='[data-tag-kind=property]', body='[data-tag-kind=body]';
  assert(find('.em-syn-count').textContent.trim()==='4','Filter preserves separate sources');
  assert(find(body+' .em-tag-lock')&&!find(body+' .em-tag-tools')&&!find(other+' .em-tag-tools'),'Only primary property has removal buttons');
  const buttons=host.querySelectorAll('.em-syn-tags li:first-child .em-syn-tag');
  buttons[0].focus({preventScroll:true});await wait(80);
  const close=find(ordinary+' .em-tag-tools button'), rect=close.getBoundingClientRect(),last=buttons[2].getBoundingClientRect();
  assert(rect.width===11&&rect.height===11&&getComputedStyle(close).borderRadius==='50%','Small round remove button');
  assert(close.contains(document.elementFromPoint(rect.x+5,rect.y+5))&&Math.abs(rect.x+5-last.right)<5&&Math.abs(rect.y+5-last.top)<6,'Remove button at the text end');
  assert(find(ordinary+' .em-tag-tools').children.length===1,'Only remove button on hover');
  buttons[0].blur();
  for(const button of buttons)button.click();
  assert(clicked.join(',')==='#A,#A/B,#A/B/C','Nested prefix navigation');
  clicked.length=0;
  buttons[1].dispatchEvent(new MouseEvent('click',{bubbles:true,detail:1}));await wait(420);
  assert(clicked.join('')==='#A/B','Single click reaches the requested depth');
  clicked.length=0;
  await double(buttons[1]);
  assert(clicked.length===0&&input()?.textContent==='A/B/C','Double click edits the full tag without navigating');
  press(input(),'Escape');await wait(60);
  assert(!input()&&writes===0,'Escape cancels');
  find('[data-syn-add=tags]').click();await wait(120);
  assert(input()&&input()===document.activeElement&&input().clientWidth>0,'Property input visible and focused');
  assert(find('.em-syn-count').textContent.trim()==='5'&&find(body+' .em-tag-lock'),'Plus includes hidden tags and the locked body tag');
  const tag=Object.keys(app.metadataCache.getTags()).find(value=>value.includes('/')&&value.length<50);
  assert(tag,'Test requires a nested tag');
  input().setText(tag.slice(1));input().trigger('input');await wait(240);
  const suggestion=[...document.querySelectorAll('.suggestion-container.mod-property-value .suggestion-item')].find(el=>el.textContent===tag.slice(1));
  assert(suggestion?.getClientRects().length,'Native autocompletion');
  press(input(),'Escape');await wait(80);
  const first=find(ordinary), next=find('[data-tag-index="1"]'),r=first.getBoundingClientRect(),q=next.getBoundingClientRect();
  const gap=document.elementFromPoint((r.right+q.left)/2,r.top+4);
  assert(gap?.classList.contains('em-syn-flow'),'Clickable gap');
  gap.dispatchEvent(new MouseEvent('click',{bubbles:true,clientX:(r.right+q.left)/2,clientY:r.top+4}));
  await enter('New/Nested');
  assert(writes===1&&properties.tags.join(',')==='A/B/C,New/Nested,D/E,Hidden','Insert at the chosen gap');
  await double(find(ordinary+' .em-syn-tag'));await enter('Changed');
  assert(writes===2&&properties.tags[0]==='Changed'&&properties.other==='Text #A/B/C here','Rename one occurrence');
  await double(find(other+' .em-syn-tag'));await enter('Another/Tag');
  assert(writes===3&&properties.other==='Text #Another/Tag here'&&properties.tags.length===4,'Preserve other property text');
  find('[data-tag-index="1"] .em-tag-tools button').click();await wait(70);
  assert(writes===4&&properties.tags.join(',')==='Changed,D/E,Hidden','Remove just the selected property tag');
  await double(find(body+' .em-syn-tag'));
  assert(!input()&&writes===4&&find(body+' .em-tag-lock'),'Body stays locked');
  assert(!document.querySelector('.em-syn-tag-modal,.suggestion-container.mod-property-value .suggestion-item'),'No leftover popup');
  return {roundRemove:true,nativeInput:true,realSuggestions:true,prefixClicks:true,doubleClick:true,cancel:true,insert:true,rename:true,remove:true,locked:true,vaultWrites:0};
 }finally{preview.destroy();root.remove();if(original?.isConnected)original.focus({preventScroll:true});}
}

evaluate('(()=>{window.__emTagsCheck={};('+check.toString()+')().then(report=>window.__emTagsCheck={report}).catch(e=>window.__emTagsCheck={failure:String(e)});return true;})()');
let result;
for(let i=0;i<60;i++){
 result=evaluate('window.__emTagsCheck');
 if(result?.report||result?.failure)break;
 await new Promise(resolve=>setTimeout(resolve,150));
}
evaluate('delete window.__emTagsCheck');
if(!result?.report)throw Error(JSON.stringify(result));
console.log(JSON.stringify(result.report));
