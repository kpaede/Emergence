import type {Settings} from '../types';
import {featureEnabled,featureForTab} from '../features';
import {t} from '../i18n';
import type {Tab} from './panel';

/** Keep the former type registered so existing Obsidian layouts can be migrated. */
export const LEGACY_VIEW_TYPE='emergence-workspace';
export const workspaceTabs:readonly Tab[]=['companion','graph','analysis','mermaid','argdown','tetrad','search'];
export const defaultWorkspaceTabs:readonly Tab[]=['companion','graph','analysis'];
export const workspaceViewType=(tab:Tab):string=>'emergence-'+(tab==='analysis'?'agency':tab);
export function workspaceLabel(tab:Tab):string{
 switch(tab){
  case 'companion':return t('companion.title');case 'graph':return t('common.graph');case 'analysis':return t('common.field_ideas');
  case 'mermaid':return t('mermaid.mermaid');case 'argdown':return t('argdown.argdown');case 'tetrad':return t('tetrad.title');case 'search':return t('common.search');
 }
}
export {workspaceIcon} from './workspace-icons';
export function validWorkspaceTabs(value:unknown):value is Tab[]{return Array.isArray(value)&&value.length<=workspaceTabs.length&&new Set(value).size===value.length&&value.every(tab=>workspaceTabs.includes(tab as Tab));}
export function configuredWorkspaceTabs(settings:Settings):Tab[]{return [...settings.workspaceViews??defaultWorkspaceTabs];}
export function openingWorkspaceTabs(settings:Settings):Tab[]{return configuredWorkspaceTabs(settings).filter(tab=>featureEnabled(settings,featureForTab(tab)));}
