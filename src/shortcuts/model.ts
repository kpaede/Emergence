import {t} from '../i18n';
import type {ShortcutCallbacks} from './runs';

export const shortcutInputs=['prompt','selection','note','noteLink','fieldIdeas','none'] as const;
export type ShortcutInput=typeof shortcutInputs[number];
export const shortcutContextInputs=['prompt','selection','note','fieldIdeas'] as const;
export interface ShortcutAction {id:string;name:string;label:string}
export interface ShortcutPrompt {input:ShortcutInput;text:string;context?:typeof shortcutContextInputs[number]}
export function shortcutLabel(action:Pick<ShortcutAction,'label'|'name'>):string{return action.label.trim()||action.name.trim();}
export function validShortcutActions(value:unknown):value is ShortcutAction[]{
 if(!Array.isArray(value)||value.length>50)return false;
 const ids=new Set<string>();return value.every((item:unknown)=>{
  if(!item||typeof item!=='object')return false;const action=item as Record<string,unknown>;
  if(typeof action.id!=='string'||!action.id.trim()||ids.has(action.id)||typeof action.name!=='string'||!action.name.trim()||action.name.length>300||typeof action.label!=='string'||action.label.length>120)return false;
  ids.add(action.id);return true;
 });
}
export function validateShortcuts(value:unknown):void{if(value!==undefined&&!validShortcutActions(value))throw new Error(t('shortcuts.invalid'));}
export interface ShortcutHandoff {url:string;text?:string;clipboard:boolean}
/** Apple Shortcuts accepts URL text or the clipboard; no shell or Node API is needed. */
export function shortcutHandoff(action:ShortcutAction,text?:string,callbacks?:ShortcutCallbacks):ShortcutHandoff{
 if(!validShortcutActions([action]))throw new Error(t('shortcuts.invalid'));
 const params=new URLSearchParams({name:action.name.trim()}),encode=(params:URLSearchParams)=>params.toString().replace(/\+/gu,'%20');
 if(callbacks){params.set('x-success',callbacks.success);params.set('x-error',callbacks.error);params.set('x-cancel',callbacks.cancel);}
 const base=callbacks?'shortcuts://x-callback-url/run-shortcut?':'shortcuts://run-shortcut?';
 if(text===undefined)return {url:base+encode(params),clipboard:false};
 params.set('input','text');params.set('text',text);
 const url=base+encode(params);
 if(url.length<=64_000)return {url,text,clipboard:false};
 params.set('input','clipboard');params.delete('text');return {url:base+encode(params),text,clipboard:true};
}
