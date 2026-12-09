import {describe,expect,it,vi} from 'vitest';
import {defaults} from '../src/config';
import {DocumentAnalyzer} from '../src/llm/analyzer';
import type {LLMProvider} from '../src/llm/provider';
import {prepareAssignments} from '../src/llm/assignment-context';
import {importIdeas,ideaReplies,snapshotIdeas} from '../src/agency/ideas';
import {prepareAsk} from '../src/agency/ask';
import {ReviewManager} from '../src/review/manager';
import {ShortcutRuns} from '../src/shortcuts/runs';
import {content,graph,profile,result,writerFixture} from './fixtures';
import {hash} from '../src/util';
import type {EmergenceController} from '../src/controller';

const options={fields:['Überbau'],folders:[],allowNew:true,maxSuggestions:4,outputId:'relations',associative:true};
const provider=(response:string):LLMProvider=>({chat:vi.fn(async()=>response),cancel:()=>{},health:async()=>({models:[],thinking:false,version:'',metadata:{}})});
async function snapshot(){return snapshotIdeas('Quelle.md',content,await hash(content),options,prepareAssignments('Quelle.md',content,graph(),profile(),defaults(),options));}

describe('one idea review contract for both executors',()=>{
 it('resolves external ideas exactly like local ideas and leaves field assignment to the user',async()=>{
  const response='{"ideas":["Isoliert","Alt","Neuer Begriff","Quelle"]}',g=graph();
  const local=await new DocumentAnalyzer(provider(response)).analyze('Quelle.md',content,g,profile(),defaults(),new AbortController().signal,()=>{},options);
  const external=importIdeas(await snapshot(),response,g);
  const meaning=(a:typeof local)=>a.suggestions.map(({target,targetKind,field,property,value,evidence,status})=>({target,targetKind,field,property,value,evidence,status}));
  expect(meaning(external)).toEqual(meaning(local));expect(external.status).toBe('complete');
  expect(external.suggestions.every(s=>s.field===''&&s.property===''&&s.status==='pending')).toBe(true);
  expect(external.sourceVersion).toBe(await hash(content));expect(external.discarded).toBe(1);
 });
 it('imports fenced JSON and repeated JSON objects while rejecting prose and incomplete responses',async()=>{
  expect(ideaReplies('```json\n{"ideas":["A {B}"]}\n```')).toEqual(['{"ideas":["A {B}"]}']);
  expect(ideaReplies('{"ideas":["A"]}\n{"ideas":["B"]}')).toHaveLength(2);
  expect(ideaReplies('```json\n{"ideas":["A"]}\n```\n\n```json\n{"ideas":["B"]}\n```')).toEqual(['{"ideas":["A"]}','{"ideas":["B"]}']);
  for(const text of ['Hier: {"ideas":[]}','{"ideas":[]','{"ideas":[]} trailing',''])expect(()=>ideaReplies(text)).toThrow();
  const s=await snapshot();s.contexts.push(structuredClone(s.contexts[0]!));
  expect(importIdeas(s,'{"ideas":["Isoliert"]}',graph()).status).toBe('partial');
  const imported=importIdeas(s,'{"ideas":["Isoliert"]}\n{"ideas":["Isoliert","Neu"]}',graph());
  expect(imported.status).toBe('complete');expect(imported.suggestions.map(s=>s.target)).toEqual(['Isoliert.md','Neu.md']);
 });
 it('blocks malformed or automatic field assignments without writing anything',async()=>{
  const f=await writerFixture();
  for(const raw of ['{"Überbau":["Isoliert"]}','{"ideas":["Isoliert"],"field":"Überbau"}','{"ideas":["Isoliert","Isoliert"]}']){
   const analysis=importIdeas(await snapshot(),raw,f.snapshot);expect(analysis.status).toBe('partial');expect(analysis.errors.length).toBeGreaterThan(0);
   f.review.set(analysis);await expect(f.writer.applyIdea('missing','Überbau')).rejects.toThrow();
  }
  expect(f.stats().writes).toBe(0);
 });
 it('supports manual assignment, archived review decisions and undo through the existing writer',async()=>{
  const f=await writerFixture(),a=importIdeas(await snapshot(),'{"ideas":["Isoliert","Neu"]}',f.snapshot);f.review.set(a);
  const first=f.review.analysis!.suggestions[0]!,second=f.review.analysis!.suggestions[1]!;
  f.review.decide(second.id,'rejected',f.snapshot,content,f.profile);
  const entry=await f.writer.applyIdea(first.id,'Überbau'),saved=f.review.snapshot()!;
  expect(f.files.get('Quelle.md')).toContain('[[Isoliert]]');expect(f.stats().writes).toBe(1);
  f.review.set(await result());f.review.restore(JSON.parse(JSON.stringify(saved)) as typeof saved);
  expect(f.review.analysis!.suggestions[0]!.status).toBe('rejected');
  await f.writer.undoIdea(entry.id);
  expect(f.files.get('Quelle.md')).not.toContain('[[Isoliert]]');expect(f.review.analysis!.suggestions.find(s=>s.id===first.id)).toMatchObject({field:'',property:'',status:'pending'});
 });
 it('sends only the selected source text but keeps the original frontmatter scope and source hash',async()=>{
  const settings=defaults(),prepared=prepareAssignments('Quelle.md',content,graph(),profile(),settings,{...options,sourceText:'Nur diese Auswahl.',instruction:'Suche Gegenpositionen.'});
  const payload=JSON.stringify(prepared.contexts[0]!.messages);
  expect(payload).toContain('Nur diese Auswahl.');expect(payload).not.toContain('Photosynthese ist ein Prozess');expect(payload).toContain('Suche Gegenpositionen.');
  expect(prepared.contexts[0]!.fields).toEqual(['Überbau']);
 });
});

