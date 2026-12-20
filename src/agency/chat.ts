import type {Message} from '../llm/provider';
import type {ShortcutRun} from '../shortcuts/runs';
import type {AgencyState,Feed} from './state';
import {answerText} from './answer-text';

export function taskForRun(run:ShortcutRun){return run.agency?.task??(run.input==='fieldIdeas'?'ideas':'ask');}

/** One timeline for both modes. Keep the order of questions within each chat. */
export function feedsFor(items:readonly ShortcutRun[]){
 const groups=new Map<string,ShortcutRun[]>();
 const latest=new Map<string,number>();
 for(const run of items.slice().reverse()){
  if(taskForRun(run)!=='ask')continue;
  const id=run.agency?.chatId??run.id;
  latest.set(id,Math.max(latest.get(id)??0,run.updatedAt));
  const group=groups.get(id)??[];
  groups.delete(id);
  group.push(run);groups.set(id,group);
 }
 return new Map([...groups].sort(([a],[b])=>latest.get(a)!-latest.get(b)!));
}
function restoreFeed(state:AgencyState,id:string,turns:ShortcutRun[]):Feed{
 const saved=state.feeds?.find(f=>f.id===id);
 if(saved)return saved;
 const feed:Feed={id,executor:state.executor};
 for(const turn of turns){
  const a=turn.agency;
  if(a?.executor==='gemini-api')feed.apiModel=a.model;
  if(a){feed.executor=a.executor;feed.context=a.historyMode;}
  if(a?.executor==='gemini-cli')feed.cliModel=a.model;
 }
 return feed;
}
export function currentFeed(state:AgencyState,groups:Map<string,ShortcutRun[]>){
 state.feeds=state.feeds?.filter(f=>groups.has(f.id));
 if(!state.chat){
  const id=state.displayed?.ask??state.selectedRun;
  const selected=Array.from(groups).find(([,turns])=>turns.some(r=>r.id===id))??Array.from(groups).at(-1);
  state.chat=selected?restoreFeed(state,selected[0],selected[1]):{id:crypto.randomUUID(),executor:state.executor};
  if(selected&&state.chat.context&&state.chat.context!=='none')state.executor=state.chat.executor;
  else if(selected){state.chat.executor=state.executor;state.chat.context='none';}
 }
 return state.chat;
}
export function goToFeed(state:AgencyState,id:string|undefined,turns:ShortcutRun[]){
 const current=state.chat;
 if(current){
  current.executor=state.executor;
  state.feeds=[current,...(state.feeds??[]).filter(f=>f.id!==current.id)].slice(0,20);
 }
 const feed=id?restoreFeed(state,id,turns):state.blankFeed??{id:crypto.randomUUID(),executor:state.executor};
 if(turns.length&&!state.feeds?.some(f=>f.id===id))feed.executor=turns.at(-1)?.agency?.executor??state.executor;
 state.chat=feed;state.executor=feed.executor;
 state.error=undefined;
 state.drafts.ask.includePrevious=false;
 state.drafts.ask.continueConversation=false;
}
export function changeMode(state:AgencyState,mode:import('./session').HistoryMode,turns:readonly ShortcutRun[]){
 const feed=state.chat!;
 const kind=(value='none')=>value==='last'||value==='full'?'replay':value;
 if(turns.length&&kind(turns.at(-1)?.agency?.historyMode)!==kind(mode)){
  state.blankFeed=undefined;
  goToFeed(state,undefined,[]);
  state.chat={...feed,id:state.chat!.id};
  state.selectedRun=undefined;
  if(state.displayed)delete state.displayed.ask;
 }
 state.chat!.context=mode;
 state.chat!.executor=state.executor;
 state.error=undefined;
}
export function chatMessages(turns:readonly ShortcutRun[]):Message[]{
 const messages:Message[]=[];
 for(const turn of turns){
  if(turn.status!=='complete'||!turn.agency)continue;
  const answer=answerText(turn);
  if(!answer.trim())continue;
  // Replay only the visible discussion, never a previous note attachment.
  messages.push({role:'user',content:turn.agency.prompt},{role:'assistant',content:answer});
 }
 return messages;
}
