import {evaluate} from './obsidian-cli.mjs';

// Opt-in integration test. Only disposable files created by this invocation
// are edited or deleted. Existing notes and settings are never changed.
async function check(testId){
 const plugin=app.plugins.plugins.emergence,qa=app.plugins.plugins[testId];
 const Renderer=qa?.renderer??plugin.workspaces.views().find(v=>v.graphPanel)?.graphPanel.semantic.constructor;
 if(!Renderer)throw Error('Open the Graph view before running this check.');
 const wait=ms=>new Promise(r=>setTimeout(r,ms));
 const until=async(test,name)=>{
  for(let i=0;i<80;i++){if(test())return;await wait(100);}
  throw Error('Timed out waiting for '+name);
 };
 const id='qa-'+crypto.randomUUID(),files=[],renderers=[],stats={},active=app.workspace.getActiveFile();
 const host=document.body.createDiv({cls:'em-workspace'});
 host.style.cssText='position:fixed;left:-4100px;top:10px;width:440px;height:720px';
 const add=async(ext,body)=>{
  const file=await app.vault.create(id+files.length+'.'+ext,body);
  files.push({file,body});return file;
 };
 try{
  const one=await add('md','## First\n\nAlphaMarker ^btest\n\n## Second\n\nBetaMarker');
  const two=await add('md','Different source');
  const yaml=[
   'filters: file.path == this.file.path','formulas:','  name: file.name','views:',
   '  - type: table','    name: Native','    order: [file.name]',
   '  - type: list','    name: Probe','    groupBy:','      property: formula.name','      direction: ASC',
  ].join('\n');
  const base=await add('base',yaml),fence='`'.repeat(3);
  const nested=await add('md','![['+base.path+'#Native]]\n\n'+fence+'base\n'+yaml.replace('type: table','type: emergence-links')+'\n'+fence);
  await until(()=>app.metadataCache.getFileCache(one)?.blocks?.btest,'metadata');
  const s=qa?.defaults()??JSON.parse(JSON.stringify(plugin.settings));
  const def={kind:'base',path:base.path,mode:'file',view:'Probe',compact:true,yaml};
  const md={kind:'markdown',mode:'file',path:one.path,fragment:'First',text:''};
  const future=id+files.length+'.md';
  const sources={
   'custom-a':def,'custom-b':{...def,mode:'inline'},'custom-c':{...def,view:'Native',compact:false},
   'custom-d':md,'custom-e':{...md,path:nested.path,fragment:''},'custom-f':{...def,mode:'inline',compact:false,view:'Native'},
   'custom-g':{...def,view:'Missing'},'custom-h':{...md,fragment:'^btest'},
   'custom-i':{...def,mode:'inline',yaml:yaml.replace('this.file.path','"'+future+'"')},
   'custom-j':{...md,mode:'inline',text:'**InlineMarker**'},
  };
  s.synopsis={custom:Object.keys(sources),sources};
  const snapshot={version:1,builtAt:0,fields:[],groups:[],rules:{},nodes:[],edges:[],unresolved:[],partial:false,diagnostics:[],breadcrumbsVersion:''};
  for(const f of [one,two])snapshot.nodes.push({id:f.path,title:f.basename,type:'md',exists:true,tags:[],aliases:[],mtime:0,size:0});
  function panel(file){
   const el=host.createDiv(),r=new Renderer(el,()=>s,{activate(note){stats.clicked=note.id===one.path;},inspect(){},app});
   renderers.push(r);r.render(snapshot,file.path);
   const item=k=>el.querySelector('[data-group="custom-'+k+'"]');
   const link=k=>item(k)?.querySelector('.em-base-links a');
   const path=k=>link(k)?.dataset.href;
   return {item,link,path,r};
  }
  const left=panel(one),right=panel(two);
  const verify=async(x,expected)=>{
   await until(()=>x.path('a')===expected.path&&x.path('b')===expected.path&&x.path('e')===nested.path,'file, inline and nested contexts');
   await until(()=>['c','f'].every(k=>x.item(k)?.querySelector('.bases-view'))&&x.item('a').querySelector('.em-base-group'),'native views and grouping');
   await until(()=>['d','h'].every(k=>x.item(k)?.textContent.includes('AlphaMarker')&&!x.item(k).textContent.includes('BetaMarker'))&&x.item('j')?.querySelector('strong')?.textContent==='InlineMarker','Markdown content');
   if(!x.item('g')?.querySelector('.em-g-embed')?.textContent||x.item('g').querySelector('.bases-view'))throw Error('Missing view was not reported.');
  };
  await verify(left,one);await verify(right,two);stats.parallel=true;
  left.link('a').click();if(!stats.clicked)throw Error('Compact link did not use graph navigation.');
  left.r.render(snapshot,two.path);await verify(left,two);stats.navigated=true;
  const added=await add('md','New query result');
  await until(()=>right.path('i')===added.path,'vault update');stats.vaultUpdate=true;
  const next=yaml.replace('file.path == this.file.path','file.path == "'+one.path+'"');
  await app.vault.modify(base,next);files[2].body=next;
  await until(()=>right.path('a')===one.path&&right.path('b')===two.path,'source configuration update');
  stats.updated=true;stats.activeSame=app.workspace.getActiveFile()===active;
 }finally{
  for(const r of renderers)r.destroy();
  stats.cleared=!host.querySelector('.em-g-embed');host.remove();
  for(const {file,body} of files.reverse())if((await app.vault.read(file))===body)await app.vault.delete(file);
 }
 if(!stats.activeSame||!stats.cleared)throw Error('Active note changed or renderer was not released');
 return stats;
}
evaluate(`(()=>{window.__emGraphContent={done:false};(${check.toString()})(${JSON.stringify(process.env.EMERGENCE_TEST_PLUGIN??'')}).then(report=>window.__emGraphContent={done:true,report},error=>window.__emGraphContent={done:true,failure:String(error.stack??error)});return true;})()`);
let result;
for(let i=0;i<90;i++){
 result=evaluate('window.__emGraphContent');
 if(result.done)break;
 await new Promise(resolve=>setTimeout(resolve,200));
}
console.log(JSON.stringify(result,null,2));
if(!result?.done||result.failure)process.exitCode=1;else evaluate('delete window.__emGraphContent');
