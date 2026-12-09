import type {EmergenceController} from '../controller';
import {CODEX_EXECUTOR,type CodexConversation} from './model';
export function selectedConversation(c:EmergenceController,selectedRun?:string):CodexConversation|undefined {
 const id=c.agencySelectedRun??selectedRun,run=c.shortcutRuns?.items.find(run=>run.id===id);
 const conversation=run?.agency?.codex;
 if(run?.status!=='complete'||run.agency?.task!=='ask'||run.agency.executor!==CODEX_EXECUTOR||!conversation||typeof conversation.threadId!=='string'||typeof conversation.turnId!=='string')return;
 return {...conversation};
}
