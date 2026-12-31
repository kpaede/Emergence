interface Zoned {
 epochMilliseconds:number;
 startOfDay():Zoned;
 add(duration:{days:number}):Zoned;
 toPlainDate():{toString():string};
}
interface TemporalApi {
 Instant:{fromEpochMilliseconds(ms:number):{toZonedDateTimeISO(zone:string):Zoned}};
 ZonedDateTime:{from(value:string,options:{disambiguation:'reject'}):Zoned};
}
declare const Temporal:TemporalApi;
const temporal=typeof Temporal==='undefined'?undefined:Temporal;
export function validZone(zone:string){
 try{return typeof zone==='string'&&(zone==='system'||!!new Intl.DateTimeFormat('en',{timeZone:zone}).resolvedOptions().timeZone);}
 catch{return false;}
}
export function localZone(zone='system'){return zone==='system'?Intl.DateTimeFormat().resolvedOptions().timeZone:zone;}
export function supported(zone:string){return !!temporal||zone==='system'||zone===localZone()||zone==='UTC';}
function at(date:Date,zone:string){return temporal?.Instant.fromEpochMilliseconds(+date).toZonedDateTimeISO(localZone(zone));}
export function day(date:Date,zone='system',offset=0):string{
 const zoned=at(date,zone);
 if(zoned)return zoned.add({days:offset}).toPlainDate().toString();
 const d=new Date(+date),utc=zone==='UTC';
 if(utc)d.setUTCDate(d.getUTCDate()+offset);else d.setDate(d.getDate()+offset);
 const [year,month,day]=utc?[d.getUTCFullYear(),d.getUTCMonth()+1,d.getUTCDate()]:[d.getFullYear(),d.getMonth()+1,d.getDate()];
 return [year,String(month).padStart(2,'0'),String(day).padStart(2,'0')].join('-');
}
export function bounds(now:Date,zone:string){
 const start=at(now,zone)?.startOfDay();
 if(start)return {lo:start.epochMilliseconds,hi:start.add({days:1}).startOfDay().epochMilliseconds};
 const utc=zone==='UTC';
 return {lo:utc?new Date(+now).setUTCHours(0,0,0,0):new Date(+now).setHours(0,0,0,0),
  hi:utc?new Date(+now).setUTCHours(24,0,0,0):new Date(+now).setHours(24,0,0,0)};
}
export function wallTime(date:string,time:string,zone:string):number|null{
 if(!validZone(zone)||!supported(zone))return null;
 const civil=date+'T'+time+':00';
 if(temporal){
  try{return temporal.ZonedDateTime.from(civil+'['+localZone(zone)+']',{disambiguation:'reject'}).epochMilliseconds;}
  catch{return null;}
 }
 const utc=zone==='UTC',value=new Date(civil+(utc?'Z':''));
 if(!Number.isFinite(+value)||day(value,zone)!==date)return null;
 if(utc)return +value;
 if(value.toTimeString().slice(0,5)!==time)return null;
 const later=new Date(+value+86400000),offset=later.getTimezoneOffset()-value.getTimezoneOffset();
 if(offset>0&&new Date(+value+offset*60000).toTimeString().slice(0,5)===time)return null;
 return +value;
}
