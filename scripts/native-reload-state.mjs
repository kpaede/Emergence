/** Runs inside Obsidian. Never print the returned user drafts or note contents. */
export async function captureReloadState(preserveSettingsDraft){
 const plugin=app.plugins.plugins.emergence,c=plugin?.controller,settingsTab=app.setting.pluginTabs.find(tab=>tab.id==='emergence');
 if(Object.keys(window).some(key=>key.startsWith('__em')&&key!=='__emReloadCapture'&&window[key]?.done===false)||window.__emAgencyCallbackSaved)throw Error('Eine native Oberflächenprüfung läuft noch.');
 if(c?.abort||c?.applyingIdea||c?.provider?.controllers?.size||c?.provider?.active||c?.provider?.pending instanceof Map&&[...c.provider.pending.values()].some(pending=>pending.size)||plugin?.shortcutRuns.items.some(run=>['preparing','running','partial'].includes(run.status)))throw Error('Eine Nutzeraktion oder Modellanfrage läuft noch.');
 if(settingsTab?.saving||settingsTab?.dirty&&(!preserveSettingsDraft||(app.setting.modalEl?.isConnected&&app.setting.modalEl.isShown())))throw Error('Ein Einstellungsentwurf wird bearbeitet oder gespeichert; Neuladen abgebrochen.');
 const views=plugin?.workspaces?.views()??app.workspace.getLeavesOfType('emergence-workspace').map(leaf=>leaf.view),legacy=views.some(view=>view.getViewType()==='emergence-workspace');
 for(const view of views)for(const panel of [view.mermaidPanel,view.argdownPanel,view.tetradPanel,view.companionPanel])if(panel&&(panel.dialogs?.size||panel.fullscreen||panel.graph?.editing||panel.graph?.saving||panel.graph?.interacting||panel.inserting||panel.creating||panel.tree?.editing||panel.reader?.editing||panel.native?.editing))throw Error('Ein Editor-Dialog oder eine Bearbeitung ist aktiv; Neuladen abgebrochen.');
 await settingsTab?.flushPreferences?.();await c?.fieldSelectionSave;await c?.profilePromptSave;
 for(const view of views){await view.graphPanel?.depthSave;await view.mermaidPanel?.flush();await view.argdownPanel?.flush();await view.tetradPanel?.flush();await view.companionPanel?.flush();}
 await plugin?.companionService.flush();
 const clone=value=>value===undefined?undefined:JSON.parse(JSON.stringify(value)),sessions={},opened=[];
 for(const [tab,session]of plugin?.workspaces?.sessions??[])sessions[tab]={panel:clone(session.panel),diagram:clone(session.diagram),companion:clone(session.companion),scroll:session.scroll};
 const diagramSnapshot=panel=>panel?.snapshotSession?.()??(panel?.active?{source:panel.source,history:clone(panel.history),binding:panel.binding?{path:panel.binding.file.path,index:panel.binding.index}:undefined,selected:panel.selected?[...panel.selected]:undefined,focus:panel.focus,showSource:panel.showSource}:undefined);
 for(const view of views){
  const tab=view.tab??'graph';opened.push({tab,visible:view.contentEl?.isShown()});
  const tabs=view.getViewType()==='emergence-workspace'?['companion','graph','analysis','mermaid','argdown','tetrad','search']:[tab];
  for(const kind of tabs){const panel=view[kind==='mermaid'?'mermaidPanel':kind==='argdown'?'argdownPanel':'tetradPanel'];
   sessions[kind]={panel:clone(view.state),scroll:view.panels?.get(kind)?.scrollTop??0,...(['mermaid','argdown','tetrad'].includes(kind)?{diagram:diagramSnapshot(panel)}:{}),...(kind==='companion'&&view.companionPanel?{companion:view.companionPanel.snapshotSession?.()??clone({path:view.companionPanel.path,sourcePath:view.companionPanel.sourcePath,creationMode:view.companionPanel.creationMode,selected:view.companionPanel.selected,pinned:view.companionPanel.pinned})}:{})};
  }
 }
 return {legacy,sessions,opened,review:clone(c?.review.snapshot?.()),status:c?.status,activePath:c?.activePath,settingsDraft:settingsTab?.dirty?clone({draft:settingsTab.draft,field:settingsTab.field,profileEditor:settingsTab.profileEditor,revision:settingsTab.revision}):null,theme:{name:app.customCss.theme,css:app.customCss.styleEl.textContent}};
}
export async function restoreReloadState(){
 const saved=window.__emReloadState,plugin=app.plugins.plugins.emergence,c=plugin.controller;if(!saved)return;
 if(saved.theme?.css&&app.customCss.theme===saved.theme.name&&!app.customCss.styleEl.textContent){app.customCss.csscache.set(app.customCss.getThemePath(saved.theme.name),saved.theme.css);await app.customCss.loadTheme(saved.theme.css);}
 await plugin.workspaces.migrate();
 for(const [tab,session]of Object.entries(saved.sessions))Object.assign(plugin.workspaces.session(tab),session);
 if(saved.review)c.review.restore(saved.review);if(saved.status)c.status=saved.status;if(saved.activePath)c.activePath=saved.activePath;
 if(saved.settingsDraft){const tab=app.setting.pluginTabs.find(tab=>tab.id==='emergence');if(!tab||tab.dirty)throw Error('Der Einstellungsentwurf konnte nicht sicher wiederhergestellt werden.');Object.assign(tab,saved.settingsDraft,{dirty:true});}
 // The first migration opens the chosen bundle; later reloads preserve exactly the existing leaves.
 if(saved.legacy)await plugin.open();
 for(const leaf of app.workspace.getLeavesOfType('emergence-companion').concat(...['graph','agency','mermaid','argdown','tetrad','search'].map(kind=>app.workspace.getLeavesOfType('emergence-'+kind)))){
  await leaf.loadIfDeferred();const view=leaf.view;if(typeof view.update!=='function')throw Error('An Emergence view could not be loaded; captured drafts remain available.');const session=plugin.workspaces.session(view.tab);view.state=session.panel;
  const diagram=view.mermaidPanel??view.argdownPanel??view.tetradPanel;if(diagram&&session.diagram)await diagram.restoreSession(session.diagram);
  if(view.companionPanel&&session.companion){view.companionPanel.restoreSession(session.companion);view.companionPanel.context();}
  view.fingerprint='';view.update(true);const panel=view.panels.get(view.tab);if(panel)panel.scrollTop=session.scroll??0;
 }
 const target=saved.opened.find(view=>view.visible)?.tab;if(target&&c.settings().features?.[target==='analysis'?'fieldIdeas':target]!==false)await plugin.open(target);
 c.notify();delete window.__emReloadState;
}
