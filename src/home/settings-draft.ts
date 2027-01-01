import {t} from '../i18n';
import {clone} from '../util';
import {appLink,calendarLink,origin} from './links';
import {validHome,validTag,type Collection,type HomeSettings} from './model';
import {includesFolder} from './collections';
import {validZone} from './timezone';

function same(a:unknown,b:unknown){return JSON.stringify(a)===JSON.stringify(b);}

/** Home pages are saved separately. An editor may still be open in search, or a
 * note may have been renamed since a page was visited. Never restore stale paths. */
function merge<T extends object>(base:T,edited:T,live:T):T{
 const result={...live};
 for(const key of Object.keys(edited) as (keyof T)[]){
  if(same(base[key],edited[key]))continue;
  if(!same(base[key],live[key])&&!same(edited[key],live[key]))throw new Error(t('home.changed'));
  result[key]=edited[key];
 }
 return result;
}

// The size page and collection editor both expose the limit. Pair by stable ID
// so a pending size change survives a rename, new collection or reordering.
function mergeCollections(base:Collection[],edited:Collection[],live:Collection[]){
 if(same(base,edited))return live;
 if(same(base,live))return edited;
 const order=(rows:Collection[])=>rows.map(c=>c.id);
 const reordered=!same(order(base),order(edited));
 if(reordered&&!same(order(base),order(live)))throw new Error(t('home.changed'));
 const original=new Map(base.map(c=>[c.id,c]));
 const changes=new Map(edited.map(c=>[c.id,c]));
 const current=new Map(live.map(c=>[c.id,c]));
 for(const old of base){
  const next=changes.get(old.id),saved=current.get(old.id);
  if((!next&&saved&&!same(old,saved))||(!saved&&next&&!same(old,next)))throw new Error(t('home.changed'));
 }
 return (reordered?edited:live).map(c=>{
  const old=original.get(c.id);
  return old?merge(old,changes.get(c.id)!,current.get(c.id)!):c;
 });
}

export class HomeDraft {
 private base:HomeSettings;
 readonly value:HomeSettings;
 constructor(current:HomeSettings){
  this.base=clone(current);this.value=clone(current);
 }
 get dirty(){return !same(this.base,this.value);}
 prepare(current:HomeSettings){
  const {todo,read,schedule,collections,...base}=this.base;
  const {todo:tasks,read:reader,schedule:calendar,collections:areas,...edited}=this.value;
  // Filters and credentials are only meaningful for their original server.
  for(const [old,form,live] of [[todo,tasks,current.todo],[read,reader,current.read]] as const){
   if(!same(old,form)&&(old.baseUrl!==live.baseUrl||old.secretId!==live.secretId))throw new Error(t('home.changed'));
  }
  if(!same(schedule.visibleCalendarIds,calendar.visibleCalendarIds)&&
    (todo.baseUrl!==current.todo.baseUrl||todo.workspaceId!==current.todo.workspaceId||todo.secretId!==current.todo.secretId))throw new Error(t('home.changed'));
  const next=clone({...merge(base,edited,current),
   collections:mergeCollections(collections,areas,current.collections),
   todo:merge(todo,tasks,current.todo),read:merge(read,reader,current.read),schedule:merge(schedule,calendar,current.schedule)});
  if(!same(collections,areas)){
   for(const c of next.collections){
    const was=collections.find(old=>old.id===c.id);
    if(c.createFolder!==null&&!includesFolder(c,c.createFolder)&&(!was||was.createFolder!==c.createFolder||includesFolder(was,was.createFolder)))throw new Error(t('home.untaggedFolder'));
   }
  }
  validateHomePage(next);
  return next;
 }
}

export function validateHomePage(h:HomeSettings){
 for(const [kind,config] of [['todo',h.todo],['read',h.read]] as const){
  const name=t(kind==='todo'?'home.todo':'home.read');
  if(config.baseUrl||config.enabled){
   try{origin(config.baseUrl);}catch{throw new Error(name+' · '+t('home.addressError'));}
  }
  if(config.enabled&&!config.secretId)throw new Error(name+' · '+t('home.noKey'));
  const deep=kind==='todo'?h.todo.taskUrlPattern:h.read.itemUrlPattern;
  if(deep)try{appLink(config.baseUrl,deep,'1');}catch{throw new Error(name+' · '+t('home.deepHint'));}
 }
 if(!validZone(h.schedule.timezone))throw new Error(t('home.zoneHelp'));
 for(const url of [h.schedule.calendarUrlDesktop,h.schedule.calendarUrlMobile]){
  if(url)try{calendarLink(url,new Date());}catch{throw new Error(t('home.customDayHelp'));}
 }
 if(h.collections.some(c=>c.tag&&!validTag(c.tag)))throw new Error(t('home.invalidTag'));
 if(!validHome(h))throw new Error(t('home.invalid'));
}
