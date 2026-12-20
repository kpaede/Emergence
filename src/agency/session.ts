import type {ShortcutRun} from '../shortcuts/runs';
import type {ContextMode} from './cli/gemini-model';
import type {Feed} from './state';
import type {Settings} from '../types';
import {assert} from '../util';
import {t} from '../i18n';

export type HistoryMode=ContextMode|'native';
export interface SessionTurn {step:number;sessionId?:string;attachment?:string}
export const canResume=(executor:string)=>executor==='gemini-cli';
export const validSessionId=(id:unknown):id is string=>typeof id==='string'&&/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/iu.test(id);

export function historyMode(feed:Feed,executor:string,settings:Settings):HistoryMode{
 if(feed.executor!==executor)return 'none';
 return feed.context??(executor==='gemini-api'?settings.geminiApi?.context??'last':canResume(executor)?'native':'none');
}
export function sessionTurns(turns:readonly ShortcutRun[],executor:string){
 return turns.filter(r=>r.agency?.executor===executor&&r.agency.session&&r.status!=='error'&&r.status!=='cancelled');
}

/** Never resume "latest". Require a complete chain of displayed exchanges in this feed. */
export function nextSession(turns:readonly ShortcutRun[],executor:string){
 const past=sessionTurns(turns,executor);
 const previous=past.at(-1)?.agency;
 const complete=past.every((r,i)=>r.status==='complete'&&r.agency?.session?.step===i+1&&validSessionId(r.agency.session.sessionId));
 assert(canResume(executor)&&complete&&(!previous||validSessionId(previous.session?.sessionId)),t('agency.sessionInterrupted'));
 return {step:past.length+1,sessionId:previous?.session?.sessionId};
}