describe('free questions and common job history',()=>{
 it('prepares an ordinary prompt without touching note, graph, model or profile setup',async()=>{
  const c={activePath:'',wikipedia:{lookup:vi.fn()},webSearch:{lookup:vi.fn()}};
  const request=await prepareAsk(c as unknown as EmergenceController,{text:'Erkläre Emergenz.',context:'prompt',runOnly:false},new AbortController().signal);
  expect(request.messages[1]!.content).toBe('Erkläre Emergenz.');expect(c.wikipedia.lookup).not.toHaveBeenCalled();expect(c.webSearch.lookup).not.toHaveBeenCalled();
  await expect(prepareAsk(c as unknown as EmergenceController,{text:' ',context:'prompt',runOnly:false},new AbortController().signal)).rejects.toThrow();
 });
 it('ignores legacy research flags on free prompts without any lookup',async()=>{
  const c={activePath:'',wikipedia:{lookup:vi.fn(async()=>({status:'ready',query:'test',sources:[]}))},webSearch:{lookup:vi.fn(async()=>({status:'ready',query:'test',sources:[{id:'W1',title:'Quelle',snippet:'Beleg',url:'https://example.org'}]}))}};
  const request=await prepareAsk(c as unknown as EmergenceController,{text:'Frage',context:'prompt',runOnly:false,wikipedia:true,webSearch:true,webTerm:'Suchbegriff'},new AbortController().signal);
  expect(c.webSearch.lookup).not.toHaveBeenCalled();expect(c.wikipedia.lookup).not.toHaveBeenCalled();expect(request.messages).toHaveLength(2);expect(request.wikipedia).toBeUndefined();expect(request.webSearch).toBeUndefined();
 });
 it('keeps idea review and undo state through history persistence and interrupts a local job after restart',async()=>{
  const runs=new ShortcutRuns(undefined,async()=>{},()=>{}),run=await runs.begin({id:'local',name:'Lokal',label:''},'Quelle.md');
  const review=new ReviewManager();review.set(await result());
  run.agency={task:'ideas',executor:'local',prompt:'Auftrag',context:'note',runOnly:false,review:review.snapshot()};await runs.running(run);
  const restored=new ShortcutRuns(runs.snapshot(),async()=>{},()=>{});expect(restored.items[0]!.status).toBe('error');
  expect(restored.items[0]!.agency?.review).toEqual(review.snapshot());
  expect(await runs.receive({id:run.id,token:run.token,event:'success',result:'Fake local callback'})).toBe(false);
 });
});
