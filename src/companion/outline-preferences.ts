import type {Settings} from '../types';
import {checkboxPreferences,validCheckboxColor,validateCheckboxPreferences} from './checkbox-preferences';
import {locale,t} from '../i18n';
import {outlineRules} from './outline-rules';
import type {OutlineRules} from './model';
import {companionStorageDefaults} from './preferences';
import {parseCharacterTarget,validCharacterTarget} from './character-target';

export function validMarkerLevel(value:unknown):value is number{return typeof value==='number'&&Number.isInteger(value)&&value>=1&&value<=6;}
export function validMarkerInterval(value:unknown):value is number{return typeof value==='number'&&Number.isInteger(value)&&value>=1&&value<=300;}
export function markerHeadingLevel(settings:Settings):number{return validMarkerLevel(settings.companion?.markerHeadingLevel)?settings.companion.markerHeadingLevel:6;}
export function markerRefreshSeconds(settings:Settings):number{return validMarkerInterval(settings.companion?.markerRefreshSeconds)?settings.companion.markerRefreshSeconds:5;}
export function defaultOutlineRules(settings:Settings):OutlineRules{return outlineRules(settings.companion?.outlineDefaults);}
export function defaultCharacterTarget(settings:Settings):number|undefined{const target=settings.companion?.defaultCharacterTarget;return validCharacterTarget(target)?target:undefined;}
export function validateOutlinePreferences(settings:Settings):void{
 validateCheckboxPreferences(settings);
 const value=settings.companion;if(!value)return;
 if(value.showCalloutHeadings!==undefined&&typeof value.showCalloutHeadings!=='boolean')throw new Error(t('companion.invalidOutlineRules'));
 if(value.markerHeadingLevel!==undefined&&!validMarkerLevel(value.markerHeadingLevel)||value.markerRefreshSeconds!==undefined&&!validMarkerInterval(value.markerRefreshSeconds))throw new Error(t('companion.invalidMarkerPreference'));
 if(value.defaultCharacterTarget!==undefined&&!validCharacterTarget(value.defaultCharacterTarget))throw new Error(t('companion.invalidCharacterTarget'));
 if(value.outlineDefaults!==undefined)outlineRules(value.outlineDefaults);
}
const fields={companion_showCalloutHeadings:'showCalloutHeadings',companion_showCompletedCheckboxes:'showCompletedCheckboxes',companion_openCheckboxColor:'openCheckboxColor',companion_completedCheckboxColor:'completedCheckboxColor',companion_defaultMarkers:'outlineDefaults',companion_defaultIgnoredHeadings:'outlineDefaults',companion_markerHeadingLevel:'markerHeadingLevel',companion_markerRefreshSeconds:'markerRefreshSeconds',companion_defaultCharacterTarget:'defaultCharacterTarget'} as const;
export type OutlineControlKey=keyof typeof fields;
export function isOutlineControl(key:string):key is OutlineControlKey{return Object.prototype.hasOwnProperty.call(fields,key);}
export function outlineControlValue(settings:Settings,key:OutlineControlKey):string|boolean{
 if(key==='companion_showCalloutHeadings')return settings.companion?.showCalloutHeadings===true;
 const checkbox=checkboxPreferences(settings);
 if(key==='companion_showCompletedCheckboxes')return checkbox.showCompleted;
 if(key==='companion_openCheckboxColor')return checkbox.open;
 if(key==='companion_completedCheckboxColor')return checkbox.completed;
 if(key==='companion_defaultMarkers')return defaultOutlineRules(settings).markers.join('\n');
 if(key==='companion_defaultIgnoredHeadings')return defaultOutlineRules(settings).ignore.join('\n');
 if(key==='companion_markerHeadingLevel')return String(markerHeadingLevel(settings));
 if(key==='companion_markerRefreshSeconds')return String(markerRefreshSeconds(settings));
 return defaultCharacterTarget(settings)?.toString()??'';
}
/** Parse one field against the latest settings; queued edits never overwrite another field. */
export function outlineControlChange(settings:Settings,key:OutlineControlKey,value:unknown){
 const previous=settings.companion,field=fields[key];let next:unknown;
 if(field==='showCalloutHeadings'){if(typeof value!=='boolean')throw new Error(t('companion.invalidOutlineRules'));next=value;}
 else if(field==='showCompletedCheckboxes'){if(typeof value!=='boolean')throw new Error(t('companion.invalidCheckboxPreference'));next=value;}
 else if(field==='openCheckboxColor'||field==='completedCheckboxColor'){if(!validCheckboxColor(value))throw new Error(t('companion.invalidCheckboxPreference'));next=value.toLowerCase();}
 else{
 if(typeof value!=='string')throw new Error(t('companion.invalidOutlineRules'));
 if(field==='outlineDefaults'){
  const part=key==='companion_defaultMarkers'?'markers':'ignore',lines=value.split(/\r?\n/u).map(line=>line.trim()).filter(Boolean);next=outlineRules({...defaultOutlineRules(settings),[part]:lines});
 }else if(field==='defaultCharacterTarget')next=parseCharacterTarget(value,locale());
 else{const number=Number(value);if(!/^\d+$/u.test(value)||(field==='markerHeadingLevel'?!validMarkerLevel(number):!validMarkerInterval(number)))throw new Error(t('companion.invalidMarkerPreference'));next=number;}
 }
 const companion={...previous,storage:companionStorageDefaults(settings),[field]:next};
 return {field,previous:previous?.[field],value:next,companion};
}
