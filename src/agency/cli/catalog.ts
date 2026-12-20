import type {App} from 'obsidian';
import {t} from '../../i18n';
import {assert} from '../../util';
import {nativeRequest,requestResponse,type UrlTransport} from '../../llm/request';
import {geminiModels,isGeminiTextModel} from './gemini-model';

interface CatalogPage {
 models?:{name:string;supportedGenerationMethods?:string[];outputModalities?:string[]}[];
 nextPageToken?:string;
}

/** User-triggered discovery only. No prompts, note content or local paths go to Google. */
export async function listGeminiModels(app:App,secretId:string,signal:AbortSignal,transport:UrlTransport=nativeRequest){
 assert(!signal.aborted,t('labels.request_cancelled'));
 const key=app.secretStorage.getSecret(secretId)?.trim();
 assert(key&&!/[\r\n]/u.test(key),t('agency.apiInvalid'));
 const pending=new AbortController(),cancel=()=>pending.abort();
 const timer=window.setTimeout(cancel,10000);
 signal.addEventListener('abort',cancel,{once:true});
 try{
  const models=new Set<string>(),seen=new Set<string>();
  let token='';
  do{
   if(seen.has(token)||seen.size>=20)throw Error();
   seen.add(token);
   const url='https://generativelanguage.googleapis.com/v1beta/models?pageSize=100'+(token?'&pageToken='+encodeURIComponent(token):'');
   const response=await requestResponse(transport,{url,method:'GET',headers:{'x-goog-api-key':key},throw:false},pending.signal);
   if(response.status===401||response.status===403)throw Error(t('agency.apiInvalid'));
   if(response.status===429)throw Error(t('agency.apiLimit'));
   if(response.status!==200)throw Error();
   const page=response.json as CatalogPage;
   for(const model of page.models??[]){
    if(!model.name.startsWith('models/')||!model.supportedGenerationMethods?.includes('generateContent'))continue;
    const id=model.name.slice(7);
    if(isGeminiTextModel(id)&&(!model.outputModalities||model.outputModalities.includes('TEXT')))models.add(id);
   }
   token=page.nextPageToken??'';
  }while(token);
  const preferred=geminiModels.filter(model=>models.delete(model));
  return [...preferred,...Array.from(models).sort()];
 }catch(error){
  if(signal.aborted)throw Error(t('labels.request_cancelled'));
  if(error instanceof Error&&[t('agency.apiInvalid'),t('agency.apiLimit')].includes(error.message))throw error;
  throw Error(t('agency.modelError'));
 }finally{
  window.clearTimeout(timer);signal.removeEventListener('abort',cancel);
 }
}
