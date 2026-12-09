import {evaluate,reloadPlugin} from './obsidian-cli.mjs';
await reloadPlugin();
const executable=process.env.EMERGENCE_CODEX||'codex';
async function check(executable){
 const plugin=app.plugins.plugins.emergence,v=app.workspace.getLeavesOfType('emergence-workspace')[0].view,main=v.controller;
 if(main.abort||main.applyingIdea)throw Error('A user action is running.');
 const saved={state:v.state,tab:v.tab,settings:JSON.stringify(main.settings()),history:JSON.stringify(plugin.shortcutRuns.snapshot()),active:app.workspace.activeEditor,note:app.workspace.activeEditor?.editor?.getValue(),files:app.vault.getFiles().length};
 const path='Agency-Test-Photosynthese.md',content='---\nÜberbau: []\n---\nPhotosynthese nutzt Lichtenergie, um Kohlenstoffdioxid und Wasser in chemische Energie umzuwandeln.',file={path,basename:'Photosynthese',extension:'md',stat:{mtime:1,size:content.length}};
 const fixture=Object.create(app),vault=Object.create(app.vault),metadata=Object.create(app.metadataCache);
 vault.getFileByPath=selected=>selected===path?file:null;vault.read=async selected=>{if(selected.path!==path)throw Error('Unexpected note read');return content;};vault.getName=()=> 'Agency test';metadata.getFileCache=()=>({frontmatter:{Überbau:[]}});
 Object.defineProperty(fixture,'vault',{value:vault});Object.defineProperty(fixture,'metadataCache',{value:metadata});
 const settings=JSON.parse(saved.settings);settings.codex={enabled:true,executable,model:''};
 settings.profiles=[{id:'test',name:'Synthetic test',version:1,language:'de',temperature:0.2,maxTokens:512,instructions:'Schlage passende neue Begriffe vor.',templates:{system:'Ausgabesprache Deutsch.',extract:'',assign:'',relations:'',discover:'',validate:''},outputs:[{id:'relations',enabled:true,kind:'relations',maxSuggestions:4,eligibleNodeTypes:[],allowedEdgeTypes:[],targetProperty:'',dataType:'wikilink-list',writeMode:'review',language:'de',minEvidence:'medium',promptTemplate:'',visibility:true,requiresManualReview:true}]}];settings.activeProfile='test';settings.assignment.allFolders=true;settings.assignment.propertyFilter='none';settings.fieldDescriptions={};
 const test=new main.constructor(fixture,()=>settings,async()=>{},[],async()=>{}),reports={};let unsubscribe;
 const assert=(key,value)=>{reports[key]=!!value;if(!value)throw Error(key);};
 try{
  test.activePath=path;test.captureActive=()=>{};
  test.graph.snapshot={version:1,builtAt:1,nodes:[{id:path,title:'Photosynthese',aliases:[],tags:[],type:'md',exists:true,mtime:1,size:content.length}],edges:[],fields:['Überbau'],groups:[],rules:{Überbau:{label:'Überbau',description:'Ein übergeordneter Begriff für den Ausgangsbegriff.',class:'taxonomic',hierarchical:true,acyclic:true,transitive:true,symmetric:false,inverse:'',direction:'forward',allowSelf:false,writable:true,targetProperty:'Überbau',eligibleNodeTypes:[],provenance:'user'}},partial:false,diagnostics:[],unresolved:[],breadcrumbsVersion:'test'};
  test.shortcutRuns=new plugin.shortcutRuns.constructor(undefined,async()=>{},()=>test.notify());
  v.controller=test;v.state={...JSON.parse(JSON.stringify(saved.state)),analysis:{agency:{task:'ideas',executor:'codex-cli',drafts:{ask:{text:'',context:'prompt',runOnly:false},ideas:{text:'',context:'prompt',runOnly:false}}}}};
  unsubscribe=test.subscribe(()=>v.update(true));v.switchTab('analysis');v.update(true);
  const button=v.panels.get('analysis').querySelector('[data-em-focus="agency-start"]');assert('ideasEnabled',!button.disabled);button.click();
  let run;for(let i=0;i<1200;i++){await new Promise(resolve=>setTimeout(resolve,100));run=test.shortcutRuns.items[0];if(run&&['complete','error','cancelled'].includes(run.status))break;}
  if(run?.status!=='complete')throw Error(run?.error||'Native idea test timed out.');
  assert('schemaValidated',run.agency?.review?.analysis.status==='complete');assert('ideasReturned',run.agency.review.analysis.suggestions.length>0);assert('noConversationContinuation',!run.agency.codex);assert('sourceSnapshotReleased',!run.agency.request);assert('noNoteCreated',app.vault.getFiles().length===saved.files);assert('noteUnchanged',saved.active?.editor?.getValue()===saved.note);assert('historyUnchanged',JSON.stringify(plugin.shortcutRuns.snapshot())===saved.history);assert('settingsUnchanged',JSON.stringify(main.settings())===saved.settings);
  return reports;
 }finally{test.cancel();await v.answerEditors?.flush();unsubscribe?.();v.answerEditors?.park();test.dispose();v.controller=main;v.state=saved.state;v.switchTab(saved.tab);v.update(true);}
}
evaluate(`(()=>{window.__emCodexIdeas={done:false};(${check.toString()})(${JSON.stringify(executable)}).then(report=>window.__emCodexIdeas={done:true,report}).catch(error=>window.__emCodexIdeas={done:true,error:error.stack});return true;})()`);
let done=false;for(let i=0;i<500;i++){const value=evaluate('window.__emCodexIdeas');if(value.done){done=true;if(value.error)throw Error(value.error);console.log(JSON.stringify(value.report,null,2));break;}await new Promise(resolve=>setTimeout(resolve,250));}if(!done)throw Error('Native idea check timed out.');evaluate('delete window.__emCodexIdeas');
