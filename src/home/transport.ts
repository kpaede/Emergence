import {Platform} from 'obsidian';
import {t,type TranslationKey} from '../i18n';

export class HttpError extends Error {
 constructor(readonly status:number){super(String(status));}
}
export class ConnectionError extends Error {
 constructor(readonly key:TranslationKey){super(key);}
}
export function failure(error:unknown):string{
 if(error instanceof ConnectionError)return t(error.key);
 if(error instanceof HttpError){
  if(error.status>=300&&error.status<400)return t('home.redirect');
  if(error.status===401)return t('home.auth');
  if(error.status===403)return t('home.scope');
  if(error.status===404)return t('home.notFound');
  if(error.status===409)return t('home.locked');
  if(error.status===429)return t('home.wait');
  return t('home.http',{status:error.status});
 }
 if(error instanceof Error&&error.message==='schema')return t('home.schemaError');
 return t('home.failed');
}

// Node HTTPS does not follow redirects or share browser cookies. Keep it out of mobile startup.
type Operation='get'|'prefetch'|'markRead';
function desktopRequest(url:string,headers:Record<string,string>,signal:AbortSignal,body?:string):Promise<string>{
 if(!Platform.isDesktop)throw new ConnectionError('home.network');
 // eslint-disable-next-line @typescript-eslint/no-require-imports, no-undef -- Only reached in the desktop app.
 const https=require('https') as typeof import('https');
 return new Promise((resolve,reject)=>{
  const send=body?https.request:https.get;
  const req=send(url,{method:body?'PATCH':'GET',headers,signal,rejectUnauthorized:true},response=>{
   const status=response.statusCode??0;
   if(status<200||status>=300){reject(new HttpError(status));response.destroy();return;}
   if(body&&status!==204){reject(new ConnectionError('home.unconfirmed'));response.destroy();return;}
   let result='';
   response.setEncoding('utf8');
   response.on('data',(part:string)=>{
    if(result.length+part.length>16*1024*1024){
     reject(new ConnectionError('home.tooLarge'));response.destroy();return;
    }
    result+=part;
   });
   response.on('error',()=>reject(new ConnectionError('home.network')));
   response.on('end',()=>resolve(result));
  });
  req.on('error',()=>reject(new ConnectionError('home.network')));
  if(body)req.end(body);
 });
}
export async function requestJson(url:string,token:string,signal:AbortSignal,op:Operation='get'):Promise<unknown>{
 const headers:Record<string,string>={Authorization:'Bearer '+token,Accept:'application/json'};
 if(op==='prefetch')headers.Purpose='prefetch';
 const body=op==='markRead'?JSON.stringify({state:'read'}):undefined;
 if(body)headers['Content-Type']='application/json';
 const desktop=Platform.isDesktop&&Platform.isDesktopApp;
 let text:string;
 try{
  if(desktop)text=await desktopRequest(url,headers,signal,body);
  else{
   const response=await window.fetch(url,{method:body?'PATCH':'GET',body,signal,redirect:'error',credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store',headers});
   if(!response.ok)throw new HttpError(response.status);
   if(body&&response.status!==204)throw new ConnectionError('home.unconfirmed');
   text=await response.text();
  }
 }catch(error){
  if(signal.aborted)throw new ConnectionError('home.timeout');
  if(error instanceof HttpError||error instanceof ConnectionError)throw error;
  throw new ConnectionError(desktop?'home.network':'home.browser');
 }
 if(body)return;
 try{return JSON.parse(text) as unknown;}catch{throw new ConnectionError('home.notJson');}
}
