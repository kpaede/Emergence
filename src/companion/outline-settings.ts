import type {SettingDefinitionItem} from 'obsidian';
import type {Settings} from '../types';
import {locale,t} from '../i18n';
import {markerRefreshSeconds} from './outline-preferences';
import {defaultCheckboxColors} from './checkbox-preferences';

export function outlineSettingDefinitions(settings:Settings,disabled:()=>boolean):SettingDefinitionItem[]{
 const seconds=new Intl.NumberFormat(locale(),{style:'unit',unit:'second',unitDisplay:'long'}),intervals=[...new Set([1,5,10,30,60,300,markerRefreshSeconds(settings)])].sort((a,b)=>a-b);
 return [
  {type:'group',heading:t('companion.outline'),items:[
  {name:t('companion.showCalloutHeadings'),desc:t('companion.showCalloutHeadingsHelp'),control:{type:'toggle',key:'companion_showCalloutHeadings',defaultValue:false,disabled}},
  {name:t('companion.outlineSizes'),desc:t('companion.outlineSizesHelp'),aliases:['Zeichen','Balken','Abschnittslänge','Character count','Section size'],control:{type:'dropdown',key:'companion_outlineSizes',defaultValue:'off',options:{off:t('companion.outlineSizesOff'),section:t('companion.outlineSizesSection'),subtree:t('companion.outlineSizesSubtree')},disabled}},
  {name:t('companion.countWhitespace'),desc:t('companion.countWhitespaceHelp'),control:{type:'toggle',key:'companion_countWhitespace',defaultValue:true,disabled}},
  {name:t('companion.countFootnotes'),desc:t('companion.countFootnotesHelp'),control:{type:'toggle',key:'companion_countFootnotes',defaultValue:true,disabled}},
  ]},
  {type:'group',heading:t('companion.checkboxMarkers'),items:[
  {name:t('companion.showCompletedCheckboxes'),desc:t('companion.checkboxMarkersHelp')+' '+t('companion.showCompletedCheckboxesHelp'),control:{type:'toggle',key:'companion_showCompletedCheckboxes',defaultValue:false,disabled}},
  {name:t('companion.openCheckboxColor'),control:{type:'color',key:'companion_openCheckboxColor',defaultValue:defaultCheckboxColors.open,disabled}},
  {name:t('companion.completedCheckboxColor'),control:{type:'color',key:'companion_completedCheckboxColor',defaultValue:defaultCheckboxColors.completed,disabled}},
  {name:t('companion.markerRefreshInterval'),desc:t('companion.markerRefreshIntervalHelp'),control:{type:'dropdown',key:'companion_markerRefreshSeconds',defaultValue:'5',options:Object.fromEntries(intervals.map(value=>[String(value),seconds.format(value)])),disabled}},
  ]},
  {type:'group',heading:t('companion.outlineDefaults'),items:[
  {name:t('companion.defaultIgnoredHeadings'),desc:t('companion.defaultIgnoredHeadingsHelp'),control:{type:'textarea',key:'companion_defaultIgnoredHeadings',defaultValue:'',rows:3,placeholder:t('companion.ignoredHeadingsExample'),disabled}},
  {name:t('companion.defaultCharacterTarget'),desc:t('companion.defaultCharacterTargetHelp'),control:{type:'text',key:'companion_defaultCharacterTarget',defaultValue:'',placeholder:'300000',disabled}},
  ]},
 ];
}
