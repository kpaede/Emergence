import {afterEach,beforeEach,describe,expect,it,vi} from 'vitest';
import {mkdtemp,writeFile,mkdir,readFile,rm,access} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {execPath} from 'node:process';
import {FileSystemAdapter,type App,type RequestUrlResponse} from 'obsidian';
import {checkProgram} from '../src/agency/cli/program';
import {runCli,cliAnswer} from '../src/agency/cli/desktop';
import {geminiDefaults,geminiBody} from '../src/agency/cli/gemini-model';
import {runGemini} from '../src/agency/cli/gemini';
import {validateCli} from '../src/agency/cli/model';
import type {UrlTransport} from '../src/llm/request';
vi.mock('obsidian',async original=>({...await original<Record<string,unknown>>(),Platform:{isDesktopApp:true,isDesktop:true},FileSystemAdapter:class{}}));

let dir:string,app:App;
const api={...geminiDefaults(),enabled:true,secretId:'test-secret'};
const body=geminiBody([{role:'user',content:'hello'}],'none');
const secret=vi.fn(()=>'test-key');
beforeEach(async()=>{
 vi.stubGlobal('window',{setTimeout,clearTimeout});secret.mockClear();
 dir=await mkdtemp(join(tmpdir(),'emergence-test-'));
 const adapter=Object.assign(Object.create(FileSystemAdapter.prototype) as object,{
  getBasePath:()=>dir,
  exists:async(path:string)=>access(join(dir,path)).then(()=>true,()=>false),
  mkdir:async(path:string)=>mkdir(join(dir,path),{recursive:true}),
  read:async(path:string)=>readFile(join(dir,path),'utf8'),
  write:async(path:string,text:string)=>writeFile(join(dir,path),text)
 });
 app={vault:{adapter,configDir:'.test-config'},secretStorage:{getSecret:secret}} as unknown as App;
});
afterEach(async()=>{vi.unstubAllGlobals();await rm(dir,{recursive:true,force:true});});
describe('desktop CLI adapters',()=>{
 it.each(['antigravity-cli','gemini-cli','claude-cli'] as const)('uses stdin, checks the installation and extracts only the final answer for %s',async id=>{
  const executable=join(dir,'local cli');
  const script=`#!${execPath}
const args=process.argv.slice(2);
if(args[0]==='--version')process.exit(12);
const input=require('fs').readFileSync(0,'utf8');
if(args.join(' ').includes('private')||!args.includes('my-model'))process.exit(2);
if(args.includes('--input-format')){
 if(JSON.parse(input).message.content!=='private'||!args.includes('--settings')||process.env.GEMINI_API_KEY)process.exit(3);
 console.log('{"event":"start"}');
 console.log('{"event":"result","result":{"status":"SUCCESS","response":"ok"}}');
}else if(args.includes('--admin-policy')){
 if(input!=='private'||process.env.GEMINI_API_KEY!=='test-key'||!require('fs').readFileSync('deny-tools.toml','utf8').includes('deny'))process.exit(4);
 console.log('{"response":"ok"}');
}else{
 if(input!=='private'||!args.includes('--tools')||process.env.GEMINI_API_KEY)process.exit(5);
 console.log('{"result":"ok","is_error":false}');
}`;
  await writeFile(executable,script,{mode:0o755});
  const config={enabled:true,executable,model:'my-model',secretId:id==='gemini-cli'?'test-secret':undefined};
  const signal=new AbortController().signal;
  await expect(checkProgram(id,config,signal)).resolves.toBe(executable);
  expect(secret).not.toHaveBeenCalled();
  await expect(runCli(app,id,config,signal,5000,'private')).resolves.toBe('ok');
  expect(secret).toHaveBeenCalledTimes(id==='gemini-cli'?1:0);
 });
 it('rejects invalid configuration, malformed results, provider errors and aborted requests',async()=>{
  const config={enabled:true,executable:'gemini',model:''};
  expect(()=>validateCli('gemini-cli',{...config,executable:'gemini; echo'})).toThrow();
  expect(()=>cliAnswer('antigravity-cli','{"event":"result","result":{"status":"ERROR","response":"private"}}')).toThrow();
  expect(()=>cliAnswer('claude-cli','{"is_error":true,"result":"private"}')).toThrow();
  expect(()=>cliAnswer('gemini-cli','private')).toThrow();
  const stop=new AbortController();stop.abort();
  await expect(runCli(app,'gemini-cli',config,stop.signal,100,'test')).rejects.toThrow();
 });
});
describe('Gemini API',()=>{
 it('selects one prompt, the latest exchange or the whole conversation with native roles',()=>{
  expect(geminiDefaults()).toMatchObject({tier:'free',model:'gemini-3.5-flash-lite',context:'last',enabled:false});
  const messages=[{role:'system',content:'Rule'},...['a','b'].flatMap(content=>[{role:'user',content},{role:'assistant',content:'**'+content+'**'}]),{role:'user',content:'c'}] as import('../src/llm/provider').Message[];
  expect(geminiBody(messages,'none').contents).toEqual([{role:'user',parts:[{text:'c'}]}]);
  expect(geminiBody(messages,'last').contents.map(c=>c.parts[0]?.text)).toEqual(['b','**b**','c']);
  expect(geminiBody(messages,'full').contents.map(c=>c.role)).toEqual(['user','model','user','model','user']);
  expect(body.systemInstruction.parts[0]?.text).toContain('Markdown');
  expect(geminiBody(messages,'none',true).generationConfig?.responseMimeType).toBe('application/json');
 });
 it('uses the Obsidian secret only in the header, keeps Markdown and skips thoughts',async()=>{
  const transport:UrlTransport=async request=>{
   expect(request.headers?.['x-goog-api-key']).toBe('test-key');
   expect(request.url).toBe('https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent');
   expect(JSON.parse(typeof request.body==='string'?request.body:'')).toEqual(body);
   return {status:200,json:{candidates:[{finishReason:'STOP',content:{parts:[{thought:true,text:'private'},{text:'**ok**'},{text:'!'}]}}]}} as RequestUrlResponse;
  };
  await expect(runGemini(app,api,new AbortController().signal,2000,body,transport)).resolves.toBe('**ok**!');
  expect(secret).toHaveBeenCalledWith('test-secret');
 });
 it('blocks disabled access, hides sensitive failures and stops waiting on abort',async()=>{
  const transport=vi.fn(async()=>{throw Error('test-key');}),stop=new AbortController();
  await expect(runGemini(app,{...api,enabled:false},stop.signal,2000,body,transport)).rejects.toThrow();
  expect(transport).not.toHaveBeenCalled();
  await expect(runGemini(app,api,stop.signal,2000,body,transport)).rejects.not.toThrow(/test-key/u);
  const pending=runGemini(app,api,stop.signal,2000,body,()=>new Promise(()=>{}));stop.abort();
  await expect(pending).rejects.toThrow();
 });
});

