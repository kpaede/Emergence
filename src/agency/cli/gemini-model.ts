import {t} from '../../i18n';
import {assert} from '../../util';
import type {Message} from '../../llm/provider';

export const geminiDefault='gemini-3.5-flash-lite';
export const geminiModels=[geminiDefault,'gemini-3.8-flash','gemini-helium'] as const;
export type ContextMode='none'|'last'|'full';
export interface GeminiConfig {
 enabled:boolean;
 model:string;
 secretId:string;
 tier:'free'|'paid';
 context:ContextMode;
}
export const isGeminiTextModel=(name:unknown):name is string=>typeof name==='string'&&/^gemini-[a-zA-Z0-9._-]{1,120}$/u.test(name)&&
 !/(?:^|-)(?:audio|image|tts|live|embedding|robotics|computer-use|nano-banana)(?:-|$)/iu.test(name);
export const geminiDefaults=():GeminiConfig=>({enabled:false,model:geminiDefault,secretId:'',tier:'free',context:'last'});
export const geminiName=(config:GeminiConfig)=>'Gemini API · '+config.model;
export const contextOptions=()=>({none:t('agency.noHistory'),last:t('agency.lastContext'),full:t('agency.fullContext')});
export function validateGemini(config?:GeminiConfig){
 if(config===undefined)return;
 assert(config&&typeof config.enabled==='boolean'&&isGeminiTextModel(config.model)
  &&['none','last','full'].includes(config.context)&&['free','paid'].includes(config.tier)
  &&typeof config.secretId==='string'&&/^[a-z0-9-]*$/u.test(config.secretId)&&(!config.enabled||config.secretId),t('agency.apiInvalid'));
}

export function geminiBody(messages:Message[],mode:ContextMode,ideas=false){
 const system=messages.filter(m=>m.role==='system').map(m=>m.content);
 if(!ideas)system.push(t('agency.markdownReply'));
 const conversation=messages.filter(m=>m.role!=='system');
 const selected=ideas||mode==='full'?conversation:conversation.slice(mode==='last'?-3:-1);
 return {
  systemInstruction:{parts:[{text:system.join('\n')}]},
  contents:selected.map(m=>({role:m.role==='assistant'?'model':'user',parts:[{text:m.content}]})),
  ...(ideas?{generationConfig:{responseMimeType:'application/json'}}:{})
 };
}
