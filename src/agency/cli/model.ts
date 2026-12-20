import {t} from '../../i18n';
import {assert} from '../../util';
import type {Settings} from '../../types';

export const providers={
 'antigravity-cli':{key:'antigravity',name:'Antigravity CLI',provider:'Google',command:'agy'},
 'gemini-cli':{key:'gemini',name:'Gemini CLI',provider:'Google',command:'gemini'},
 'claude-cli':{key:'claude',name:'Claude Code',provider:'Anthropic',command:'claude'},
} as const;
export type CliId=keyof typeof providers;
export const cliIds=Object.keys(providers) as CliId[];
export type CliSettings={enabled:boolean;executable:string;model:string;secretId?:string};
export const isCli=(id:string):id is CliId=>Object.prototype.hasOwnProperty.call(providers,id);
export const isModel=(id:string)=>id==='gemini-api'||id==='local'||id==='codex-cli'||isCli(id);
export function cliConfig(s:Settings,id:CliId){return s[providers[id].key];}
export function cliName(s:Settings,id:CliId,override?:string){
 const model=override??cliConfig(s,id)?.model;
 return providers[id].name+(model?' · '+model:'');
}
export function validateCli(id:CliId,value:unknown){
 if(value===undefined)return;
 const s=value as CliSettings;
 assert(s&&typeof s==='object'&&typeof s.enabled==='boolean'&&typeof s.executable==='string'&&s.executable.length<=2048&&
  !/[\r\n\0]/u.test(s.executable)&&(!s.executable||/^(?:[a-zA-Z0-9_.-]+|\/.*|[A-Za-z]:[\\/].*)$/u.test(s.executable))&&
  (s.secretId===undefined||id==='gemini-cli'&&typeof s.secretId==='string'&&/^[a-z0-9-]*$/u.test(s.secretId))&&
  typeof s.model==='string'&&s.model.length<=200&&!/^[-]|[\r\n\0]/u.test(s.model),t('agency.cliInvalid',{name:providers[id].name}));
}
