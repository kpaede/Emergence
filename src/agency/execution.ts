import type {PanelContext} from '../ui/panel';
import {agencyState} from './state';
import {prepareAsk} from './ask';
import {importIdeas} from './ideas';
import {prepareShortcutIdeas} from '../shortcuts/context';
import {appleShortcutsAvailable,openShortcut} from '../shortcuts/launcher';
import {launchShortcut} from '../shortcuts/launch';
import {shortcutPayload,compactShortcutPayload} from '../shortcuts/payload';
import {shortcutTextPrompt} from '../shortcuts/text-prompt';
import {wikipediaRequest} from '../ui/wikipedia';
import {webSearchRequest} from '../ui/web-search';
import {assert,errorMessage} from '../util';
import type {ShortcutRun} from '../shortcuts/runs';
import type {EmergenceController} from '../controller';
import {t} from '../i18n';
import {previousAnswer} from './previous-answer';
import {CODEX_EXECUTOR,codexLabel} from '../codex/model';
import {codexAvailable} from '../codex/desktop';
import {selectedConversation} from '../codex/conversation';
import {executeCodex} from '../codex/execution';

export async function receiveAgencyResult(c:EmergenceController,run:ShortcutRun):Promise<void>{
 const meta=run.agency;
 if(meta?.task==='ask'&&!meta.runOnly&&!run.outputs.length){run.status='error';run.error=t('shortcuts.emptyResult');return;}
 if(meta?.task!=='ideas'||!meta.request)return;
 const text=run.outputs.filter(output=>output.kind==='text').map(output=>output.text).join('\n');
 if(!text.trim()){run.status='error';run.error=t('agency.emptyIdeasReturn');delete meta.request;return;}
 await c.refreshKnowledgeGraph();
 const analysis=importIdeas(meta.request,text,c.graph.snapshot);
 meta.review={analysis,applied:[]};delete meta.request;
 if(analysis.status!=='complete'){run.status='error';run.error=analysis.errors.join('\n');}
 // Selecting the result is explicit; an external callback never replaces another review.
}

export async function startAgency(ctx:PanelContext):Promise<void>{
 const c=ctx.controller,state=agencyState(ctx.state),runs=c.shortcutRuns;
 if(state.busy)return;
 assert(runs,t('shortcuts.interrupted'));assert(!c.abort&&!c.applyingIdea&&!c.profilePromptSave&&!ctx.state.analysis.ideaEdit,t('common.an_action_is_already_running'));
 const task=state.task,executor=state.executor,draft=structuredClone(state.drafts[task]);
 if(task==='ideas')draft.text='';
 const codex=executor===CODEX_EXECUTOR,runOnly=task==='ask'&&executor!=='local'&&!codex&&draft.runOnly;
 const conversation=task==='ask'&&codex&&draft.continueConversation?selectedConversation(c,state.selectedRun):undefined;
 if(task==='ask'&&codex&&draft.continueConversation)assert(conversation,t('codex.chooseConversation'));
 if(conversation)draft.includePrevious=false;
 const previous=task==='ask'&&!runOnly&&draft.includePrevious?previousAnswer(c,state.selectedRun):undefined;
 if(task==='ask'&&!runOnly&&draft.includePrevious)assert(previous,t('agency.choosePrevious'));
 const action=executor==='local'?{id:'local',name:t('agency.local',{model:c.settings().model}),label:''}:codex&&c.settings().codex?.enabled?{id:CODEX_EXECUTOR,name:codexLabel(c.settings().codex?.model),label:''}:c.settings().shortcuts?.find(action=>action.id===executor);
 assert(action,t('agency.chooseExecutor'));assert(!codex||codexAvailable(),t('codex.desktopOnly'));assert(executor==='local'||codex||appleShortcutsAvailable(),t('shortcuts.appleOnly'));
 state.busy=true;state.error=undefined;c.status=t('shortcuts.status.preparing');let run:ShortcutRun|undefined,externalAbort:AbortController|undefined;
 try{
  if(!runOnly&&draft.context!=='prompt')c.captureActive();
  const path=c.activePath;
  run=await runs.begin(action,path,runOnly?'none':task==='ideas'?'fieldIdeas':draft.context);
  run.agency={task,executor,prompt:draft.text,context:draft.context,runOnly,...(previous?{previousAnswer:previous}:{})};state.selectedRun=run.id;(state.displayed??={})[task]=run.id;c.agencySelectedRun=run.id;
  const research={wikipedia:wikipediaRequest(draft,path),web:webSearchRequest(draft,path)};
  await runs.saved();if(task==='ask'&&!runOnly&&state.drafts.ask.text===draft.text)state.drafts.ask.text='';ctx.repaint();
  if(executor==='local'){
   await runs.running(run);
   if(task==='ideas'){
    await c.analyze(research.wikipedia,research.web,{instruction:draft.text,scope:draft.context});
    run.agency.review=c.review.snapshot();
    const analysis=run.agency.review?.analysis;
    if(!analysis||analysis.status==='cancelled')await runs.fail(run,'',true);
    else if(analysis?.status==='partial')await runs.fail(run,analysis.errors.join('\n'));
    else await runs.complete(run);
   }else{
    const response=await (previous?c.ask(draft,previous):c.ask(draft));run.outputs.push({kind:'text',text:response.text});run.agency.wikipedia=response.wikipedia;run.agency.webSearch=response.webSearch;await runs.complete(run);
   }
  }else if(codex){await executeCodex(ctx,run,draft,previous,conversation);
  }else{
   assert(!c.abort,t('common.an_action_is_already_running'));
   externalAbort=c.abort=new AbortController();c.notify();
   const close=()=>externalAbort?.abort();ctx.signal?.addEventListener('abort',close,{once:true});
   try{
    let payload:string|undefined;
    const callbacks=runs.callbacks(run,c.app.vault.getName());
    if(!runOnly){
     if(task==='ideas'){
      const prepared=await prepareShortcutIdeas(c,research,externalAbort.signal,{instruction:draft.text,scope:draft.context});
      run.agency.request=prepared.snapshot;payload=shortcutPayload({input:'fieldIdeas',text:draft.text},prepared.payload,callbacks);
     }else{
      const prepared=await prepareAsk(c,draft,externalAbort.signal,previous);run.agency.wikipedia=prepared.wikipedia;run.agency.webSearch=prepared.webSearch;
      payload=shortcutPayload({input:draft.context,text:draft.text},shortcutTextPrompt(prepared.messages),callbacks);
     }
    }
    if(payload!==undefined)payload=compactShortcutPayload(payload);
    assert(!externalAbort.signal.aborted,t('labels.request_cancelled'));await runs.saved();await runs.running(run);
    const started=await launchShortcut(action,payload,externalAbort.signal,openShortcut,callbacks);
    if(!started)await runs.fail(run,'',true);
   }finally{ctx.signal?.removeEventListener('abort',close);if(c.abort===externalAbort)c.abort=undefined;c.notify();}
  }
 }catch(error){
  const cancelled=externalAbort?.signal.aborted||/cancel|abgebroch/iu.test(errorMessage(error));
  state.error=cancelled?undefined:errorMessage(error);
  if(task==='ask'&&!runOnly&&!state.drafts.ask.text)state.drafts.ask.text=draft.text;
  if(run)await runs.fail(run,error,cancelled);
 }finally{state.busy=false;ctx.repaint();}
}
