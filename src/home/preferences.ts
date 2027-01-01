import type {Setting,SettingDefinitionItem,SettingDefinitionPage} from 'obsidian';
import {t} from '../i18n';
import type EmergencePlugin from '../main';
import {button} from '../ui/helpers';
import {errorMessage} from '../util';
import {HomeEditor,pageTitle,type HomeSection} from './settings';
import {HomeDraft} from './settings-draft';

type Mount={page:HomeSection;draw:()=>void;dispose:()=>void;update:()=>void};
type Lock={busy:()=>boolean;set:(busy:boolean)=>void};

/** Native navigable pages, with one independent, explicit draft per page. */
export class HomePreferences {
 private drafts=new Map<HomeSection,HomeDraft>();
 private mounts=new Set<Mount>();
 constructor(private plugin:EmergencePlugin,private lock:Lock){}
 definitions():SettingDefinitionItem[]{
  const page=(key:HomeSection,aliases:string[]):SettingDefinitionPage=>({
   type:'page',name:pageTitle(key),desc:t(`home.page.${key}`),
   displayValue:()=>this.drafts.get(key)?.dirty?t('settings.unsaved_changes'):'',
   items:[{name:pageTitle(key),aliases,render:setting=>this.mount(setting,key)}]
  });
  return [
   {name:t('home.enabled'),desc:t('home.enabledHelp'),control:{type:'toggle',key:'home_enabled',defaultValue:false,disabled:this.lock.busy}},
   {name:t('home.startup'),desc:t('home.startupHelp'),control:{type:'toggle',key:'home_openOnStartup',defaultValue:false,disabled:()=>this.lock.busy()||!this.plugin.settings.home?.enabled}},
   {type:'group',heading:t('home.localGroup'),items:[
    page('areas',[t('home.tag'),t('home.nested'),t('home.progress'),'Notebook Navigator']),
    page('templates',[t('home.template'),t('home.folder'),'Templater']),
    page('portals',[t('home.default'),t('home.explore')]),
    page('scratch',[t('home.scratchLines'),t('home.new'),'Markdown']),
    page('sizes',[t('home.recent'),t('home.limit'),t('home.scratchLines')])
   ]},
   {type:'group',heading:t('home.connectedGroup'),items:[
    page('todo',['OpenTodo',t('home.workspace'),t('home.taskList'),t('home.todoKey'),t('home.secondList')]),
    page('schedule',[t('home.calendar'),t('home.zone'),t('home.googleCalendar'),t('home.compact')]),
    page('read',['OpenTodo Read',t('home.readFolder'),t('home.source'),t('home.reader'),t('home.readKey')])
   ]}
  ];
 }
 close(){for(const mount of this.mounts)mount.dispose();}
 update(){for(const mount of this.mounts)mount.update();}
 private mount(setting:Setting,page:HomeSection){
  const host=setting.settingEl;
  host.empty();host.removeClass('setting-item');host.addClass('em-settings','em-settings-editor','em-home-form');
  const body=host.createDiv({cls:'em-settings-body'}),footer=host.createDiv({cls:'em-settings-footer'});
  const message=footer.createDiv({cls:'em-muted',attr:{role:'status','aria-live':'polite'}});
  const actions=footer.createDiv({cls:'em-actions'});
  const cleanups:(()=>void)[]=[];
  const cleanup=()=>{for(const dispose of cleanups.splice(0))dispose();};
  let draft:HomeDraft;
  const report=(text:string,error=false)=>{
   message.setText(text);message.toggleClass('em-error',error);
   message.setAttribute('role',error?'alert':'status');
  };
  const reset=(text:string)=>{
   this.drafts.delete(page);
   for(const mounted of this.mounts)if(mounted.page===page)mounted.draw();
   report(text);
  };
  const discard=button(actions,t('settings.discard_draft'),()=>reset(t('settings.draft_discarded')));
  const save=button(actions,t('settings.save_changes'),()=>{void commit();});
  save.addClass('mod-cta');
  const update=()=>{save.disabled=discard.disabled=this.lock.busy()||!draft.dirty;body.inert=this.lock.busy();};
  const commit=async()=>{
   if(this.lock.busy()||!draft.dirty)return;
   try{
    const settings=this.plugin.settings,previous=settings.home!,next=draft.prepare(previous);
    this.lock.set(true);
    settings.home=next;
    try{await this.plugin.saveSettings();}
    catch(error){if(settings.home===next)settings.home=previous;throw error;}
    reset(t('settings.changes_saved'));
    this.plugin.home.refresh();
   }catch(error){report(errorMessage(error),true);}
   finally{this.lock.set(false);}
  };
  const draw=()=>{
   cleanup();body.empty();
   draft=this.drafts.get(page)??new HomeDraft(this.plugin.settings.home!);
   const form=draft;
   const changed=()=>{
    if(!this.mounts.has(mount)||form!==draft)return;
    if(draft.dirty)this.drafts.set(page,draft);else this.drafts.delete(page);
    update();report(draft.dirty?t('settings.unsaved_changes'):'');
   };
   new HomeEditor({host:body,controller:this.plugin.controller,draft:{...this.plugin.settings,home:draft.value},
    changed,refresh:()=>draw(),report,register:dispose=>cleanups.push(dispose)},page).render();
   update();report(draft.dirty?t('settings.unsaved_changes'):'');
  };
  const mount:Mount={page,draw,update,dispose:()=>{cleanup();this.mounts.delete(mount);}};
  this.mounts.add(mount);draw();
  return mount.dispose;
 }
}
