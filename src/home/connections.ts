import {SecretComponent,Setting,type ButtonComponent} from 'obsidian';
import {t} from '../i18n';
import type {SettingsContext} from '../ui/settings/context';
import {articles,client,failure,workspaceForHome} from './api';
import {origin} from './links';
import type {HomeSettings} from './model';
import {calendars,inWorkspace,selectedWorkspace,sources,taskLists,workspaces,type Choice,type ScopedChoice,type Source,type Workspace} from './catalog';
import {rowLimit} from './sizes';
import {exportTheme} from './theme';
import {button} from '../ui/helpers';

type Page='todo'|'read'|'schedule';
interface Choices {spaces?:Workspace[];views?:ScopedChoice[];projects?:ScopedChoice[];feeds?:Source[];calendars?:Choice[]}
interface Snapshot {url:string;key:string;workspace:string;choices:Choices;time:number}
const memory=new WeakMap<SettingsContext['controller'],Map<Page,Snapshot>>();

function resetWorkspace(h:HomeSettings){
 h.todo.list=h.todo.secondList='';
 // A restricted calendar selection must not silently switch to all calendars.
 if(h.schedule.visibleCalendarIds!==null)h.schedule.visibleCalendarIds=[];
}
function selection(host:HTMLElement,label:string,empty:string,choices:Choice[]|undefined,value:string,set:(v:string)=>void){
 const row=new Setting(host).setClass('em-home-field').setName(label);
 if(value&&choices&&!choices.some(c=>c.id===value))row.settingEl.title=t('home.filterUnavailable');
 if(!choices?.length&&!value){
  row.setDesc(empty);return row;
 }
 row.addDropdown(d=>{
  d.addOption('',empty);
  for(const item of choices??[])d.addOption(item.id,item.name);
  if(value&&!choices?.some(c=>c.id===value))d.addOption(value,t(choices?'home.unavailable':'home.selected'));
  d.selectEl.setAttribute('aria-label',label);d.setValue(value).onChange(set);
 });
 return row;
}
function renderChoices(ctx:SettingsContext,page:Page,host:HTMLElement,options:Choices){
 host.empty();
 const h=ctx.draft.home!,{todo,read,schedule}=h;
 const refresh=()=>{
  const active=host.ownerDocument.activeElement;
  const label=host.contains(active)?active?.getAttribute('aria-label'):null;
  ctx.changed();renderChoices(ctx,page,host,options);
  if(label)Array.from(host.querySelectorAll('select')).find(s=>s.getAttribute('aria-label')===label)?.focus({preventScroll:true});
 };
 if(page==='todo'){
  const spaces=options.spaces??[],space=selectedWorkspace(spaces,todo.workspaceId);
  if(!options.spaces)return;
  if(!spaces.length){host.createEl('p',{text:t('home.noWorkspace')});return;}
  if(spaces.length>1||todo.workspaceId){
   selection(host,t('home.workspace'),t('home.choose'),spaces,todo.workspaceId,v=>{
    if(v!==todo.workspaceId){
     const next=selectedWorkspace(spaces,v);
     if(next?.id!==space?.id)resetWorkspace(h);
     todo.workspaceId=v;refresh();
    }
   }).setDesc(t(space?'home.workspaceHint':'home.chooseWorkspace'));
  }else if(space)new Setting(host).setName(t('home.workspace')).setDesc(space.name);
  if(!space)return;
  const projects=inWorkspace(options.projects??[],space);
  const views=inWorkspace(options.views??[],space);
  const choices=[{id:'inbox',name:t('home.inbox')},...projects.map(p=>({id:p.id,name:p.name})),...views.map(v=>({id:v.id,name:t('home.savedList')+' · '+v.name}))];
  selection(host,t('home.taskList'),t('home.openTasks'),choices,todo.list,v=>{
   todo.list=v;if(v===todo.secondList)todo.secondList='';refresh();
  }).setDesc(t('home.listHint'));
  if(todo.secondList||choices.length>1){
   const extra=host.createEl('details');extra.open=!!todo.secondList;
   extra.createEl('summary',{text:t('home.secondList')});
   selection(extra,t('home.taskList'),t('home.noView'),choices.filter(i=>i.id!==todo.list),todo.secondList,v=>{todo.secondList=v;ctx.changed();});
  }
 }else if(page==='read'){
  if(!options.feeds)return;
  if(!options.feeds.length&&!read.folderId&&!read.sourceId){host.createEl('p',{text:t('home.noSource')});return;}
  const folders=[...new Set(options.feeds.map(s=>s.folder).filter(Boolean))].sort().map(id=>({id,name:id}));
  if(folders.length||read.folderId)selection(host,t('home.readFolder'),t('home.allFolders'),folders,read.folderId,v=>{
   read.folderId=v;
   if(v&&!options.feeds?.some(s=>s.id===read.sourceId&&s.folder===v))read.sourceId='';
   refresh();
  }).setDesc(t('home.filterHint'));
  else host.createEl('p',{text:t('home.noFolders'),cls:'em-muted'});
  selection(host,t('home.source'),t('home.allSources'),options.feeds?.filter(s=>!read.folderId||s.folder===read.folderId),read.sourceId,v=>{read.sourceId=v;ctx.changed();});
 }else{
  if(!options.calendars)return;
  if(!options.calendars.length)host.createEl('p',{text:t('home.calendarNoData'),cls:'em-muted'});
  new Setting(host).setName(t('home.allCalendars')).addToggle(d=>d.setValue(schedule.visibleCalendarIds===null).onChange(all=>{
   schedule.visibleCalendarIds=all?null:[];refresh();
  }));
  if(schedule.visibleCalendarIds!==null){
   const known=new Set(options.calendars.map(c=>c.id));
   const hint=host.createDiv({cls:'em-muted',attr:{role:'status'}});
   const summary=()=>{
    const ids=schedule.visibleCalendarIds??[];
    hint.setText(!ids.length?t('home.noSelection'):ids.some(id=>!known.has(id))?t('home.calendarMissing'):'');
   };
   summary();
   for(const {id,name} of options.calendars){
    new Setting(host).setName(name).addToggle(d=>d.setValue(schedule.visibleCalendarIds!.includes(id)).onChange(v=>{
     const selected=new Set(schedule.visibleCalendarIds);
     if(v)selected.add(id);else selected.delete(id);
     schedule.visibleCalendarIds=[...selected].filter(id=>known.has(id));summary();ctx.changed();
    }));
   }
  }
 }
}

