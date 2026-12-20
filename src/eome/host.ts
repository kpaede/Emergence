import {registerWorkshopBlocks,workshopProcessor} from './note-controls';
import {Plugin,type App,type Events,type WorkspaceLeaf} from 'obsidian';
import {constructHostedView,type HostedCallbacks} from '../companion/hosted-view';
import type {NativePlugin,NativeRuntimeApp,NativeView} from '../companion/native-types';
import type {Locale} from '../i18n';
import {MindmapPlugin,MindmapView,WorkshopView,setNotation,refreshLabels,setLanguage,projectMarkdown,readWorkshop} from './engine.mjs';

class EmbedRegistration extends Plugin {}

/** All registrations use the Emergence command namespace and unload lifecycle. */
export class EomeHost extends MindmapPlugin {
  setEomeNotation(value:Locale):void{setNotation(value);}
  updateSectionLinks(raw:string):string {
    const prefix='---\neome-outline-format: 2\n---\n';
    const markers=new Map<number,string>();
    const nl=raw.includes('\r\n')?'\r\n':'\n';
    const body=raw.split(nl).map((line,i)=>line.replace(/^(\t*- .*?)( <!-- em-note:[a-zA-Z0-9-]+ -->)$/u,(_match:string,content:string,marker:string)=>{
      markers.set(i,marker);return content;
    })).join('\n');
    return refreshLabels(prefix+body).slice(prefix.length).split('\n').map((line,i)=>line+(markers.get(i)??'')).join(nl);
  }
  setEomeLanguage(language:Locale):void { setLanguage(language); }

  workshopPlacements(source:string):string[] {
    return readWorkshop(projectMarkdown(source)).cards.map(card=>card.properties.placement);
  }

  createSectionEditor(kind:'eome'|'workshop', leaf:WorkspaceLeaf, app:App, openMarkdown:()=>void, callbacks:HostedCallbacks):NativeView {
    const scoped = Object.create(this) as NativePlugin;
    scoped.app = app;
    scoped.openMarkdownReplacingLeaf = openMarkdown;
    const base = kind === 'workshop' ? WorkshopView : MindmapView;
    return constructHostedView(base, leaf, scoped, kind, callbacks);
  }

  initializeEome(language:Locale):void {
    this.setEomeLanguage(language);
    registerWorkshopBlocks(this);
    const registry = (this.app as NativeRuntimeApp).viewRegistry as NativeRuntimeApp['viewRegistry'] & Events;
    this.registerEditor((language, handler) => {
      // Standalone EOME registers its view before its Markdown fence. Hand off
      // synchronously on enable, reclaim after its unload callbacks have run.
      const type = language === 'mindmap-eome' ? 'mindmap-view' : 'eome-argument-workshop';
      let owner:Plugin|undefined;
      let disposed = false;
      const sync = () => {
        if (disposed) return;
        if (registry.getViewCreatorByType(type)) {
          if (owner) this.removeChild(owner);
          owner = undefined;
        } else if (!owner) {
          owner = this.addChild(new EmbedRegistration(this.app, this.manifest));
          owner.registerMarkdownCodeBlockProcessor(language,language==='argument-workshop-eome'?workshopProcessor(this,handler):handler);
        }
      };
      this.registerEvent(registry.on('view-registered', id => { if (id === type) sync(); }));
      this.registerEvent(registry.on('view-unregistered', id => { if (id === type) queueMicrotask(sync); }));
      this.register(() => { disposed = true; });
      sync();
    }, type => !registry.getViewCreatorByType(type.replace(/^emergence-/, '')));
  }
}
