import {MarkdownView} from 'obsidian';
import type {EmergenceController} from '../controller';
import {t} from '../i18n';
import {assert,clone,hash} from '../util';
import {prepareAssignments} from '../llm/assignment-context';
import {ContextBudgetError,estimateTextTokens} from '../llm/context';
import {searchQuery,type WebSearchRequest} from '../llm/web-search';
import type {WikipediaRequest} from '../types';
import type {ShortcutInput} from './model';
import {shortcutTextPrompt} from './text-prompt';
import {snapshotIdeas,type IdeaRequestSnapshot} from '../agency/ideas';

export interface ShortcutResearch {wikipedia?:WikipediaRequest;web?:WebSearchRequest}
/** Snapshot the same source, selected fields, profile and context builder as normal analysis. */
export async function shortcutInput(controller:EmergenceController,input:Exclude<ShortcutInput,'none'|'prompt'>,research:ShortcutResearch={},signal:AbortSignal=new AbortController().signal):Promise<string>{
 controller.captureActive();const path=controller.activePath,file=controller.app.vault.getFileByPath(path);
 assert(file?.extension==='md',t('common.open_a_markdown_note_first'));
 const current=()=>assert(!signal.aborted&&controller.activePath===path,t('shortcuts.sourceChanged'));
 current();
 const editor=controller.app.workspace.activeEditor;
 const view=controller.app.workspace.getLeavesOfType('markdown').map(leaf=>leaf.view).find((view):view is MarkdownView=>view instanceof MarkdownView&&view.file?.path===path&&view.getMode()==='source');
 const active=(editor?.file?.path===path?editor.editor:undefined)??view?.editor;
 if(input==='selection'){const selection=active?.getSelection()??controller.selection;assert(selection.trim(),t('shortcuts.selectText'));return selection;}
 const uri='obsidian://open?'+new URLSearchParams({vault:controller.app.vault.getName(),file:path}).toString().replace(/\+/gu,'%20');
 if(input==='noteLink')return uri;
 const content=active?.getValue()??await controller.app.vault.read(file);current();
 if(input==='note')return content;
 return (await prepareShortcutIdeas(controller,research,signal)).payload;
}

/** Capture the request and its validation scope before leaving Obsidian. */
export async function prepareShortcutIdeas(controller:EmergenceController,research:ShortcutResearch={},signal:AbortSignal=new AbortController().signal,request:{instruction?:string;scope?:'note'|'selection'|'prompt'}={}):Promise<{payload:string;snapshot:IdeaRequestSnapshot}>{
 controller.captureActive();const path=controller.activePath,file=controller.app.vault.getFileByPath(path);
 assert(file?.extension==='md',t('common.open_a_markdown_note_first'));
 const current=()=>assert(!signal.aborted&&controller.activePath===path,t('shortcuts.sourceChanged'));
 const editor=controller.app.workspace.activeEditor;
 const view=controller.app.workspace.getLeavesOfType('markdown').map(leaf=>leaf.view).find((view):view is MarkdownView=>view instanceof MarkdownView&&view.file?.path===path&&view.getMode()==='source');
 const active=(editor?.file?.path===path?editor.editor:undefined)??view?.editor;
 const content=active?.getValue()??await controller.app.vault.read(file);current();
 const sourceText=request.scope==='prompt'?'':request.scope==='selection'?(active?.getSelection()??controller.selection):undefined;
 if(request.scope==='selection'&&sourceText!==undefined)assert(sourceText.trim(),t('shortcuts.selectText'));
 const uri='obsidian://open?'+new URLSearchParams({vault:controller.app.vault.getName(),file:path}).toString().replace(/\+/gu,'%20');
 await controller.refreshKnowledgeGraph();current();
 const settings=clone(controller.settings()),profile=clone(controller.profile),options=controller.assignmentOptions(content),graph=controller.graph.snapshot;
 const title=file.basename||path.split('/').at(-1)!.replace(/\.md$/u,'');
 const [wikipedia,webSearch]=await Promise.all([
  research.wikipedia?.enabled?controller.wikipedia.lookup(research.wikipedia.term?.trim()||title,signal):undefined,
  research.web?.enabled?controller.webSearch.lookup(searchQuery(research.web.term?.trim()||title,research.web.goal),signal):undefined,
 ]);current();
 const output=profile.outputs.find(item=>item.enabled&&item.kind==='relations');assert(output,t('fieldIdeas.enable_a_relation_module_in_the_analysis_profile'));
 const configured={...options,instruction:request.instruction,...(sourceText!==undefined?{sourceText}:{}),fields:options.fields.filter(field=>!output.allowedEdgeTypes.length||output.allowedEdgeTypes.includes(field)),...wikipedia?{wikipedia}:{},...webSearch?{webSearch}:{}};
 let prepared:ReturnType<typeof prepareAssignments>,expanded=false,contextWindow=settings.numCtx;
 try{prepared=prepareAssignments(path,content,graph,profile,settings,configured);}
 catch(error){
  if(!(error instanceof ContextBudgetError))throw error;
  // The receiving shortcut owns its model/context. Export the complete source instead of
  // requiring a local Ollama summary merely to launch a shortcut on iPhone or iPad.
  const context=Math.max(settings.numCtx,estimateTextTokens(content)*3+65536);
  prepared=prepareAssignments(path,content,graph,profile,{...settings,numCtx:context},configured);expanded=true;contextWindow=context;
 }
 const payload=JSON.stringify({schema:'emergence.field-ideas.v1',source:{vault:controller.app.vault.getName(),path,title,uri},
  preparation:expanded?'full-source-for-shortcut':'same-as-local',contextWindow,localContextWindow:settings.numCtx,
  model:{name:settings.model,temperature:profile.temperature,think:settings.think},
  requests:prepared.contexts.map(context=>({messages:context.messages,prompt:shortcutTextPrompt(context.messages)+'\n\n'+t('agency.appleIdeasOutput'),format:context.format,maxTokens:context.maxTokens,fields:context.fields,titleMode:context.titleMode,estimatedTokens:context.estimatedTokens})),
 });
 return {payload,snapshot:snapshotIdeas(path,content,await hash(content),configured,prepared)};
}