it('checks executable metadata without ever launching the configured program',async()=>{
 const executable=join(dir,'gemini'),marker=join(dir,'executed');
 await writeFile(executable,'#!/bin/sh\ntouch "'+marker+'"\n',{mode:0o755});
 const config={enabled:false,executable,model:''},signal=new AbortController().signal;
 await expect(checkProgram('gemini-cli',config,signal)).resolves.toBe(executable);
 await expect(access(marker)).rejects.toThrow();
 await expect(access(join(dir,'.test-config'))).rejects.toThrow();
 await expect(checkProgram('gemini-cli',{...config,executable:executable+'-missing'},signal)).rejects.toThrow(/which gemini/u);
 expect(secret).not.toHaveBeenCalled();
});

it('limits the model picker to text generation models returned by the selected key across pages',async()=>{
 const {listGeminiModels}=await import('../src/agency/cli/catalog');
 const transport:UrlTransport=async options=>{
  expect(options.url).not.toContain('test-key');
  expect(options.headers?.['x-goog-api-key']).toBe('test-key');
  const more=options.url.includes('pageToken=next%2Fpage');
  return {status:200,json:{nextPageToken:more?undefined:'next/page',models:[
   {name:more?'models/gemini-3.8-flash':'models/gemini-new',supportedGenerationMethods:['generateContent']},
   {name:'models/gemini-3.5-flash-lite',supportedGenerationMethods:['embedContent']},
   {name:'models/gemini-image',supportedGenerationMethods:['generateContent']},
   {name:'models/gemini-evil?key=',supportedGenerationMethods:['generateContent']},
  ]}} as RequestUrlResponse;
 };
 const signal=new AbortController().signal;
 await expect(listGeminiModels(app,'test-secret',signal,transport)).resolves.toEqual(['gemini-3.8-flash','gemini-new']);
 await expect(listGeminiModels(app,'test-secret',signal,async()=>{throw Error('test-key');})).rejects.not.toThrow(/test-key/u);
});

it('resumes only a confirmed Gemini session UUID and never the most recent terminal chat',async()=>{
 const {cliArguments}=await import('../src/agency/cli/desktop');
 const id='a1b2c3d4-e5f6-7890-abcd-ef1234567890';
 const executable=join(dir,'fake-gemini');
 await writeFile(executable,`#!${execPath}
const input=require('fs').readFileSync(0,'utf8');
const args=process.argv.slice(2);
const resume=args.indexOf('--resume');
if(input==='two'?(resume<0||args[resume+1]!=='${id}'):resume>=0)process.exit(1);
console.log(JSON.stringify({session_id:'${id}',response:'OK'}));`,{mode:0o755});
 const config={enabled:true,model:'',executable};
 const session:import('../src/agency/session').SessionTurn={step:1};
 const send=(prompt:string,turn?:typeof session)=>runCli(app,'gemini-cli',config,new AbortController().signal,5000,prompt,turn);
 await expect(send('one',session)).resolves.toBe('OK');
 expect(session.sessionId).toBe(id);
 await expect(send('two',{...session,step:2})).resolves.toBe('OK');
 await expect(send('free')).resolves.toBe('OK');
 expect(()=>cliArguments('gemini-cli','',{step:2,sessionId:'latest'})).toThrow();
 expect(()=>cliArguments('claude-cli','',session)).toThrow();
});
