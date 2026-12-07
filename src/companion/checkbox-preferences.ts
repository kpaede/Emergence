import type {Settings} from '../types';
import {t} from '../i18n';

export const defaultCheckboxColors={open:'#e05252',completed:'#56a36c'} as const;
export function validCheckboxColor(value:unknown):value is string{return typeof value==='string'&&/^#[\da-f]{6}$/iu.test(value);}
export function checkboxPreferences(settings:Settings){
 const value=settings.companion;
 return {showCompleted:value?.showCompletedCheckboxes===true,
  open:validCheckboxColor(value?.openCheckboxColor)?value.openCheckboxColor:defaultCheckboxColors.open,
  completed:validCheckboxColor(value?.completedCheckboxColor)?value.completedCheckboxColor:defaultCheckboxColors.completed};
}
export function validateCheckboxPreferences(settings:Settings):void{
 const value=settings.companion;
 if(value?.showCompletedCheckboxes!==undefined&&typeof value.showCompletedCheckboxes!=='boolean'||[value?.openCheckboxColor,value?.completedCheckboxColor].some(color=>color!==undefined&&!validCheckboxColor(color)))throw new Error(t('companion.invalidCheckboxPreference'));
}
