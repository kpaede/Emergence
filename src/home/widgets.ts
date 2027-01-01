import {SourceNames} from './source-names';
import {Component,Notice,Platform,type App} from 'obsidian';
import {locale,t} from '../i18n';
import {Reader} from './reader';
import {externalAction,iconAction,settingsAction,emptyState,sectionHeader} from './controls';
import {taskLists} from './catalog';
import {button} from '../ui/helpers';
import {articles,calendarEvents,client,failure,HttpError,savedView,scheduleTasks,workspaceForHome} from './api';
import {entryLink,calendarDestination} from './links';
import {day,localZone,supported} from './timezone';
import {renderSchedule} from './schedule-view';
import type {Entry} from './schedule';
import type {HomeSettings} from './model';
import type {Page} from './settings';

type Kind='read'|'todo';

export class Widgets extends Component {
 private interval?:number;
 private requests=new Map<string,AbortController>();
 // An empty status is a successful result too. Polling must not restore loading rows.
 private loaded=new WeakSet<HTMLElement>();
 private snapshots=new WeakMap<HTMLElement,string>();
 private clockKey='';
 private retry=new Map<string,number>();
 private selected:string;
 private labels=new Map<string,string>();
 private names=new SourceNames();
 private reader?:Reader;
 private calendar:Entry[]=[];
 private tasks:Entry[]=[];
 private scheduleReady=false;
 private date='';
 private ticks=0;
 private title:HTMLElement;private strip:HTMLElement;private status:HTMLElement;private events:HTMLElement;
 private list:HTMLElement;private feeds:HTMLElement;private filters:HTMLElement;
 private active=false;
 private get zone(){return supported(this.h.schedule.timezone)?this.h.schedule.timezone:'system';}
 private time(ms:number){return new Date(ms).toLocaleTimeString(locale(),{hour:'2-digit',minute:'2-digit',hourCycle:'h23',timeZone:localZone(this.zone)});}
 constructor(private app:App,private h:HomeSettings,top:HTMLElement,todo:HTMLElement,read:HTMLElement,private setup:(page:Page)=>void){
  super();
  this.selected=h.todo.list;
  top.setAttribute('aria-label',t('home.schedule'));
  const line=top.createDiv({cls:'em-home-schedule-top'});
  this.title=line.createDiv();this.strip=line.createDiv({cls:'em-home-summary-grid'});
  const controls=line.createDiv({cls:'em-home-line em-home-controls'});
  externalAction(controls,t('home.calendar'),()=>this.launch(new Date()));
  iconAction(controls,'refresh-cw',t('home.refresh'),()=>this.refresh(true));
  settingsAction(controls,t('home.title'),()=>setup('title'));
  this.events=top.createDiv({cls:'em-home-horizon'});
  this.status=top.createDiv({cls:'em-home-muted',attr:{role:'status'}});
  for(const [host,kind] of [[todo,'todo'],[read,'read']] as const){
   const title=t(kind==='todo'?'home.todo':'home.read');
   const header=sectionHeader(host,title);
   if(h[kind].baseUrl)iconAction(header,'external-link',t('home.openApp',{title}),()=>this.open(kind));
  }
  this.filters=todo.createDiv({cls:'em-home-line'});
  this.list=todo.createDiv();
  if(h.todo.enabled)externalAction(todo,t('home.openTasksApp'),()=>this.open('todo'),true);
  if(h.read.enabled&&h.read.mode==='list')read.createDiv({cls:'em-home-muted',text:t('home.unread')});
  this.feeds=read.createDiv();
  const reading=h.read.enabled&&h.read.mode!=='list';
  read.toggleClass('em-home-reader-column',reading);
  if(reading){
   const reader=this.reader=new Reader(app,h,this.feeds,id=>this.open('read',id));
   this.register(()=>reader.destroy());
  }
  this.register(()=>this.visible(false));
 }
 visible(show:boolean){
  if(this.active===show)return;
  this.active=show;
  if(!show){
   this.reader?.stop();window.clearInterval(this.interval);
   for(const request of this.requests.values())request.abort();
   this.requests.clear();return;
  }
  this.refresh();
  this.interval=window.setInterval(()=>{
   const now=new Date();
   if(++this.ticks>=6||this.date!==day(now,this.zone))this.refresh();
   else if(this.title.dataset.minute!==this.time(+now))this.clock(now);
  },10000);
 }
 open(kind:Kind,id=''){
  const c=this.h[kind],pattern=kind==='todo'?this.h.todo.taskUrlPattern:this.h.read.itemUrlPattern;
  if(!c.baseUrl){this.setup(kind);return;}
  window.open(entryLink(c.baseUrl,kind,pattern,id),'_blank','noopener,noreferrer');
 }
 private launch(date:Date,event?:Entry){
  const destination=calendarDestination(this.h,date,this.zone,Platform.isMobile,event);
  if(!destination){new Notice(t('home.noCalendar'));return;}
  window.open(destination,'_blank','noopener,noreferrer');
 }
 private request<T>(key:string,host:HTMLElement,load:(signal:AbortSignal)=>Promise<T>,render:(data:T)=>void){
  if(!this.active||this.requests.has(key))return;
  if((this.retry.get(key)??0)>Date.now()){
   host.setText(t('home.wait'));
   if((key==='tasks'||key==='workspace')&&this.automatic){this.snapshots.delete(this.list);this.list.setText(t('home.wait'));}
   return;
  }
  const controller=new AbortController();this.requests.set(key,controller);
  if(!host.hasChildNodes()&&!this.loaded.has(host)){
   const source=key==='calendar'?t('home.calendarSource'):key==='tasks'?t('home.todo'):key==='workspace'?t('home.workspace'):'';
   host.setText((source?source+' · ':'')+t('home.loading'));
  }
  const timeout=window.setTimeout(()=>controller.abort(),15000);
  void load(controller.signal).then(result=>{
   if(this.requests.get(key)!==controller||controller.signal.aborted)return;
   this.loaded.add(host);
   if(key==='view'||key==='read'){
    if(!this.changed(host,result))return;
    host.empty();
   }else if(key==='workspace')host.empty();
   render(result);
  }).catch((error:unknown)=>{
   if(this.requests.get(key)!==controller)return;
   this.snapshots.delete(host);
   if(key.startsWith('label-'))this.labels.delete(key.slice(6));
   if(error instanceof HttpError&&error.status===429)this.retry.set(key,Date.now()+120000);
   const label=key==='calendar'?t('home.calendarSource'):key==='tasks'||key==='workspace'?t('home.todo'):'';
   host.setText((label?label+' · ':'')+failure(error));
   if(key==='workspace'||key==='tasks'&&this.automatic){
    if(this.automatic){this.snapshots.delete(this.list);this.list.setText(failure(error));}
    button(host,t('home.configure'),()=>this.setup('todo')).addClass('em-home-link');
   }
   if(key==='workspace'){
    this.status.querySelector('.em-home-tasks')?.empty();
    this.status.querySelector('.em-home-calendar')?.empty();
    this.scheduleReady=false;this.tasks=[];this.calendar=[];this.clock(new Date());
   }
   if(key==='calendar'||key==='tasks'){this[key]=[];this.clock(new Date());}
  }).finally(()=>{
   window.clearTimeout(timeout);
   if(this.requests.get(key)===controller)this.requests.delete(key);
  });
 }
 private changed(host:HTMLElement,value:unknown){
  const key=JSON.stringify(value);
  if(this.snapshots.get(host)===key)return false;
  this.snapshots.set(host,key);return true;
 }
 private get automatic(){return !this.selected.startsWith('view:');}
 private showTasks(items:{id:string;title:string}[]){
  if(!items.length)emptyState(this.list,t('home.noTasks'));
  for(const task of items){
   const b=button(this.list,task.title,()=>this.open('todo',task.id));
   b.addClass('em-home-item');b.title=task.title;
  }
 }
 private filtersForLists(manual=false){
  const {list,secondList}=this.h.todo;
  const ids=secondList?[list,secondList]:[list];
  for(const [index,id] of ids.entries()){
   const label=!id?t('home.openTasks'):id==='inbox'?t('home.inbox'):this.labels.get(id);
   const existing=this.filters.children.item(index) as HTMLElement|null;
   const target=existing??(secondList?button(this.filters,label??'',()=>{
    if(this.selected===id)return;
    for(const key of ['view','tasks','workspace','calendar']){this.requests.get(key)?.abort();this.requests.delete(key);}
    this.selected=id;this.snapshots.delete(this.list);this.list.empty();this.refresh();
    this.filters.querySelector<HTMLButtonElement>('[aria-pressed=true]')?.focus({preventScroll:true});
   }):this.filters.createSpan({cls:'em-home-muted',text:label}));
   if(secondList)target.setAttribute('aria-pressed',String(id===this.selected));
   if(!label||manual&&id&&id!=='inbox'){
    const kind=id.startsWith('view:')?'view':'project';
    const key='label-'+id;
    this.request(key,target,async signal=>taskLists(await client(this.app,this.h,'todo',signal)(kind+'s'),kind),choices=>{
     const text=choices.find(c=>c.id===id)?.name;
     if(text)this.labels.set(id,text);else this.labels.delete(id);
     const name=text??t('home.unavailable');
     if(target.textContent!==name)target.setText(name);
    });
   }
  }
 }
 private preview(manual:boolean){
  const c=this.h.todo;
  if(!c.enabled){this.disconnected(this.list,'todo');return;}
  this.filtersForLists(manual);
  if(this.automatic){
   if(!this.list.hasChildNodes())this.list.setText(t('home.loading'));
   return;
  }
  const id=this.selected.slice(5);
  this.request('view',this.list,signal=>savedView(client(this.app,this.h,'todo',signal),id,c.previewLimit),result=>{
   if(result.warning)this.list.createDiv({text:t('home.warning')});
   this.showTasks(result.items);
  });
 }
 private disconnected(host:HTMLElement,kind:Kind){
  if(host.hasChildNodes())return;
  button(host,t('home.setup'),()=>this.setup(kind)).addClass('em-home-link');
 }
 refresh(manual=false){
  if(!this.active)return;
  this.ticks=0;
  const now=new Date(),h=this.h;
  if(this.date!==day(now,this.zone)){
   this.date=day(now,this.zone);this.scheduleReady=false;this.tasks=[];this.calendar=[];
   for(const key of ['workspace','tasks','calendar']){this.requests.get(key)?.abort();this.requests.delete(key);}
  }
  this.clock(now);this.preview(manual);
  if(h.todo.enabled){
   const status=(key:string)=>this.status.querySelector<HTMLElement>('.em-home-'+key)??this.status.createDiv({cls:'em-home-'+key});
   const workspace=status('workspace'),taskStatus=status('tasks'),calendarStatus=status('calendar');
   if(!supported(h.schedule.timezone))status('zone').setText(t('home.zoneUnavailable'));
   if(!this.requests.has('tasks')&&!this.requests.has('calendar')){
    this.request('workspace',workspace,signal=>workspaceForHome(client(this.app,h,'todo',signal),h.todo.workspaceId),space=>{
     this.request('tasks',taskStatus,signal=>scheduleTasks(client(this.app,h,'todo',signal),space.id,this.zone,h.todo.previewLimit,this.automatic?this.selected:'',this.date),result=>{
      this.scheduleReady=true;this.tasks=supported(h.schedule.timezone)?result.items:[];
      taskStatus.setText([result.recurring?t('home.recurring'):'',result.invalid?t('home.taskTime'):''].filter(Boolean).join(' '));
      if(this.automatic&&this.changed(this.list,result.preview)){this.list.empty();this.showTasks(result.preview);}
      this.clock(new Date());
     });
     if(h.schedule.visibleCalendarIds?.length===0||!supported(h.schedule.timezone))return;
     this.request('calendar',calendarStatus,signal=>calendarEvents(client(this.app,h,'todo',signal),h,now,space),result=>{
      this.calendar=result.items;
      calendarStatus.setText([result.none?t('home.calendarNoData'):'',result.failed?t('home.calendarFailed'):'',result.missing?t('home.calendarMissing'):'',result.partial?t('home.calendarTime'):''].filter(Boolean).join(' '));
      this.clock(new Date());
     });
    });
   }
  }else if(!this.status.hasChildNodes())emptyState(this.status,t('home.scheduleOff'));
  if(this.reader)this.reader.refresh(manual);
  else if(h.read.enabled){
   const {previewLimit,sourceId,folderId}=h.read;
   this.request('read',this.feeds,async signal=>{
    const get=client(this.app,h,'read',signal);
    const rows=articles(await get('items',{show:'unread',order:'newest',limit:String(previewLimit),source:sourceId,folder:folderId}));
    await this.names.shorten(rows,lookup=>client(this.app,this.h,'read',lookup)('sources'),signal);
    return rows;
   },items=>{
    if(!items.length)emptyState(this.feeds,t('home.noArticles'));
    for(const item of items.slice(0,previewLimit)){
     const row=this.feeds.createDiv({cls:'em-home-feed'});
     const b=button(row,item.title,()=>this.open('read',item.id));
     b.addClass('em-home-item');b.title=item.title;
     row.createDiv({text:item.source,cls:'em-home-muted'});
    }
   });
  }else this.disconnected(this.feeds,'read');
 }
 private clock(now:Date){
  const minute=this.time(+now),empty=this.scheduleReady&&!this.status.textContent;
  const key=JSON.stringify([Math.floor(+now/60000),empty,this.tasks,this.calendar]);
  if(key===this.clockKey)return;
  this.clockKey=key;
  this.title.empty();this.title.dataset.minute=minute;
  this.title.createDiv({cls:'em-home-muted',text:now.toLocaleDateString(locale(),{weekday:'long',month:'long',day:'numeric',timeZone:localZone(this.zone)})});
  this.title.createDiv({cls:'em-home-clock',text:this.time(+now)});
  renderSchedule(this.strip,this.events,{
   now,zone:this.zone,entries:[...this.tasks,...this.calendar],
   compact:this.h.schedule.mode==='compact',empty,
   time:ms=>this.time(ms),open:e=>e.kind==='calendar'?this.launch(new Date(e.start),e):this.open('todo',e.id)
  });
 }
}
