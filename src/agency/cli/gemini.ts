import {SecretComponent,Setting,type App} from 'obsidian';
import {t} from '../../i18n';
import {assert} from '../../util';
import {nativeRequest,requestResponse,type UrlTransport} from '../../llm/request';
import type {SettingsContext} from '../../ui/settings/context';
import {disclosure} from '../../ui/panel';
import {contextOptions,geminiDefaults,geminiModels,geminiDefault,geminiBody,validateGemini,type GeminiConfig} from './gemini-model';

export function geminiSettings(ctx:SettingsContext){
 const host=disclosure(ctx.host,'Gemini API',false,'gemini-api');
 host.createDiv({cls:'em-muted',text:t('agency.apiDisclosure')});
 const current=()=>ctx.draft.geminiApi??=geminiDefaults();
 const config=ctx.draft.geminiApi??geminiDefaults();
 new Setting(host).setName(t('agency.cliEnable')).addToggle(toggle=>toggle.setValue(!!ctx.draft.geminiApi?.enabled).onChange(value=>{current().enabled=value;ctx.changed();}));
 const secret=new Setting(host).setName(t('agency.apiKey')).setDesc(t('agency.apiHelp'));
 new SecretComponent(ctx.controller.app,secret.controlEl).setValue(ctx.draft.geminiApi?.secretId??'').onChange(id=>{
  current().secretId=id??'';ctx.changed();
 });
 const update=()=>{
  const {tier,model}=ctx.draft.geminiApi??config;
  const limits=model===geminiDefault?'15 RPM / 250K TPM / 500 RPD':'5 RPM / 250K TPM / 20 RPD';
  info.setText(tier==='paid'?t('agency.paidLimits'):t('agency.freeLimits',{limits})+' '+t(model===geminiDefault?'agency.liteHint':model==='gemini-3.8-flash'?'agency.flashHint':'agency.heliumHint'));
 };
 new Setting(host).setName(t('agency.tier')).setDesc(t('agency.tierHelp')).addDropdown(select=>select.addOptions({free:'Free Tier',paid:'Paid Tier'}).setValue(config.tier).onChange(value=>{
  current().tier=value==='paid'?'paid':'free';update();ctx.changed();
 }));
 new Setting(host).setName(t('common.model')).addDropdown(select=>{
  for(const model of geminiModels)select.addOption(model,model);
  select.setValue(config.model).onChange(value=>{
   const model=geminiModels.find(m=>m===value);if(model){current().model=model;update();ctx.changed();}
  });
 });
 const info=host.createDiv({cls:'em-muted',attr:{'aria-live':'polite'}});update();
 host.createEl('a',{cls:'external-link',text:t('agency.limitsLink'),attr:{href:'https://aistudio.google.com/rate-limit',target:'_blank',rel:'noopener noreferrer'}});
 new Setting(host).setName(t('agency.contextMode')).setDesc(t('agency.contextHelp')).addDropdown(select=>select.addOptions(contextOptions()).setValue(config.context).onChange(value=>{
  if(value==='none'||value==='last'||value==='full'){current().context=value;ctx.changed();}
 }));
}

type Reply={candidates?:{finishReason?:string;content?:{parts?:{text?:string;thought?:boolean}[]}}[]};
export async function runGemini(app:App,config:GeminiConfig,signal:AbortSignal,timeout:number,body:ReturnType<typeof geminiBody>,transport:UrlTransport=nativeRequest){
 validateGemini(config);
 assert(config.enabled,t('agency.chooseExecutor'));
 assert(!signal.aborted,t('labels.request_cancelled'));
 const key=app.secretStorage.getSecret(config.secretId)?.trim();
 assert(key&&!/[\r\n]/u.test(key),t('agency.apiInvalid'));
 const pending=new AbortController(),cancel=()=>pending.abort();
 const timer=window.setTimeout(cancel,timeout);
 signal.addEventListener('abort',cancel,{once:true});
 try{
  const response=await requestResponse(transport,{
   url:'https://generativelanguage.googleapis.com/v1beta/models/'+config.model+':generateContent',method:'POST',contentType:'application/json',
   headers:{'x-goog-api-key':key},throw:false,
   body:JSON.stringify(body)
  },pending.signal);
  if(response.status===401||response.status===403)throw Error(t('agency.apiInvalid'));
  if(response.status===404)throw Error(t('agency.unavailableModel'));
  if(response.status===429)throw Error(t('agency.apiLimit'));
  if(response.status<200||response.status>=300)throw Error(t('agency.apiError'));
  const candidate=(response.json as Reply).candidates?.[0];
  const text=candidate?.content?.parts?.filter(part=>!part.thought&&typeof part.text==='string').map(part=>part.text).join('');
  assert((!candidate?.finishReason||candidate.finishReason==='STOP')&&text&&text.trim(),t('agency.apiError'));
  return text;
 }catch(error){
  if(signal.aborted)throw Error(t('labels.request_cancelled'));
  if(pending.signal.aborted)throw Error(t('agency.apiTimeout'));
  // Never forward service or transport errors that may contain credentials.
  if(error instanceof Error&&[t('agency.apiInvalid'),t('agency.apiLimit'),t('agency.unavailableModel')].includes(error.message))throw error;
  throw Error(t('agency.apiError'));
 }finally{
  window.clearTimeout(timer);signal.removeEventListener('abort',cancel);
 }
}
