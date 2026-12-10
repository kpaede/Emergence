import {evaluate,reloadPlugin} from './obsidian-cli.mjs';
await reloadPlugin();
async function check(){
 const plugin=app.plugins.plugins.emergence,c=plugin.controller,t=app.setting.pluginTabs.find(tab=>tab.id==='emergence'),workspace=app.workspace;
 const settingsOpen=()=>!!app.setting.modalEl?.isConnected&&app.setting.modalEl.isShown();
 if(c.abort||c.applyingIdea||plugin.shortcutRuns.pendingShortcut()||t.dirty||t.saving)throw Error('A user action, settings window or draft is active.');
 const existing=plugin.workspaces.views(),saved={settingsWasOpen:settingsOpen(),settingsTab:app.setting.activeTab?.id,types:existing.map(view=>view.getViewType()),visible:existing.find(view=>view.contentEl.isShown())?.tab,settings:JSON.stringify(plugin.settings),history:JSON.stringify(plugin.shortcutRuns.snapshot()),active:workspace.activeEditor,note:workspace.activeEditor?.editor?.getValue(),files:app.vault.getFiles().length,theme:app.customCss.styleEl.textContent};
 const report={},assert=(name,value)=>{report[name]=!!value;if(!value)throw Error(name);},wait=()=>new Promise(resolve=>setTimeout(resolve,80));
 const until=async predicate=>{for(let i=0;i<100;i++){if(predicate())return;await wait();}throw Error('Native views check timed out.');};
 const tabs=['companion','graph','analysis','mermaid','argdown','tetrad','search'],type=tab=>'emergence-'+(tab==='analysis'?'agency':tab);
 const icons={companion:'form',graph:'graph-star',analysis:'message-circle-text',mermaid:'fish',argdown:'messages-square',tetrad:'chart-quadrant',search:'text-search'};
 let originalMermaid,mermaidView;
 try{
  const before=plugin.workspaces.views().map(view=>view.leaf);
  await plugin.open();await plugin.open();
  assert('bundleDoesNotDuplicateExistingLeaves',before.every(leaf=>plugin.workspaces.views().some(view=>view.leaf===leaf))&&tabs.every(tab=>workspace.getLeavesOfType(type(tab)).length<=1));
  assert('defaultBundleOpensCompanionGraphAgency',['companion','graph','analysis'].every(tab=>workspace.getLeavesOfType(type(tab)).length===1));
  const views=[];
  for(const tab of tabs){
   const view=await plugin.open(tab);await wait();views.push(view);
   const rect=view.panels.get(tab).getBoundingClientRect(),body=view.contentEl.getBoundingClientRect();
   assert('oneNativePanel_'+tab,view.contentEl.querySelectorAll('.em-panel').length===1&&!view.contentEl.querySelector('.em-tabs'));
   assert('nativeIcon_'+tab,!!view.leaf.tabHeaderEl?.querySelector('svg')&&view.getDisplayText()!==type(tab)&&view.getIcon().replace('emergence-lucide-','')===icons[tab]);
   assert('visibleAndFits_'+tab,view.contentEl.isShown()&&rect.height>20&&rect.top>=body.top-1&&rect.bottom<=body.bottom+2);
  }
  assert('nativeViewsShareController',views.every(view=>view.controller===c));
  mermaidView=views.find(view=>view.tab==='mermaid');originalMermaid=mermaidView.mermaidPanel.snapshotSession();
  await plugin.open('mermaid');await mermaidView.mermaidPanel.newDraft('flowchart TD\n A[Native view test] --> B[Draft]');
  mermaidView.mermaidPanel.setSource('flowchart TD\n A[Native view test] --> B[Preserved draft]');
  const draft=mermaidView.mermaidPanel.snapshotSession();mermaidView.leaf.detach();await plugin.workspaces.session('mermaid').closing;
  mermaidView=await plugin.open('mermaid');
  assert('closedDraftAndUndoHistoryRestored',mermaidView.mermaidPanel.source===draft.source&&JSON.stringify(mermaidView.mermaidPanel.snapshotSession().history)===JSON.stringify(draft.history));
  await mermaidView.mermaidPanel.restoreSession(originalMermaid);plugin.workspaces.session('mermaid').diagram=originalMermaid;
  app.setting.open();app.setting.openTabById('emergence');await until(settingsOpen);await wait();
  const pageName=t.getSettingDefinitions()[1].name,row=[...t.containerEl.querySelectorAll('.mod-navigable')].find(row=>row.querySelector('.setting-item-name')?.textContent===pageName);
  assert('openingPreferencesDiscoverable',!!row);row.click();await wait();
  const page=app.setting.pageStack.at(-1).page.containerEl;
  assert('sevenNativeOpeningToggles',page.querySelectorAll('.checkbox-container').length===7);
  const graphRow=[...page.querySelectorAll('.setting-item')].find(row=>row.querySelector('.setting-item-name')?.textContent===views.find(view=>view.tab==='graph').getDisplayText());
  graphRow.querySelector('.checkbox-container').click();await until(()=>!t.saving&&!plugin.settings.workspaceViews.includes('graph'));
  assert('openingToggleSavedImmediately',!t.getControlValue('openView_graph'));
  graphRow.querySelector('.checkbox-container').click();await until(()=>!t.saving&&plugin.settings.workspaceViews.includes('graph'));
  assert('openingToggleRestoresOriginalSelection',JSON.stringify(plugin.settings)===saved.settings);
  await plugin.open('analysis');await wait();
  const region=workspace.rightSplit.containerEl.getBoundingClientRect(),window=require('@electron/remote').getCurrentWindow(),bounds=window.getContentBounds();
  const screenshot=await window.capturePage({x:Math.max(0,Math.round(region.x)),y:Math.max(0,Math.round(region.y)),width:Math.min(Math.round(region.width),bounds.width-Math.round(region.x)),height:Math.min(Math.round(region.height),bounds.height-Math.round(region.y))});
  require('fs').writeFileSync('/tmp/emergence-native-sidebar-tabs.png',screenshot.toPNG());
  assert('notesHistoryAndThemeUnchanged',saved.active?.editor?.getValue()===saved.note&&app.vault.getFiles().length===saved.files&&JSON.stringify(plugin.shortcutRuns.snapshot())===saved.history&&app.customCss.styleEl.textContent===saved.theme);
  return report;
 }finally{
  if(!saved.settingsWasOpen&&settingsOpen())app.setting.close();else if(saved.settingsWasOpen&&saved.settingsTab)app.setting.openTabById(saved.settingsTab);
  if(originalMermaid&&mermaidView?.mermaidPanel){await mermaidView.mermaidPanel.restoreSession(originalMermaid);plugin.workspaces.session('mermaid').diagram=originalMermaid;}
  if(JSON.stringify(plugin.settings)!==saved.settings){plugin.settings=JSON.parse(saved.settings);await plugin.saveSettings();}
  for(const view of plugin.workspaces.views())if(!saved.types.includes(view.getViewType()))view.leaf.detach();
  if(saved.visible)await plugin.open(saved.visible);
 }
}
evaluate(`(()=>{window.__emNativeViews={done:false};(${check.toString()})().then(report=>window.__emNativeViews={done:true,report}).catch(error=>window.__emNativeViews={done:true,error:error.stack});return true;})()`);
let done=false;for(let i=0;i<150;i++){const value=evaluate('window.__emNativeViews');if(value.done){done=true;if(value.error)throw Error(value.error);console.log(JSON.stringify(value.report,null,2));break;}await new Promise(resolve=>setTimeout(resolve,100));}if(!done)throw Error('Native views check timed out.');evaluate('delete window.__emNativeViews');
