import {FuzzySuggestModal,Modal,Notice,Setting,type App} from 'obsidian';
import {t} from '../i18n';
import type EmergencePlugin from '../main';
import {errorMessage} from '../util';
import {actionName,collection,collectionName,portalName} from './model';
import type {SettingsContext} from '../ui/settings/context';
import {EntryList} from './entry-list';
import {TagIndex} from './collections';
import {sizeSettings,rowLimit,editorHeight} from './sizes';
import {googleDay} from './links';
import {connectionSettings} from './connections';
import {button} from '../ui/helpers';

export class Picker extends FuzzySuggestModal<string>{
 constructor(app:App,private values:string[],private select:(value:string)=>void){super(app);}
 getItems(){return this.values;}
 getItemText(item:string){return item||'/';}
 onChooseItem(item:string){this.select(item);}
}
export function folders(app:App){return app.vault.getAllFolders(true).map(f=>f.isRoot()?'':f.path);}
export class NameModal extends Modal {
 constructor(app:App,private folder:string,private submit:(title:string)=>Promise<void>){super(app);}
 onOpen(){
  this.setTitle(t('home.new'));
  let name='',busy=false;
  const form=this.contentEl.createEl('form');
  new Setting(form).setName(t('home.name')).setDesc(this.folder||'/').addText(field=>{field.onChange(value=>{name=value;});field.inputEl.focus();});
  const save=form.createEl('button',{cls:'mod-cta',text:t('home.new'),type:'submit'});
  form.onsubmit=event=>{
   event.preventDefault();if(busy)return;busy=save.disabled=true;
   void this.submit(name).then(()=>this.close()).catch(error=>{busy=save.disabled=false;new Notice(errorMessage(error));});
  };
 }
}
export type HomeSection='areas'|'templates'|'portals'|'scratch'|'sizes'|'todo'|'schedule'|'read';
export type Page=HomeSection|'title';
export function pageTitle(page:Page){return t(`home.${page}`);}

