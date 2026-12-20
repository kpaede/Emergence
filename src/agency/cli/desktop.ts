import {FileSystemAdapter,Platform,type App} from 'obsidian';
import {assert} from '../../util';
import {t} from '../../i18n';
import {validSessionId,type SessionTurn} from '../session';
import {checkProgram} from './program';
import {providers,type CliSettings,type CliId} from './model';

const policy='[[rule]]\ntoolName = "*"\ndecision = "deny"\npriority = 999\n';
const deny=['read_file','write_file','read_url','execute_url','command','unsandboxed','mcp'].map(tool=>tool+'(*)');
export function cliArguments(id:CliId,model:string,session?:SessionTurn){
 const args=id==='antigravity-cli'
  ? ['--input-format','stream-json','--output-format','stream-json','--disable-slash-commands','--sandbox','--settings',JSON.stringify({permissions:{deny}})]
  : id==='gemini-cli'
  ? ['--admin-policy','./deny-tools.toml','--extensions','none','--allowed-mcp-server-names','emergence-no-servers','--output-format','json']
  : ['-p','--tools','','--strict-mcp-config','--no-session-persistence','--safe-mode','--output-format','json'];
 if(session)assert(id==='gemini-cli'&&Number.isSafeInteger(session.step)&&session.step>0&&
  (session.step===1?session.sessionId===undefined:validSessionId(session.sessionId)),t('agency.sessionInterrupted'));
 if(session?.sessionId){
  args.push('--resume',session.sessionId);
 }
 return [...args,...(model?['--model',model]:[])];
}
export function cliAnswer(id:CliId,raw:string,session?:SessionTurn){
 const failure=t('agency.cliError',{name:providers[id].name});
 try{
  if(id==='antigravity-cli'){
   for(const line of raw.trim().split('\n').reverse()){
    const item=JSON.parse(line) as {event?:string;result?:{status?:string;response?:unknown}};
    if(item.event!=='result')continue;
    const result=item.result;
    if(result?.status==='SUCCESS'&&typeof result.response==='string'&&result.response.trim())return result.response;
    break;
   }
  }else{
   const data=JSON.parse(raw) as {session_id?:unknown;result?:unknown;response?:unknown;is_error?:boolean;error?:unknown};
   const text=id==='gemini-cli'?data.response:data.result;
   if(!data.error&&!data.is_error&&typeof text==='string'&&text.trim()){
    if(session&&id==='gemini-cli')session.sessionId=validSessionId(data.session_id)?data.session_id:undefined;
    return text;
   }
  }
 }catch{/* Never echo provider diagnostics. */}
 throw Error(failure);
}
/** Start only on user action. No shell, prompt in argv, terminal or raw diagnostics. */
export async function runCli(app:App,id:CliId,config:CliSettings,signal:AbortSignal,timeout:number,prompt:string,session?:SessionTurn):Promise<string>{
 if(!Platform.isDesktop)throw Error(t('agency.cliDesktop'));
 const {adapter,configDir}=app.vault;
 assert(Platform.isDesktopApp&&adapter instanceof FileSystemAdapter,t('agency.cliDesktop'));
 assert(config.enabled&&prompt.trim(),t('agency.chooseExecutor'));
 const command=await checkProgram(id,config,signal);
 const provider=providers[id],failure=t('agency.cliError',{name:provider.name});
 const dir=configDir+'/plugins/emergence/.agency-cli';
 if(!await adapter.exists(dir))await adapter.mkdir(dir);
 if(id==='gemini-cli'){
  const file=dir+'/deny-tools.toml';
  if(!await adapter.exists(file))await adapter.write(file,policy);
  assert(await adapter.read(file)===policy,failure);
 }
 assert(!signal.aborted,t('labels.request_cancelled'));
 // eslint-disable-next-line @typescript-eslint/no-require-imports, no-undef -- Only reached in the desktop app.
 const {spawn}=require('child_process') as typeof import('child_process');
 // npm shims use /usr/bin/env node. Include the chosen binary's directory even in a GUI launch.
 // eslint-disable-next-line no-undef -- Desktop-only child environment.
 const env={...process.env};
 if(command.startsWith('/'))env.PATH=command.slice(0,command.lastIndexOf('/'))+':'+(env.PATH??'/usr/bin:/bin');
 if(id!=='gemini-cli'){delete env.GEMINI_API_KEY;delete env.GOOGLE_API_KEY;}
 else if(config.secretId){
  const key=app.secretStorage.getSecret(config.secretId)?.trim();
  assert(key&&!/[\r\n\0]/u.test(key),t('agency.apiInvalid'));
  delete env.GOOGLE_API_KEY;
  env.GEMINI_API_KEY=key;
 }
 const args=cliArguments(id,config.model.trim(),session);
 return new Promise<string>((resolve,reject)=>{
  const child=spawn(command,args,{env,cwd:adapter.getBasePath()+'/'+dir,shell:false,windowsHide:true,stdio:'pipe'});
  let output='',done=false;
  const abort=()=>finish(t('labels.request_cancelled'));
  const timer=window.setTimeout(()=>finish(t('agency.cliTimeout')),timeout);
  const finish=(error?:string)=>{
   if(done)return;
   done=true;window.clearTimeout(timer);signal.removeEventListener('abort',abort);
   if(error){child.kill();reject(Error(error));return;}
   try{resolve(cliAnswer(id,output,session));}catch{reject(Error(failure));}
  };
  signal.addEventListener('abort',abort,{once:true});
  child.on('error',(e:Error&{code?:string})=>finish(e.code==='ENOENT'?t('agency.cliRuntime',{name:provider.name}):failure));
  child.stdin.on('error',()=>finish(failure));
  child.stdout.setEncoding('utf8');
  child.stdout.on('data',(text:string)=>{
   if(done)return;
   output+=text;if(output.length>8_000_000)finish(t('shortcuts.resultTooLarge'));
  });
  child.stderr.resume();
  child.on('close',code=>finish(code===0?undefined:failure));
  child.stdin.end(id==='antigravity-cli'?JSON.stringify({event:'user',message:{content:prompt}})+'\n':prompt);
 });
}
