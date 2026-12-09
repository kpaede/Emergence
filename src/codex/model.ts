import {assert} from '../util';
import {t} from '../i18n';
export const CODEX_EXECUTOR='codex-cli';
export interface CodexSettings {enabled:boolean;executable:string;model:string}
export interface CodexConversation {threadId:string;turnId:string}
export interface CodexModel {model:string;name:string;isDefault:boolean}
export const codexLabel=(model?:string):string=>'Codex'+(model?' · '+model:'');
export function validateCodex(value:unknown):void {
 if(value===undefined)return;const s=value as CodexSettings;
 assert(!!s&&typeof s==='object'&&typeof s.enabled==='boolean'&&typeof s.executable==='string'&&s.executable.length<=2048&&!/[\0\r\n]/u.test(s.executable)&&typeof s.model==='string'&&s.model.length<=200&&!/[\0\r\n]/u.test(s.model),t('codex.invalidSettings'));
}