// Guard the desktop settings shortcut. Native settings remain available without this host API.
export function configure(plugin:EmergencePlugin,page:Page='title'){
 const settings=(plugin.app as App&{setting?:{openPagePath?:(id:string,path:string[])=>unknown}}).setting;
 const path=[t('home.title')];if(page!=='title')path.push(pageTitle(page));
 if(!settings?.openPagePath?.(plugin.manifest.id,path))new Notice(t('home.first'));
}
export class HomeEditor {
 private tags?:TagIndex;
 private entries=new EntryList(dirty=>this.onRefresh(dirty));
 private get app(){return this.ctx.controller.app;}
 constructor(private ctx:SettingsContext,private page:HomeSection){}
 render(){
  const body=this.ctx.host,h=this.ctx.draft.home!;
  body.addClass('em-home-settings');
  const changed=()=>this.ctx.changed();
  const {field,toggle,pick,notes}=this.fields(body);
  if(this.page==='sizes'){
   sizeSettings(this.ctx);
  }else if(this.page==='scratch'){
   const file=pick(t('home.scratch'),h.scratchPath,notes,v=>{h.scratchPath=v||null;});
   file.setDesc(h.scratchPath?(this.app.vault.getFileByPath(h.scratchPath)?h.scratchPath:t('home.missing')+' '+h.scratchPath):t('home.noScratch'));
   body.createEl('p',{text:t('home.scratchHelp'),cls:'em-muted'});
   editorHeight(this.ctx);
  }else if(this.page==='templates'){
   body.createEl('p',{text:t('home.templateHelp'),cls:'em-muted'});
   this.entries.render(body,{
    items:h.quickActions,name:actionName,
    description:a=>[a.enabled?'':t('home.inactive'),a.templatePath||t('home.chooseTemplate'),a.folder===null?'':a.folder||'/'].filter(Boolean).join(' · '),
    edit:(host,a)=>{
     const {field,toggle,pick,target}=this.fields(host);
     toggle(t('home.active'),a.enabled,v=>{a.enabled=v;});
     field(t('home.name'),a.label,v=>{a.label=v;});
     pick(t('home.template'),a.templatePath,notes,v=>{a.templatePath=v;});
     target(a.folder,v=>{a.folder=v;});
    }
   });
   button(body,t('home.add'),()=>new Picker(this.app,notes(),templatePath=>{
    const id=crypto.randomUUID();
    h.quickActions.push({id,label:'',templatePath,folder:null,enabled:true});this.entries.open(id);
   }).open());
  }else if(this.page==='portals'){
   const common=new Setting(body).setName(t('home.default'));
   common.setClass('em-home-field');
   common.addDropdown(d=>{
    d.addOption('',t('home.noDefault'));
    for(const p of h.portals){
     const label=portalName(p);
     const duplicate=h.portals.some(other=>other!==p&&portalName(other)===label);
     d.addOption(p.id,duplicate?label+' · '+p.notePath:label);
    }
    d.selectEl.setAttribute('aria-label',t('home.default'));
    d.setValue(h.defaultPortalId??'').onChange(v=>{h.defaultPortalId=v||null;changed();});
   });
   this.entries.render(body,{
    items:h.portals,name:portalName,description:p=>p.notePath,
    remove:p=>{if(h.defaultPortalId===p.id)h.defaultPortalId=null;},
    edit:(host,p)=>{
     const {field,pick}=this.fields(host);
     field(t('home.name'),p.label,v=>{p.label=v;}).setDesc(t('home.filenameHint'));
     pick(t('home.chooseNote'),p.notePath,notes,v=>{p.notePath=v;});
    }
   });
   button(body,t('home.add'),()=>new Picker(this.app,notes(),notePath=>{
    const id=crypto.randomUUID();h.portals.push({id,notePath,label:''});this.entries.open(id);
   }).open());
  }else if(this.page==='areas'){
   this.entries.render(body,{
    items:h.collections,name:collectionName,
    description:c=>[c.tag||t('home.chooseTag'),t('home.entryLimit',{count:c.limit})].join(' · '),
    edit:(host,c)=>{
     const {field,toggle,target}=this.fields(host);
     field(t('home.name'),c.label,v=>{c.label=v;});
     field(t('home.tag'),c.tag,v=>{c.tag=v;}).addButton(b=>b.setButtonText(t('home.choose')).onClick(()=>{
      if(!this.tags){this.tags=new TagIndex(this.app);this.tags.start();}
      new Picker(this.app,this.tags.choices,v=>{c.tag=v;this.onRefresh();}).open();
     }));
     target(c.createFolder,v=>{c.createFolder=v;});
     toggle(t('home.nested'),c.includeNestedTags,v=>{c.includeNestedTags=v;});
     toggle(t('home.progress'),c.showProgress,v=>{c.showProgress=v;}).setDesc(t('home.progressHelp'));
     rowLimit({...this.ctx,host},t('home.limit'),c.limit,v=>{c.limit=v;});
     new Setting(host).setClass('em-home-field').setName(t('home.sort')).addDropdown(d=>d.addOptions({'modified-desc':t('home.modified'),'created-desc':t('home.created'),'title-asc':t('home.alphabet')}).setValue(c.sort).onChange(v=>{c.sort=v as typeof c.sort;changed();}));
     for(const key of ['includeFolders','excludeFolders'] as const){
      const paths=c[key];
      const line=new Setting(host).setClass('em-home-paths').setName(t(key==='includeFolders'?'home.include':'home.exclude'));
      line.addButton(b=>b.setButtonText(t('home.add')).onClick(()=>new Picker(this.app,folders(this.app),v=>{if(!paths.includes(v))paths.push(v);this.onRefresh();}).open()));
      paths.forEach((path,i)=>{line.addButton(b=>b.setButtonText((path||'/')+' ×').setTooltip(t('home.remove')+' · '+(path||'/')).onClick(()=>{paths.splice(i,1);this.onRefresh();}));});
     }
    }
   });
   button(body,t('home.add'),()=>{const id=crypto.randomUUID();h.collections.push(collection(id));this.entries.open(id);});
  }else if(this.page==='schedule'){
   const s=h.schedule;
   new Setting(body).setHeading().setName(t('home.calendarData'));
   body.createEl('p',{text:t('home.calendarConnection'),cls:'em-muted'});
   connectionSettings(this.ctx,'schedule');
   new Setting(body).setHeading().setName(t('home.calendarGroup'));
   toggle(t('home.compact'),s.mode==='compact',v=>{s.mode=v?'compact':'timeline';});
   field(t('home.zone'),s.timezone==='system'?'':s.timezone,v=>{s.timezone=v||'system';}).setDesc(t('home.zoneHelp'));
   new Setting(body).setHeading().setName(t('home.calendarLinks'));
   for(const mobile of [false,true]){
    const key=mobile?'calendarUrlMobile':'calendarUrlDesktop';
    let custom=s[key]!==googleDay?s[key]:'';
    const initial=!s[key]?'auto':s[key]===googleDay?'google':'custom';
    const line=new Setting(body).setClass('em-home-field').setName(t(mobile?'home.calendarMobile':'home.calendarDesktop'))
     .setDesc(t(mobile?'home.mobileHint':'home.calendarTargetHint'));
    const address=field(t('home.customDay'),custom,v=>{custom=v;s[key]=v;})
     .setDesc(t('home.customDayHelp'));
    address.settingEl.toggle(initial==='custom');
    line.addDropdown(d=>d.addOption('auto',t(mobile?'home.sameCalendar':'home.calendarAuto'))
     .addOption('google',t('home.googleCalendar')).addOption('custom',t('home.customDay'))
     .setValue(initial).onChange(v=>{
      address.settingEl.toggle(v==='custom');
      s[key]=v==='google'?googleDay:v==='custom'?custom:'';
      changed();
     }));
   }
  }else{
   connectionSettings(this.ctx,this.page);
  }
 }
 private fields(form:HTMLElement){
  const changed=()=>this.ctx.changed();
  const field=(label:string,value:string,set:(v:string)=>void)=>new Setting(form).setClass('em-home-field').setName(label).addText(el=>{
   el.inputEl.setAttribute('aria-label',label);
   el.setValue(value).onChange(v=>{set(v.trim());changed();});
  });
  const toggle=(label:string,value:boolean,set:(v:boolean)=>void)=>new Setting(form).setName(label).addToggle(el=>el.setValue(value).onChange(v=>{set(v);changed();}));
  const pick=(title:string,value:string|null,values:()=>string[],set:(v:string)=>void)=>{
   const line=new Setting(form).setName(title).setDesc(value??'');
   line.addButton(b=>b.setButtonText(t(value&&this.page==='scratch'?'home.switchFile':'home.choose')).onClick(()=>new Picker(this.app,values(),v=>{set(v);this.onRefresh();}).open()));
   if(value&&this.page!=='portals')line.addExtraButton(b=>b.setIcon('x').setTooltip(t('home.remove')).onClick(()=>{set('');this.onRefresh();}));
   return line;
  };
  const notes=()=>this.app.vault.getMarkdownFiles().map(f=>f.path);
  const target=(value:string|null,set:(v:string|null)=>void)=>{
   const line=new Setting(form).setName(t('home.folder')).setDesc(value===null?t(this.page==='areas'?'home.firstFolder':'home.chooseOnCreate'):value||'/');
   line.addButton(b=>b.setButtonText(t('home.choose')).onClick(()=>new Picker(this.app,folders(this.app),v=>{set(v);this.onRefresh();}).open()));
   if(value!==null)line.addExtraButton(b=>b.setIcon('x').setTooltip(t('home.remove')).onClick(()=>{set(null);this.onRefresh();}));
  };
  return {field,toggle,pick,notes,target};
 }
 private onRefresh(dirty=true){
  if(dirty)this.ctx.changed();
  this.ctx.host.empty();this.render();
 }
}
