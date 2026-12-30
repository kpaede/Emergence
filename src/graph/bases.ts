import {BasesView,parseYaml,stringifyYaml,type Plugin,type App,type QueryController,type TFile} from 'obsidian';
import {t} from '../i18n';
import type {BaseSource} from './content';

export const compactView='emergence-links';
const registered=new WeakSet<App>();
// Only our view opts in to graph navigation. Native views keep their own clicks.
export const compactActions=new WeakMap<HTMLElement,(file:TFile,event:MouseEvent)=>void>();
export function basesReady(app:App):boolean{return registered.has(app);}

/** The host owns the controller and performs all filtering, formulas, ordering and grouping. */
export function registerGraphBases(plugin:Plugin):boolean{
 if(typeof plugin.registerBasesView!=='function'||typeof BasesView!=='function')return false;
 class CompactLinks extends BasesView{
  readonly type=compactView;
  constructor(controller:QueryController,private host:HTMLElement){super(controller);}
  onDataUpdated():void{
   this.host.empty();
   const body=this.host.createDiv({cls:'em-base-links'});
   const groups=this.data.groupedData;
   let groupIndex=0,entryIndex=0,list:HTMLElement|undefined;
   const page=()=>{
    let remaining=100;
    while(groupIndex<groups.length&&remaining>0){
     const group=groups[groupIndex]!;
     if(!list){
      if(group.hasKey())body.createDiv({cls:'em-base-group',text:group.key!.toString()});
      list=body.createDiv({cls:'em-base-row'});
     }
     while(remaining>0&&entryIndex<group.entries.length){
      const {file}=group.entries[entryIndex++]!;
      const link=list.createEl('a',{cls:'internal-link',text:file.basename,attr:{href:file.path,'data-href':file.path}});
      const activate=(event:MouseEvent)=>{
       if(event.button>1)return;
       event.preventDefault();event.stopPropagation();
       const embed=this.host.closest<HTMLElement>('.em-g-embed');
       const open=embed&&compactActions.get(embed);
       if(open&&file.extension==='md')open(file,event);
       else void this.app.workspace.getLeaf(event.button===1||event.ctrlKey||event.metaKey).openFile(file);
      };
      link.onclick=activate;link.onauxclick=activate;
      remaining--;
     }
     if(entryIndex===group.entries.length){groupIndex++;entryIndex=0;list=undefined;}
    }
    if(groupIndex<groups.length){
     const more=body.createEl('button',{text:t('common.more_notes')});
     more.onclick=()=>{more.remove();page();};
    }
   };
   if(this.data.data.length)page();else body.setText(t('settings.graphEmpty'));
  }
  onunload():void{this.host.empty();}
 }
 const ok=plugin.registerBasesView(compactView,{name:'Emergence · '+t('settings.graphCompact'),icon:'list',factory:(controller,host)=>new CompactLinks(controller,host)});
 if(ok){registered.add(plugin.app);plugin.register(()=>registered.delete(plugin.app));}
 return ok;
}

type View={name:string;type:string};
export function baseDefinition(yaml:string):{views:View[]}{
 const data:unknown=parseYaml(yaml);
 if(!data||typeof data!=='object'||!('views' in data)||!Array.isArray(data.views)||!data.views.length||
   !data.views.every((v:unknown)=>v&&typeof v==='object'&&'name' in v&&typeof v.name==='string'&&'type' in v&&typeof v.type==='string'))throw Error(t('settings.graphInvalidBase'));
 return data as {views:View[]};
}
export function embedLink(path:string,fragment:string):string{
 const part=fragment.trim().replace(/^#/u,'');
 if(!path||/[\r\n[\]|#]/u.test(path)||/[\r\n[\]|]/u.test(part))throw Error(t('settings.graphMissingFile'));
 return '![['+path+(part?'#'+part:'')+']]';
}
/** Prepare one temporary native code block. The source file is never edited. */
export function baseMarkdown(source:BaseSource,yaml:string):string{
 const data=baseDefinition(yaml);
 const view=source.view?data.views.find(v=>v.name===source.view):data.views[0];
 if(!view)throw Error(t('settings.graphInvalidBase'));
 if(!source.compact&&source.mode==='file')return embedLink(source.path,source.view);
 const text=stringifyYaml({...data,views:[source.compact?{...view,type:compactView}:view]});
 const fence='`'.repeat((text.match(/`+/gu)??[]).reduce((max,run)=>Math.max(max,run.length+1),3));
 return fence+'base\n'+text+'\n'+fence;
}
