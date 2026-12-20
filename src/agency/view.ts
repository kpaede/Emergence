import {Platform,setIcon} from 'obsidian';
import {t} from '../i18n';
import {button} from '../ui/helpers';
import {iconButton,type PanelContext} from '../ui/panel';
import {renderFieldDescriptions} from '../ui/panels/field-descriptions';
import {appleShortcutsAvailable} from '../shortcuts/launcher';
import {agencyState,type AgencyTask} from './state';
import {startAgency} from './execution';
import {renderAgencyResults} from './results';
import {previousAnswer} from './previous-answer';
import {showContextMenu} from './context-menu';
import {currentFeed,feedsFor} from './chat';
import {chatPicker} from './chat-picker';
import {cliConfig,isCli,isModel} from './cli/model';
import {executorPicker} from './executor-picker';
import {CODEX_EXECUTOR} from '../codex/model';
import {codexAvailable} from '../codex/desktop';
import {selectedConversation} from '../codex/conversation';

/** A transcript and one composer; Obsidian owns fonts, controls and popup menus. */
export function renderAgency(ctx:PanelContext):void {
 const {host,controller:c}=ctx,state=agencyState(ctx.state),draft=state.drafts[state.task];
 if(state.task==='ask'&&!state.chat)currentFeed(state,feedsFor(c.shortcutRuns?.items??[]));
 const ideas=state.task==='ideas',codex=state.executor===CODEX_EXECUTOR,shortcut=!isModel(state.executor),runOnly=shortcut&&!ideas&&draft.runOnly;
 const busy=!!state.busy||!!c.abort||c.applyingIdea||!!c.profilePromptSave;
 host.removeClass('em-analysis-compact');host.addClass('em-agency');
 const modes=host.createDiv({cls:'em-agency-modes',attr:{'aria-label':t('agency.task')}});
 for(const task of ['ask','ideas'] as AgencyTask[]){
  const mode=button(modes,t(task==='ask'?'agency.ask':'labels.suggest_ideas'),()=>{if(task==='ask'&&state.chat)state.executor=state.chat.executor;state.task=task;state.error=undefined;ctx.repaint();},busy);
  mode.setAttribute('aria-pressed',String(state.task===task));mode.dataset.emFocus='agency-task-'+task;
 }
 c.syncAgencyReview();renderAgencyResults(host,ctx);c.syncAgencyReview();
 const composer=host.createDiv({cls:'em-agency-composer'});
 const attachments=composer.createDiv({cls:'em-agency-attachments'});
 const chip=(text:string,remove:()=>void)=>{
  const chip=button(attachments,'',()=>{remove();ctx.repaint();},busy);chip.addClass('em-agency-chip');chip.title=t('agency.removeContext');chip.setAttribute('aria-label',text+': '+t('agency.removeContext'));
  chip.createSpan({text});setIcon(chip.createSpan({cls:'em-agency-chip-remove',attr:{'aria-hidden':'true'}}),'x');
 };
 if(!runOnly){
  if(draft.context!=='prompt')chip(t(draft.context==='selection'?'shortcuts.choice.selection':'shortcuts.choice.note'),()=>{draft.context='prompt';});
  if(!ideas&&draft.includePrevious)chip(t('agency.includePrevious'),()=>{draft.includePrevious=false;});
  if(!ideas&&codex&&draft.continueConversation)chip(t('codex.continue'),()=>{draft.continueConversation=false;});
  if(ideas&&draft.webSearch)chip(t('agency.web'),()=>{draft.webSearch=false;});
  if(ideas&&draft.wikipedia)chip('Wikipedia',()=>{draft.wikipedia=false;});
 }else chip(t('shortcuts.choice.none'),()=>{draft.runOnly=false;});
 attachments.hidden=!attachments.childElementCount;
 const entry=composer.createDiv({cls:'em-agency-entry'});
 const plus=iconButton(entry,'plus',t('agency.addContext'),()=>{});plus.dataset.emFocus='agency-context-menu';plus.setAttribute('aria-haspopup','menu');plus.disabled=busy;plus.onclick=event=>showContextMenu(ctx,event);
 let prompt:HTMLTextAreaElement|undefined;
 if(!ideas&&!runOnly){
  prompt=entry.createEl('textarea',{attr:{rows:'1','aria-label':t('shortcuts.prompt'),placeholder:t('agency.chatPlaceholder')}});prompt.value=draft.text;prompt.disabled=busy;prompt.dataset.emFocus='agency-prompt';
  prompt.oninput=()=>{draft.text=prompt!.value;resize(prompt!);sync();};
  prompt.onkeydown=event=>{if(event.key==='Enter'&&!event.shiftKey&&!event.isComposing){event.preventDefault();if(!start.disabled)start.click();}};
 }else if(runOnly)entry.createSpan({text:t('shortcuts.choice.none'),cls:'em-agency-entry-label'});
 const start=ideas||runOnly?button(entry,t(ideas?'labels.suggest_ideas':'agency.runShortcut'),()=>{void ctx.run(()=>startAgency(ctx));}):iconButton(entry,'arrow-up',t('agency.start'),()=>{void ctx.run(()=>startAgency(ctx));});
 start.addClass('mod-cta');start.dataset.emAction=ideas?'analyze':'agency-start';start.dataset.emFocus='agency-start';
 if(!ideas&&!runOnly)start.addClass('em-agency-send');
 if(c.abort){start.hidden=true;iconButton(entry,'square',t('common.cancel'),()=>c.cancel());}
 const choices=composer.createDiv({cls:'em-agency-executors'});
 if(ideas){
  const profile=compactSelect(choices,t('fieldIdeas.profile'),Object.fromEntries(c.settings().profiles.map(profile=>[profile.id,profile.name])),c.profile.id, id=>{void ctx.run(async()=>{
   const previous=c.settings().activeProfile;c.settings().activeProfile=id;try{await c.persist();c.invalidateAssignments();}catch(error){c.settings().activeProfile=previous;throw error;}
  });});profile.disabled=busy;profile.dataset.emFocus='agency-profile';
 }
 executorPicker(choices,ctx,busy);
 chatPicker(choices,ctx,busy);
 const blockers=ideas?c.assignmentBlockers():[];
 const pending=shortcut?c.shortcutRuns?.pendingShortcut():undefined;
 const feedback=host.createDiv({cls:'em-agency-feedback',attr:{role:'status','aria-live':'polite'}});
 const sync=()=>{
  if(!ideas&&draft.text.trim()==='/clear'){
   start.disabled=busy||!!ctx.state.analysis.ideaEdit;
   feedback.setText(t('agency.clearHint'));feedback.hidden=false;
   return;
  }
  const cli=isCli(state.executor);
  const missing=state.executor==='gemini-api'?!c.settings().geminiApi?.enabled:isCli(state.executor)?!cliConfig(c.settings(),state.executor)?.enabled:codex?!c.settings().codex?.enabled:shortcut&&!c.settings().shortcuts?.some(action=>action.id===state.executor),unavailable=codex||cli?!codexAvailable():shortcut&&!appleShortcutsAvailable();
  const empty=!ideas&&!runOnly&&draft.context==='prompt'&&!draft.text.trim();
  const previousMissing=!ideas&&!runOnly&&draft.includePrevious&&!previousAnswer(c,state.selectedRun);
  const conversationMissing=!ideas&&codex&&draft.continueConversation&&!selectedConversation(c,state.selectedRun);
  start.disabled=busy||!!pending||!!ctx.state.analysis.ideaEdit||empty||missing||unavailable||blockers.length>0||!!previousMissing||!!conversationMissing;
  const message=state.error??(pending?t('shortcuts.waitForResult'):unavailable?t(cli?'agency.cliDesktop':codex?'codex.desktopOnly':'shortcuts.appleOnly'):missing?t('agency.chooseExecutor'):previousMissing?t('agency.choosePrevious'):conversationMissing?t('codex.chooseConversation'):blockers.map(issue=>issue.message).join('\n'));
  feedback.setText(message);feedback.hidden=!message;feedback.toggleClass('em-error',!!state.error);
  if(pending&&!busy){
   const release=button(feedback,t('shortcuts.releaseStopped'),()=>{void ctx.run(async()=>{if(c.shortcutRuns!.pendingShortcut()?.id===pending.id)await c.shortcutRuns!.fail(pending,'',true);});});
   release.title=t('shortcuts.releaseStoppedHelp');release.dataset.emFocus='agency-release-shortcut';
  }
 };sync();
 if(prompt)resize(prompt);
 if(state.executor==='local'&&Platform?.isIosApp)feedback.createDiv({text:t('shortcuts.mobileModelHelp'),cls:'em-muted'});
 if(ideas)renderFieldDescriptions({...ctx,host:host.createDiv({cls:'em-agency-descriptions'})});
}
function compactSelect(host:HTMLElement,label:string,options:Record<string,string>,value:string,change:(value:string)=>void):HTMLSelectElement {
 const select=host.createEl('select',{attr:{'aria-label':label,title:label}});
 for(const [key,text]of Object.entries(options))select.createEl('option',{value:key,text});select.value=value;select.onchange=()=>change(select.value);return select;
}
function resize(text:HTMLTextAreaElement):void {
 text.style.removeProperty('height');if(!text.scrollHeight)return;
 const style=text.ownerDocument.defaultView?.getComputedStyle(text),line=parseFloat(style?.lineHeight??'')||parseFloat(style?.fontSize??'')*1.5;
 if(line)text.style.height=Math.min(text.scrollHeight,line*6)+'px';
}
