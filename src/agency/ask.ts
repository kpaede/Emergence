import type {EmergenceController} from '../controller';
import type {AgencyDraft} from './state';
import type {Message} from '../llm/provider';
import {shortcutInput} from '../shortcuts/context';
import type {WebSearchContext} from '../llm/web-search';
import type {WikipediaContext} from '../types';
import {assert} from '../util';
import {t} from '../i18n';
import type {PreviousAnswer} from './previous-answer';

export interface AskRequest {messages:Message[];contextText?:string;wikipedia?:WikipediaContext;webSearch?:WebSearchContext}
/** Ordinary prompts require neither a note nor a relation profile. */
export async function prepareAsk(c:EmergenceController,draft:AgencyDraft,signal:AbortSignal,previous?:PreviousAnswer):Promise<AskRequest>{
 assert(!signal.aborted,t('labels.request_cancelled'));
 const path=c.activePath;
 const source=draft.context==='prompt'?'':await shortcutInput(c,draft.context,{},signal);
 assert(draft.text.trim()||source.trim(),t('shortcuts.enterPrompt'));
 if(draft.includePrevious)assert(previous?.text.trim(),t('agency.choosePrevious'));
 const contextText=[source?t('shortcuts.sourceContext')+'\n'+source:'',draft.includePrevious&&previous?t('agency.previousContext')+'\n'+previous.text:''].filter(Boolean).join('\n\n');
 const text=[draft.text,contextText].filter(Boolean).join('\n\n');
 assert(!signal.aborted&&(draft.context==='prompt'||path===c.activePath),t('shortcuts.sourceChanged'));
 const messages:Message[]=[{role:'system',content:t('agency.askSystem')},...draft.history??[],{role:'user',content:text}];
 return {messages,contextText};
}
