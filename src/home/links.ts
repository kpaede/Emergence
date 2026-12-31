import type {HomeSettings} from './model';
import {t} from '../i18n';

import {day} from './timezone';
function https(value:string):URL{
 const url=new URL(value);
 if(url.protocol!=='https:'||url.username||url.password||/[{}\\\s]/u.test(value)||/ot[rw]?_[\w-]{8,}/u.test(value))throw new Error(t('home.invalid'));
 return url;
}
export function origin(value:string):string{
 const url=https(value);
 if(url.pathname!=='/'||url.hash||url.search)throw new Error(t('home.invalid'));
 return url.origin;
}
export function calendarLink(pattern:string,date:Date,zone='system'){
 if(!pattern.includes('{date}')&&!['{YYYY}','{MM}','{DD}'].every(part=>pattern.includes(part)))throw new Error(t('home.invalid'));
 const value=day(date,zone),[year,month,d]=value.split('-');
 return https(pattern.replaceAll('{date}',value).replaceAll('{YYYY}',year!).replaceAll('{MM}',month!).replaceAll('{DD}',d!)).href;
}
export function appLink(base:string,pattern='',id=''):string{
 const root=origin(base);
 if(!pattern||!id)return root;
 if(!pattern.includes('{id}')||id==='.'||id==='..')throw new Error(t('home.invalid'));
 const url=https(pattern.replaceAll('{id}',encodeURIComponent(id)));
 if(url.origin!==root)throw new Error(t('home.invalid'));
 return url.href;
}
export function entryLink(base:string,kind:'todo'|'read',pattern:string,id:string):string{
 const route=kind==='todo'?'/task/{id}':'/?item={id}';
 return appLink(base,pattern||origin(base)+route,id);
}
export function validLinks(h:HomeSettings):boolean{
 try{
  for(const pattern of [h.schedule.calendarUrlDesktop,h.schedule.calendarUrlMobile])if(pattern)calendarLink(pattern,new Date());
  for(const [base,pattern] of [[h.todo.baseUrl,h.todo.taskUrlPattern],[h.read.baseUrl,h.read.itemUrlPattern]] as const)if(base||pattern)appLink(base,pattern,'1');
  return true;
 }catch{return false;}
}

export const googleDay='https://calendar.google.com/calendar/u/0/r/day/{YYYY}/{MM}/{DD}';

// Calendar-feed "link" is an opaque task reference, not a URL. Never open a
// subscription address or turn an iCal UID into a Google event ID.
export function googleEventLink(value:unknown){
 if(typeof value!=='string')return;
 try{
  const url=https(value);
  if(url.origin!=='https://calendar.google.com'&&url.origin!=='https://www.google.com')return;
  if(!/^\/calendar\/(?:u\/\d+\/)?(?:r\/)?event$/u.test(url.pathname))return;
  const eid=url.searchParams.get('eid');
  if(eid&&/^[\w+/=-]+$/u.test(eid))return 'https://calendar.google.com/calendar/event?eid='+encodeURIComponent(eid);
 }catch{/* An invalid optional link must not hide a valid appointment. */}
 return undefined;
}

export function calendarDestination(h:HomeSettings,date:Date,zone:string,mobile:boolean,event?:{google?:boolean;htmlLink?:string}){
 const s=h.schedule,pattern=mobile&&s.calendarUrlMobile||s.calendarUrlDesktop;
 const direct=googleEventLink(event?.htmlLink);
 if(direct&&(!pattern||pattern===googleDay))return direct;
 if(pattern)return calendarLink(pattern,date,zone);
 if(event?.google)return calendarLink(googleDay,date,zone);
 if(h.todo.baseUrl)return origin(h.todo.baseUrl)+'/day/'+day(date,zone);
 return null;
}
