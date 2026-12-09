import {Menu,setIcon} from 'obsidian';
import {t} from '../i18n';
import type {PanelContext} from '../ui/panel';
import {shortcutLabel} from '../shortcuts/model';
import {appleShortcutsAvailable} from '../shortcuts/launcher';
import {agencyState} from './state';
import {CODEX_EXECUTOR,codexLabel} from '../codex/model';
import {codexAvailable} from '../codex/desktop';

/** Use Obsidian's menu so icons work in the list as well as on the selected item. */
export function executorPicker(host:HTMLElement,ctx:PanelContext,busy:boolean):void {
 const state=agencyState(ctx.state),c=ctx.controller;
 const entries=[{id:'local',name:t('agency.local',{model:c.settings().model}),icon:'',available:true},
  ...(c.settings().codex?.enabled?[{id:CODEX_EXECUTOR,name:codexLabel(c.settings().codex?.model),icon:'terminal',available:codexAvailable()}]:[]),
  ...(c.settings().shortcuts??[]).map(action=>({id:action.id,name:shortcutLabel(action),icon:'layers-2',available:appleShortcutsAvailable()}))];
 const selected=entries.find(entry=>entry.id===state.executor);
 const button=host.createEl('button',{cls:'em-agency-model',attr:{type:'button','aria-label':t('agency.executeWith')+': '+(selected?.icon==='layers-2'?'Apple Shortcuts · ':'')+(selected?.name??t('agency.executorMissing')),'aria-haspopup':'menu','aria-expanded':'false',title:selected?.icon==='layers-2'?t('agency.shortcutDisclosure'):selected?.id===CODEX_EXECUTOR?t('codex.disclosure'):selected?.name??t('agency.executorMissing')}});
 button.disabled=busy;button.value=state.executor;button.dataset.emFocus='agency-executor';
 if(selected?.icon)setIcon(button.createSpan({attr:{'aria-hidden':'true'}}),selected.icon);
 button.createSpan({text:selected?.name??t('agency.executorMissing'),cls:'em-agency-model-label'});
 setIcon(button.createSpan({attr:{'aria-hidden':'true'}}),'chevron-down');
 button.onkeydown=event=>{if(event.key==='ArrowDown'){event.preventDefault();button.click();}};
 button.onclick=event=>{
  const menu=new Menu();button.setAttribute('aria-expanded','true');
  for(const entry of entries)menu.addItem(item=>{
   item.setTitle(entry.name).setChecked(state.executor===entry.id).setDisabled(!entry.available);
   if(entry.icon)item.setIcon(entry.icon);
   item.onClick(()=>{state.executor=entry.id;state.error=undefined;ctx.repaint();});
  });
  const close=()=>menu.hide();ctx.signal?.addEventListener('abort',close,{once:true});
  menu.onHide(()=>{button.setAttribute('aria-expanded','false');ctx.signal?.removeEventListener('abort',close);});menu.showAtMouseEvent(event);
 };
}
