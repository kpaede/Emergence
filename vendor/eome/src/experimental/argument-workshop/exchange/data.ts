import { t } from '../../../i18n';
import type { CheckboxState } from '../../../utils/outline';
import type { Properties } from '../model';
import { fail } from './lex';
export type Entry = { properties:Properties; markdown:string; checkbox:CheckboxState; depth:number; line:number };
export function invalid(line:number,key:string):never {
  return fail(line,t('Unknown or invalid field · ','Unbekanntes oder ungültiges Feld · ')+key);
}
export function inline(value:string) { return value.replace(/\\(.)/g,'$1'); }
export function escapeInline(text:string) {
  return text.replace(/\\|\{|<!--|\/(?=[*/])/g,(token,index:number)=>
    token==='/' && index && !/\s/.test(text[index-1]) ? token : '\\'+token);
}
