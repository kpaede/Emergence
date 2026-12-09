import type {EmergenceController} from '../controller';
import {t} from '../i18n';
import {estimateTextTokens} from '../llm/context';
import {assert} from '../util';
import {shortcutInput,type ShortcutResearch} from './context';
import type {ShortcutPrompt} from './model';
import {shortcutTextPrompt} from './text-prompt';

/** Preserve the structured model request while adding the user's current instruction. */
export function composeShortcutPrompt(prompt:string,source:string,structured=false):string{
 if(!prompt.trim())return source;
 if(!structured)return prompt+'\n\n'+t('shortcuts.sourceContext')+'\n'+source;
 const request=JSON.parse(source) as {instruction?:string;contextWindow:number;requests:{messages:{role:string;content:string}[];prompt?:string;estimatedTokens:number}[]};
 request.instruction=prompt;
 for(const item of request.requests){item.messages.push({role:'user',content:prompt});item.prompt=shortcutTextPrompt(item.messages);item.estimatedTokens+=estimateTextTokens(prompt)+16;}
 request.contextWindow=Math.max(request.contextWindow,...request.requests.map(item=>item.estimatedTokens));
 return JSON.stringify(request);
}
export async function prepareShortcutPrompt(controller:EmergenceController,prompt:ShortcutPrompt,research:ShortcutResearch={},signal:AbortSignal=new AbortController().signal):Promise<string>{
 assert(!signal.aborted,t('shortcuts.sourceChanged'));
 assert(prompt.input!=='none',t('shortcuts.missingInput'));
 if(prompt.input==='prompt'){assert(prompt.text.trim(),t('shortcuts.enterPrompt'));return prompt.text;}
 const source=await shortcutInput(controller,prompt.input,research,signal);
 assert(!signal.aborted,t('shortcuts.sourceChanged'));
 return composeShortcutPrompt(prompt.text,source,prompt.input==='fieldIdeas');
}
