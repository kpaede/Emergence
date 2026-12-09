import type {AnalysisResult,GraphSnapshot} from '../types';
import type {AssignmentOptions,prepareAssignments} from '../llm/assignment-context';
import {applyAssignmentResponse} from '../llm/assignment-response';
import {assert,errorMessage} from '../util';
import {t} from '../i18n';

/** No graph copy: retain the exact schema, source version and eligible title IDs. */
export interface IdeaRequestSnapshot {
 source:string;content:string;sourceVersion:string;options:AssignmentOptions;title:string;targets:string[];
 contexts:{format:ReturnType<typeof prepareAssignments>['contexts'][number]['format'];refs:[string,string][]}[];
}
export function snapshotIdeas(source:string,content:string,sourceVersion:string,options:AssignmentOptions,prepared:ReturnType<typeof prepareAssignments>):IdeaRequestSnapshot {
 return {source,content:options.sourceText===''?'':content,sourceVersion,options:structuredClone(options),title:prepared.title,targets:prepared.targets.map(n=>n.id),
  contexts:prepared.contexts.map(context=>({format:context.format,refs:[...context.refs].map(([key,node])=>[key,node.id])}))};
}

/** Accept a single JSON object, a fenced object, or one object per exported request. */
export function ideaReplies(text:string):string[] {
 const input=text.trim();
 const replies:string[]=[];let start=-1,depth=0,quoted=false,escaped=false,fenced=false,closing=false;
 for(let i=0;i<input.length;i++){
  const c=input[i]!;
  if(start<0){
   if(/\s/u.test(c))continue;
   if(closing){assert(input.slice(i,i+3)==='```',t('agency.invalidIdeas'));fenced=false;closing=false;i+=2;continue;}
   if(c==='`'){const opening=/^```(?:json)?[ \t]*(?:\r?\n|(?=\{))/iu.exec(input.slice(i));assert(opening,t('agency.invalidIdeas'));fenced=true;i+=opening[0].length-1;continue;}
   assert(c==='{',t('agency.invalidIdeas'));start=i;depth=1;continue;
  }
  if(quoted){if(escaped)escaped=false;else if(c==='\\')escaped=true;else if(c==='"')quoted=false;continue;}
  if(c==='"')quoted=true;else if(c==='{')depth++;else if(c==='}'&&--depth===0){replies.push(input.slice(start,i+1));start=-1;closing=fenced;}
 }
 assert(start<0&&!fenced&&replies.length>0,t('agency.invalidIdeas'));return replies;
}
export function importIdeas(snapshot:IdeaRequestSnapshot,text:string,graph:GraphSnapshot):AnalysisResult {
 const id=crypto.randomUUID(),result:AnalysisResult={id,source:snapshot.source,sourceVersion:snapshot.sourceVersion,
  suggestions:[],candidates:[],artifacts:[],completed:0,total:snapshot.contexts.length,status:'complete',errors:[],discarded:0,
  fields:[...snapshot.options.fields],associative:true,wikipedia:snapshot.options.wikipedia,webSearch:snapshot.options.webSearch};
 try{
  assert(snapshot.options.associative,t('agency.invalidIdeas'));
  const replies=ideaReplies(text);assert(replies.length===snapshot.contexts.length,t('agency.replyCount',{expected:snapshot.contexts.length,actual:replies.length}));
  const nodes=new Map(graph.nodes.map(node=>[node.id,node]));
  const prepared={title:snapshot.title,targets:snapshot.targets.flatMap(id=>nodes.get(id)??[]),
   contexts:snapshot.contexts.map(context=>({format:context.format,evidence:[],refs:new Map(context.refs.flatMap(([key,id])=>{const node=nodes.get(id);return node?[[key,node] as const]:[];}))})),
   sections:snapshot.contexts.map(()=>({content:snapshot.content}))};
  for(const [index,response]of replies.entries()){
   applyAssignmentResponse(response,result,prepared,index,graph,snapshot.content,snapshot.options,new AbortController().signal);result.completed++;
  }
 }catch(error){result.status='partial';result.errors.push(errorMessage(error));}
 return result;
}
