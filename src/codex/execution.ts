import type {PanelContext} from '../ui/panel';
import type {AgencyDraft} from '../agency/state';
import type {ShortcutRun} from '../shortcuts/runs';
import type {PreviousAnswer} from '../agency/previous-answer';
import type {CodexConversation} from './model';
import {connectCodex} from './desktop';
import {codexTurn} from './session';
import {object} from './rpc';
import {prepareAsk} from '../agency/ask';
import {prepareShortcutIdeas} from '../shortcuts/context';
import {shortcutTextPrompt} from '../shortcuts/text-prompt';
import {wikipediaRequest} from '../ui/wikipedia';
import {webSearchRequest} from '../ui/web-search';
import {receiveAgencyResult} from '../agency/execution';
import {assert} from '../util';
import {t} from '../i18n';
import type {Message} from '../llm/provider';

/** One process per submitted job; account authentication stays inside Codex. */
export async function executeCodex(ctx:PanelContext,run:ShortcutRun,draft:AgencyDraft,previous?:PreviousAnswer,conversation?:CodexConversation):Promise<void>{
 const c=ctx.controller,runs=c.shortcutRuns!,settings=c.settings().codex;assert(settings?.enabled,t('codex.disabled'));assert(!c.abort,t('common.an_action_is_already_running'));
 const abort=c.abort=new AbortController(),close=()=>abort.abort();ctx.signal?.addEventListener('abort',close,{once:true});
 c.notify();
 let connection:Awaited<ReturnType<typeof connectCodex>>|undefined,refresh:number|undefined;
 const notify=()=>{refresh??=window.setTimeout(()=>{refresh=undefined;c.notify();},100);};
 try{
  const ideas=run.agency?.task==='ideas';let prompt:string,schema:unknown;
  if(ideas){
   const prepared=await prepareShortcutIdeas(c,{wikipedia:wikipediaRequest(draft,c.activePath),web:webSearchRequest(draft,c.activePath)},abort.signal,{scope:draft.context});
   run.agency!.request=prepared.snapshot;
   const contexts=object(JSON.parse(prepared.payload)).requests;assert(Array.isArray(contexts)&&contexts.length>0,t('codex.protocolError'));
   // Each context has its own field scope. Execute them separately, just as local/Shortcuts do.
   connection=await connectCodex(c.app,settings,abort.signal);await runs.running(run);
   for(const context of contexts){
    const request=object(context),start=run.outputs.length;assert(Array.isArray(request.messages),t('codex.protocolError'));prompt=shortcutTextPrompt(request.messages as Message[]);schema=request.format;
    const result=await codexTurn(connection.rpc,connection.work,{prompt,model:settings.model,ideas:true,schema},abort.signal,value=>{
     run.outputs.splice(start,run.outputs.length-start,...value.outputs);run.progress=value.progress;notify();
    },connection.readImage);
    run.outputs.splice(start,run.outputs.length-start,...result.outputs);
   }
  }else{
   const prepared=await prepareAsk(c,draft,abort.signal,previous);run.agency!.wikipedia=prepared.wikipedia;run.agency!.webSearch=prepared.webSearch;prompt=shortcutTextPrompt(prepared.messages);
   connection=await connectCodex(c.app,settings,abort.signal);await runs.running(run);
   const result=await codexTurn(connection.rpc,connection.work,{prompt,model:settings.model,ideas:false,conversation},abort.signal,value=>{
    run.outputs=value.outputs;run.progress=value.progress;if(value.conversation)run.agency!.codex=value.conversation;notify();
   },connection.readImage);
   run.outputs=result.outputs;run.agency!.codex=result.conversation;
  }
  assert(!abort.signal.aborted,t('labels.request_cancelled'));assert(run.outputs.length,t('codex.empty'));delete run.progress;
  await receiveAgencyResult(c,run);if(run.status==='error')await runs.saved();else await runs.complete(run);
 }catch(error){await runs.fail(run,error,abort.signal.aborted);}
 finally{if(refresh)window.clearTimeout(refresh);connection?.close();ctx.signal?.removeEventListener('abort',close);if(c.abort===abort)c.abort=undefined;c.notify();}
}
