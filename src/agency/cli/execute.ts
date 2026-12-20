import type {EmergenceController} from '../../controller';
import {t} from '../../i18n';
import {assert} from '../../util';
import type {ShortcutRun} from '../../shortcuts/runs';
import {shortcutTextPrompt} from '../../shortcuts/text-prompt';
import {prepareShortcutIdeas,type ShortcutResearch} from '../../shortcuts/context';
import type {Message} from '../../llm/provider';
import type {AgencyDraft} from '../state';
import {prepareAsk} from '../ask';
import type {PreviousAnswer} from '../previous-answer';
import {cliConfig,type CliId} from './model';
import {geminiBody} from './gemini-model';
import {runGemini} from './gemini';
import {runCli} from './desktop';

export async function executeExternal(c:EmergenceController,id:CliId|'gemini-api',run:ShortcutRun,draft:AgencyDraft,research:ShortcutResearch,signal:AbortSignal,previous?:PreviousAnswer){
 const settings=c.settings();
 const send=(messages:Message[],schema?:unknown)=>{
  const ideas=schema!==undefined;
  const instructions=ideas?'Return only JSON matching this schema.\n'+JSON.stringify(schema):t('agency.markdownReply');
  if(id==='gemini-api'){
   assert(settings.geminiApi?.enabled,t('agency.chooseExecutor'));
   return runGemini(c.app,{...settings.geminiApi,model:meta.model??settings.geminiApi.model},signal,settings.timeoutMs,geminiBody(ideas?[{role:'system',content:instructions},...messages]:messages,draft.geminiContext??'none',ideas));
  }
  const config=cliConfig(settings,id);
  assert(config?.enabled,t('agency.chooseExecutor'));
  return runCli(c.app,id,{...config,model:meta.model??config.model},signal,settings.timeoutMs,shortcutTextPrompt([{role:'system',content:instructions},...messages]),meta.session);
 };
 const runs=c.shortcutRuns!,meta=run.agency!;
 if(meta.task==='ideas'){
  const prepared=await prepareShortcutIdeas(c,research,signal,{scope:draft.context});
  meta.request=prepared.snapshot;
  const {requests}=JSON.parse(prepared.payload) as {requests:{messages:Message[];format:unknown}[]};
  await runs.running(run);
  for(const request of requests){
   const text=await send(request.messages,request.format);
   run.outputs.push({kind:'text',text});
  }
 }else{
  const request=await prepareAsk(c,draft,signal,previous);
  if(meta.session&&request.contextText)meta.session.attachment=request.contextText;
  meta.wikipedia=request.wikipedia;meta.webSearch=request.webSearch;
  await runs.running(run);
  run.outputs.push({kind:'text',text:await send(request.messages)});
 }
 assert(!signal.aborted,t('labels.request_cancelled'));
}
