// @vitest-environment jsdom
import {describe,expect,it,vi} from 'vitest';
import {CodexRpc,object,type WireObject} from '../src/codex/rpc';
import {codexTurn,codexModels,type CodexUpdate} from '../src/codex/session';
import {validateCodex} from '../src/codex/model';
import {t} from '../src/i18n';
import {codexIdeaSchema} from '../src/codex/schema';
import {associativeIdeasSchema,parseAssociativeIdeas} from '../src/llm/assignment-schema';
const png='iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Wl6FqQAAAAASUVORK5CYII=';
function client(){
 const rpc={event:(_method:string,_params:WireObject)=>{},disconnected:(_error:Error)=>{},request:vi.fn(async(method:string,_params:WireObject):Promise<WireObject>=>{
  if(method==='config/read')return {config:{mcp_servers:{privateService:{command:'do-not-run'}}}};
  if(method==='thread/start'||method==='thread/fork')return {thread:{id:'thread-new'}};
  if(method==='turn/start')return {turn:{id:'turn-new'}};
  return {};
 })};
 const event=(method:string,params:WireObject={})=>rpc.event(method,{threadId:'thread-new',turnId:'turn-new',...params});
 return {rpc,event};
}
const started=async()=>{await new Promise(resolve=>window.setTimeout(resolve,0));};
describe('Codex stdio transport',()=>{
 it('correlates interleaved responses and buffers split JSON lines',async()=>{
  const lines:string[]=[],rpc=new CodexRpc(line=>lines.push(line));const first=rpc.request('one'),second=rpc.request('two');
  rpc.receive('{"id":2,"result":{"value":2}}\n{"id":1,"res');rpc.receive('ult":{"value":1}}\n');
  await expect(first).resolves.toEqual({value:1});await expect(second).resolves.toEqual({value:2});expect(lines.map(line=>object(JSON.parse(line)).method)).toEqual(['one','two']);rpc.close();
 });
 it('never approves server-initiated tools and rejects pending calls on disconnect',async()=>{
  const lines:string[]=[],rpc=new CodexRpc(line=>lines.push(line));const pending=rpc.request('slow');
  rpc.receive('{"id":"approval","method":"item/commandExecution/requestApproval","params":{}}\n');
  expect(object(object(JSON.parse(lines[1]!)).error).code).toBe(-32601);rpc.close(new Error('exited'));await expect(pending).rejects.toThrow('exited');await expect(rpc.request('later')).rejects.toThrow('exited');
 });
 it('times out a missing response without leaking a pending request',async()=>{
  vi.useFakeTimers();const rpc=new CodexRpc(()=>{}),pending=rpc.request('missing',{},10);const rejected=expect(pending).rejects.toThrow('timed out');await vi.advanceTimersByTimeAsync(11);await rejected;rpc.close();vi.useRealTimers();
 });
 it('rejects invalid protocol and invalid configuration',async()=>{
  const rpc=new CodexRpc(()=>{}),pending=rpc.request('one');rpc.receive('not-json\n');await expect(pending).rejects.toThrow('Invalid');
  expect(()=>validateCodex({enabled:true,executable:'codex\nmalicious',model:''})).toThrow();expect(()=>validateCodex({enabled:true,executable:'/path with spaces/codex',model:''})).not.toThrow();
 });
});
describe('Codex Agency turns',()=>{
 it('adapts strict provider output without weakening local idea validation',()=>{
  const original=associativeIdeasSchema(4),compatible=codexIdeaSchema(original);
  expect(object(object(compatible.properties).ideas).uniqueItems).toBeUndefined();expect(object(object(compatible.properties).ideas).maxItems).toBe(4);expect(original.properties.ideas.uniqueItems).toBe(true);
  expect(()=>parseAssociativeIdeas('{"ideas":["Same","Same"]}',original)).toThrow();
 });
 it('streams text, ignores unrelated threads and returns exact conversation identifiers',async()=>{
  const {rpc,event}=client(),updates:CodexUpdate[]=[];
  const result=codexTurn(rpc,'/vault/scratch',{prompt:'A question',model:'chosen',ideas:false},new AbortController().signal,value=>updates.push(value));await started();
  event('item/agentMessage/delta',{threadId:'unrelated',itemId:'a',delta:'Wrong'});
  event('item/started',{item:{type:'agentMessage',id:'a',phase:'final_answer'}});event('item/agentMessage/delta',{itemId:'a',delta:'**Hello**'});
  expect(updates.at(-1)?.outputs).toEqual([{kind:'text',text:'**Hello**'}]);
  event('turn/completed',{turn:{id:'turn-new',status:'completed',items:[{type:'agentMessage',id:'a',text:'**Hello**',phase:'final_answer'}]}});
  expect(await result).toEqual({outputs:[{kind:'text',text:'**Hello**'}],conversation:{threadId:'thread-new',turnId:'turn-new'}});
  const params=rpc.request.mock.calls.find(([method])=>method==='thread/start')![1];expect(params.sandbox).toBe('read-only');expect(params.approvalPolicy).toBe('never');expect(params.config).toMatchObject({mcp_servers:{privateService:{enabled:false}}});
 });
 it('branches through the displayed turn instead of reusing later history',async()=>{
  const {rpc,event}=client();const result=codexTurn(rpc,'/scratch',{prompt:'Follow-up',model:'',ideas:false,conversation:{threadId:'old-thread',turnId:'displayed-turn'}},new AbortController().signal,()=>{});await started();
  expect(rpc.request.mock.calls.find(([method])=>method==='thread/fork')![1]).toMatchObject({threadId:'old-thread',lastTurnId:'displayed-turn'});
  event('turn/completed',{turn:{id:'turn-new',status:'completed',items:[]}});await result;
 });
 it('passes idea schemas into a fresh ephemeral thread',async()=>{
  const {rpc,event}=client(),schema={type:'object',properties:{ideas:{type:'array'}}};const result=codexTurn(rpc,'/scratch',{prompt:'Ideas',model:'',ideas:true,schema},new AbortController().signal,()=>{});await started();
  expect(rpc.request.mock.calls.find(([method])=>method==='thread/start')![1].ephemeral).toBe(true);expect(rpc.request.mock.calls.find(([method])=>method==='turn/start')![1].outputSchema).toEqual(schema);
  event('turn/completed',{turn:{id:'turn-new',status:'completed',items:[]}});await result;
 });
 it('shows image progress and retains a validated image only once',async()=>{
  const {rpc,event}=client(),updates:CodexUpdate[]=[];const result=codexTurn(rpc,'/scratch',{prompt:'Image',model:'',ideas:false},new AbortController().signal,value=>updates.push(value));await started();
  const image={type:'imageGeneration',id:'image-1',status:'completed',result:png};event('item/started',{item:{...image,status:'inProgress'}});event('item/completed',{item:image});
  event('turn/completed',{turn:{id:'turn-new',status:'completed',items:[image]}});const value=await result;
  expect(value.outputs).toHaveLength(1);expect(value.outputs[0]).toMatchObject({kind:'image',dataUrl:'data:image/png;base64,'+png});expect(updates.some(update=>update.progress)).toBe(true);
 });
 it('reports a missing image body instead of inventing an image',async()=>{
  const {rpc,event}=client();const result=codexTurn(rpc,'/scratch',{prompt:'Image',model:'',ideas:false},new AbortController().signal,()=>{});await started();
  event('turn/completed',{turn:{id:'turn-new',status:'completed',items:[{type:'imageGeneration',id:'i',status:'completed',fileId:'not-inline'}]}});await expect(result).rejects.toThrow(t('codex.imageUnavailable'));
 });
 it('cancels the turn and reports process failure rather than waiting forever',async()=>{
  const {rpc}=client(),abort=new AbortController();const result=codexTurn(rpc,'/scratch',{prompt:'A',model:'',ideas:false},abort.signal,()=>{});await started();abort.abort();await expect(result).rejects.toThrow();expect(rpc.request.mock.calls.some(([method])=>method==='turn/interrupt')).toBe(true);
  const other=client();const failed=codexTurn(other.rpc,'/scratch',{prompt:'B',model:'',ideas:false},new AbortController().signal,()=>{});await started();other.rpc.disconnected(new Error('process died'));await expect(failed).rejects.toThrow('process died');
 });
 it('paginates available models without hardcoded model names',async()=>{
  const {rpc}=client();rpc.request.mockImplementation(async(_method,params)=>params.cursor?{data:[{model:'two',displayName:'Two'}],nextCursor:null}:{data:[{model:'one',displayName:'One',isDefault:true}],nextCursor:'page2'});
  expect(await codexModels(rpc)).toEqual([{model:'one',name:'One',isDefault:true},{model:'two',name:'Two',isDefault:false}]);
 });
});