export function connectionSettings(ctx:SettingsContext,page:Page){
 const {controller,host}=ctx,app=controller.app,h=ctx.draft.home!,kind=page==='read'?'read':'todo',c=h[kind];
 const cache=memory.get(controller)??new Map<Page,Snapshot>();
 memory.set(controller,cache);
 let pending:AbortController|undefined,deepInput:HTMLInputElement|undefined;
 ctx.register?.(()=>{pending?.abort();pending=undefined;});
 function reset(){
  cache.delete(page);
  if(kind==='todo')cache.delete('schedule');
  pending?.abort();pending=undefined;
  status.empty();status.removeClass('em-error');controls.empty();showSetup();
 }
 if(page!=='schedule'){
  new Setting(host).setName(t('home.login')).setHeading();
  const url=new Setting(host).setClass('em-home-field').setName(t('home.url')).setDesc(t('home.urlHint'));
  const key=new Setting(host).setClass('em-home-field').setName(t(kind==='todo'?'home.todoKey':'home.readKey')).setDesc(t(kind==='todo'?'home.todoHelp':'home.readHelp'));
  const picker=new SecretComponent(app,key.controlEl).setValue(c.secretId).onChange(v=>{
   if(c.secretId===(v??''))return;
   c.secretId=v??'';reset();ctx.changed();
  });
  url.addText(field=>field.setPlaceholder(kind==='todo'?'https://todo.example.org':'https://read.example.org').setValue(c.baseUrl).onChange(value=>{
   const next=value.trim();
   if(c.baseUrl===next)return;
   try{
    if(origin(next)===origin(c.baseUrl)){c.baseUrl=next;ctx.changed();return;}
   }catch{/* An incomplete address cannot reuse the previous key. */}
   c.baseUrl=next;c.secretId='';picker.setValue('');
   if(deepInput)deepInput.value='';
   if(kind==='todo'){
    h.todo.workspaceId=h.todo.taskUrlPattern='';
    resetWorkspace(h);
   }else h.read.sourceId=h.read.folderId=h.read.itemUrlPattern='';
   reset();ctx.changed();
  }));
  new Setting(host).setName(t('home.connect')).setDesc(t('home.privacy')).addToggle(toggle=>toggle.setValue(c.enabled).onChange(v=>{
   c.enabled=v;reset();ctx.changed();
  }));
 }
 const line=new Setting(host).setClass('em-home-field').setName(t(page==='schedule'?'home.calendars':kind==='read'?'home.readTest':'home.todoTest'));
 const status=host.createDiv({attr:{role:'status','aria-live':'polite'}});
 const controls=host.createDiv();
 const workspace=page==='schedule'?h.todo.workspaceId:'';
 const stored=controller.settings().home?.[kind],last=cache.get(page);
 const saved=last&&last.url===c.baseUrl&&last.key===c.secretId&&last.workspace===workspace&&Date.now()-last.time<60000?last:undefined;
 function showSetup(){
  let problem='';
  if(page==='schedule'&&(!c.enabled||!c.baseUrl||!c.secretId))problem=t('home.scheduleOff');
  else if(!c.enabled)problem=t('home.enableFirst');
  else if(!c.baseUrl)problem=t('home.addressError');
  else if(!c.secretId)problem=t('home.noKey');
  load.setDisabled(!!problem);
  line.setDesc(problem||t(page==='schedule'?'home.calendarHint':'home.connectionReady'));
  return !problem;
 }
 if(page!=='schedule')new Setting(host).setHeading().setName(t('home.readScope'));
 if(page==='read'){
  new Setting(host).setName(t('home.readMode')).setClass('em-home-field').setDesc(t('home.readerHelp')).addDropdown(d=>d.addOption('preview',t('home.readPreview')).addOption('list',t('home.readList')).addOption('reader',t('home.reader')).setValue(h.read.mode).onChange(v=>{
   h.read.mode=v==='reader'||v==='preview'?v:'list';limit.settingEl.toggle(h.read.mode==='list');ctx.changed();
  }));
 }
 let load:ButtonComponent;
 line.addButton(b=>{load=b;b.setButtonText(t(page==='schedule'?'home.loadCalendars':'home.test')).onClick(()=>run(true));});
 async function run(test:boolean){
  const b=load;
  if(pending||!showSetup())return;
  const request=pending=new AbortController();
  const timer=window.setTimeout(()=>request.abort(),15000);
  const get=client(app,h,kind,request.signal),options:Choices={};
  const snapshot={url:c.baseUrl,key:c.secretId,workspace,choices:options,time:Date.now()};
  b.setDisabled(true);status.removeClass('em-error');status.setText(t('home.loading'));
  const errors:string[]=[];
  async function attempt(label:string,run:()=>Promise<void>){
   if(request.signal.aborted)return;
   try{await run();}catch(error){errors.push(label+' · '+failure(error));}
  }
  try{
   if(page==='todo'){
    await attempt(t('home.workspace'),async()=>{options.spaces=workspaces(await get('workspaces'));});
    if(options.spaces)await Promise.all([
     attempt(t('home.projects'),async()=>{options.projects=taskLists(await get('projects'),'project');}),
     attempt(t('home.savedList'),async()=>{options.views=taskLists(await get('views'),'view');}),
    ]);
   }else if(page==='read'){
    if(test)await attempt(t('home.read'),async()=>{articles(await get('items',{show:'unread',order:'newest',limit:'1'}));});
    await attempt(t('home.source'),async()=>{options.feeds=sources(await get('sources'));});
   }else await attempt(t('home.schedule'),async()=>{
    const scope=await workspaceForHome(get,workspace);
    options.calendars=calendars(await get('calendar-feeds/subscriptions'),scope);
   });
   if(pending!==request||snapshot.url!==c.baseUrl||snapshot.key!==c.secretId)return;
   if(!errors.length)cache.set(page,snapshot);else cache.delete(page);
   line.setDesc('');
   status.setText(errors.length?errors.join(' '):test?t('home.connected'):'');
   status.toggleClass('em-error',!!errors.length);
   renderChoices(ctx,page,controls,options);
  }finally{
   window.clearTimeout(timer);
   if(pending===request){pending=undefined;b.setDisabled(false);}
  }
 }
 if(showSetup()){
  if(saved){line.setDesc('');renderChoices(ctx,page,controls,saved.choices);}
  else if(stored?.enabled&&stored.secretId===c.secretId&&stored.baseUrl===c.baseUrl)void run(false);
 }
 if(page==='schedule')return;
 const limit=rowLimit(ctx,t('home.limit'),c.previewLimit,v=>{c.previewLimit=v;});
 if(page==='read')limit.settingEl.toggle(h.read.mode==='list');
 const more=host.createEl('details');
 more.createEl('summary',{text:t('home.advanced')});
 new Setting(more).setClass('em-home-field').setName(t('home.deep')).setDesc(t('home.deepHint')).addText(field=>{
  deepInput=field.inputEl;
  field.setValue(kind==='todo'?h.todo.taskUrlPattern:h.read.itemUrlPattern).onChange(v=>{
   if(kind==='todo')h.todo.taskUrlPattern=v.trim();else h.read.itemUrlPattern=v.trim();
   ctx.changed();
  });
 });
 button(more,t('home.theme'),()=>{void controller.run(()=>exportTheme(host,app.isDarkMode()));});
}
