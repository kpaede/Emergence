import type {PanelState} from '../ui/panel';
import type {WebSearchUiState} from '../ui/web-search';
import type {WikipediaUiState} from '../ui/wikipedia';
import type {ReviewState} from '../review/manager';
import type {IdeaRequestSnapshot} from './ideas';
import type {WikipediaContext} from '../types';
import type {WebSearchContext} from '../llm/web-search';

export type AgencyTask='ask'|'ideas';
export type AgencyContext='prompt'|'selection'|'note';
export interface AgencyDraft extends WebSearchUiState,WikipediaUiState {text:string;context:AgencyContext;runOnly:boolean;includePrevious?:boolean;continueConversation?:boolean}
export interface AgencyState {task:AgencyTask;executor:string;drafts:Record<AgencyTask,AgencyDraft>;displayed?:Partial<Record<AgencyTask,string>>;resultScroll?:Record<string,number>;answerMode?:import('./answer-editors').AnswerMode;hideConnected?:boolean;selectedRun?:string;busy?:boolean;error?:string}
export interface AgencyRun {
 task:AgencyTask;executor:string;prompt:string;context:AgencyContext;runOnly:boolean;
 codex?:import('../codex/model').CodexConversation;
 previousAnswer?:import('./previous-answer').PreviousAnswer;reviewInvalidated?:boolean;request?:IdeaRequestSnapshot;review?:ReviewState;wikipedia?:WikipediaContext;webSearch?:WebSearchContext;
}
export function agencyState(state:PanelState):AgencyState {
 if(!state.analysis.agency){
  const previous=state.analysis.shortcutPrompt;
  state.analysis.agency={task:previous?.input==='fieldIdeas'?'ideas':'ask',executor:'local',drafts:{
   ask:{text:previous?.input!=='fieldIdeas'?previous?.text??'':'',context:previous?.input==='selection'||previous?.input==='note'?previous.input:'prompt',runOnly:previous?.input==='none'},
   ideas:{text:previous?.input==='fieldIdeas'?previous.text:'',context:'note',runOnly:false},
  }};
 }
 return state.analysis.agency;
}
