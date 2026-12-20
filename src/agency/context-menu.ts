import {Menu,Modal} from 'obsidian';
import {t} from '../i18n';
import {input,select} from '../ui/helpers';
import type {PanelContext} from '../ui/panel';
import {agencyState} from './state';
import {previousAnswer} from './previous-answer';
import {CODEX_EXECUTOR} from '../codex/model';
import {isCli,isModel} from './cli/model';
import {selectedConversation} from '../codex/conversation';

/** Obsidian owns popup styling, keyboard navigation and outside-click dismissal. */
export function showContextMenu(ctx:PanelContext,event:MouseEvent):void {
 const state=agencyState(ctx.state),draft=state.drafts[state.task],ideas=state.task==='ideas',menu=new Menu();
 const toggleContext=(context:'selection'|'note')=>{draft.runOnly=false;draft.context=draft.context===context?'prompt':context;ctx.repaint();};
 menu.addItem(item=>item.setTitle(t('shortcuts.choice.selection')).setIcon('text-select').setChecked(draft.context==='selection').onClick(()=>toggleContext('selection')));
 menu.addItem(item=>item.setTitle(t('shortcuts.choice.note')).setIcon('file-text').setChecked(draft.context==='note').onClick(()=>toggleContext('note')));
 const free=!state.chat?.context||state.chat.context==='none';
 if(free&&!ideas&&state.executor!=='gemini-api'&&!isCli(state.executor))menu.addItem(item=>item.setTitle(t('agency.includePrevious')).setIcon('messages-square').setChecked(!!draft.includePrevious).setDisabled(!previousAnswer(ctx.controller,state.selectedRun)&&!draft.includePrevious).onClick(()=>{draft.runOnly=false;draft.continueConversation=false;draft.includePrevious=!draft.includePrevious;if(state.chat)state.chat.context='none';ctx.repaint();}));
 if(free&&!ideas&&state.executor===CODEX_EXECUTOR)menu.addItem(item=>item.setTitle(t('codex.continue')).setIcon('message-circle-more').setChecked(!!draft.continueConversation).setDisabled(!selectedConversation(ctx.controller,state.selectedRun)&&!draft.continueConversation).onClick(()=>{draft.includePrevious=false;draft.continueConversation=!draft.continueConversation;if(state.chat)state.chat.context='none';ctx.repaint();}));
 if(ideas){
  menu.addSeparator();
  menu.addItem(item=>item.setTitle(t('agency.webMenu')).setIcon('globe').setChecked(!!draft.webSearch).onClick(()=>{draft.webSearch=!draft.webSearch;ctx.repaint();}));
  menu.addItem(item=>item.setTitle('Wikipedia').setIcon('book-open').setChecked(!!draft.wikipedia).onClick(()=>{draft.wikipedia=!draft.wikipedia;ctx.repaint();}));
  if(draft.webSearch||draft.wikipedia)menu.addItem(item=>item.setTitle(t('agency.editResearch')).setIcon('settings-2').onClick(()=>researchEditor(ctx)));
 }
 if(!ideas&&!isModel(state.executor)&&(free||draft.runOnly)){
  menu.addSeparator();menu.addItem(item=>item.setTitle(t('shortcuts.choice.none')).setIcon('play').setChecked(draft.runOnly).onClick(()=>{draft.runOnly=!draft.runOnly;ctx.repaint();}));
 }
 const close=()=>menu.hide();ctx.signal?.addEventListener('abort',close,{once:true});menu.onHide(()=>ctx.signal?.removeEventListener('abort',close));
 menu.showAtMouseEvent(event);
}
function researchEditor(ctx:PanelContext):void {
 const state=agencyState(ctx.state),draft=state.drafts[state.task],modal=new Modal(ctx.controller.app);modal.setTitle(t('agency.editResearch'));
 if(draft.webSearch){
  input(modal.contentEl,t('labels.web_search_term'),draft.webTerm??'',value=>{draft.webTerm=value;});
  select(modal.contentEl,t('labels.search_suffix'),{general:t('labels.none'),examples:t('labels.examples'),artworks:t('labels.artworks')},draft.webGoal??'general',value=>{draft.webGoal=value as typeof draft.webGoal;});
  modal.contentEl.createEl('p',{text:t('common.only_this_query_is_sent_to_duckduckgo_up_to_two_results'),cls:'em-muted'});
 }
 if(draft.wikipedia){input(modal.contentEl,t('labels.wikipedia_search_term'),draft.wikipediaTerm??'',value=>{draft.wikipediaTerm=value;});modal.contentEl.createEl('p',{text:t('common.only_this_search_term_is_sent_to_wikipedia_your_note_text'),cls:'em-muted'});}
 const close=()=>modal.close();ctx.signal?.addEventListener('abort',close,{once:true});modal.onClose=()=>{ctx.signal?.removeEventListener('abort',close);ctx.repaint();};modal.open();
}
