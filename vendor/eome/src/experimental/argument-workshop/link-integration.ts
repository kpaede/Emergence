import { around } from 'monkey-around';
import { MarkdownView, type Plugin, type TFile } from 'obsidian';
import { readWorkshop, refreshLabels } from './codec';
import { commitDocument } from '../../storage/document-writer';

export function registerLinkUpdates(plugin:Plugin) {
  const {app}=plugin;
  if(!app.metadataCache?.on) return;
  const timers=new Map<TFile,number>();
  const cancel=(file:TFile)=>{window.clearTimeout(timers.get(file));timers.delete(file);};
  plugin.register(()=>{for(const file of timers.keys()) cancel(file);});
  // Obsidian supplies the saved revision. Never scan the vault or write
  // a half-typed buffer. Invalid revisions are left for the editor to fix.
  plugin.registerEvent(app.metadataCache.on('changed',(file,source,cache)=>{
    cancel(file);
    if(!source.includes('](#^') || !(cache.frontmatter?.['eome-view']==='workshop' || String(cache.frontmatter?.['eome-outline-format'])==='2')) return;
    timers.set(file,window.setTimeout(()=>{
      timers.delete(file);
      const after=refreshLabels(source);
      if(source===after || app.workspace.getLeavesOfType('markdown').some(l=>{
        const v=l.view as MarkdownView;
        return v.file===file && v.editor.getValue()!==source.replace(/\r\n/g,'\n');
      })) return;
      void commitDocument(app,file,source,after).catch(()=>{/* CAS reports conflicts. */});
    },450));
  }));
  const workspace=app.workspace;
  plugin.register(around(workspace,{
    openLinkText:next=>async function(link,sourcePath,newLeaf,state) {
      const match=/^([^#]*)#\^([a-zA-Z][a-zA-Z0-9-]*)$/.exec(link);
      const fallback=()=>next.call(workspace,link,sourcePath,newLeaf,state);
      if(!match || newLeaf) return fallback();
      const file=match[1]?app.metadataCache.getFirstLinkpathDest(match[1],sourcePath):app.vault.getFileByPath(sourcePath);
      if(!file || file.extension!=='md') return fallback();
      const cache=app.metadataCache.getFileCache(file);
      if(cache?.blocks?.[match[2]] || !(cache?.frontmatter?.['eome-view']==='workshop'||String(cache?.frontmatter?.['eome-outline-format'])==='2')) return fallback();
      const active=workspace.activeLeaf?.view as (MarkdownView & {selectWorkshopCard?(id:string):void;selectNode?(line:number):void})|undefined;
      const source=active?.file===file && active instanceof MarkdownView ? active.editor.getValue() : await app.vault.cachedRead(file);
      let doc;
      try {doc=readWorkshop(source);} catch {return fallback();}
      const card=doc.definitions.get(match[2]) ?? doc.cards.find(c=>c.properties.placement===match[2]);
      if(!card || card.transient) return fallback();
      const line=card.node.line-Number(doc.implicitFormat);
      if(active?.file===file) {
        if(active.selectWorkshopCard) return active.selectWorkshopCard(card.properties.placement);
        if(active.selectNode) return active.selectNode(line);
        if(active instanceof MarkdownView && active.getMode()==='source') {
          const pos={line,ch:0};
          active.editor.setCursor(pos);
          active.editor.scrollIntoView({from:pos,to:pos},true);
          return;
        }
      }
      await workspace.getLeaf(false).openFile(file,{...state,eState:{...state?.eState,line}});
    }
  }));
}
