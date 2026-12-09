import {FileSystemAdapter,Platform,type App} from 'obsidian';
import {assert} from '../util';
import {t} from '../i18n';
import {CodexRpc,object} from './rpc';
import type {CodexSettings} from './model';

export const codexAvailable=():boolean=>!!Platform?.isDesktopApp;
/** Local stdio only. Node modules are loaded after the desktop guard. No shell is used. */
export async function connectCodex(app:App,settings:CodexSettings,signal:AbortSignal){
 if(!Platform.isDesktop)throw new Error(t('codex.desktopOnly'));
 assert(codexAvailable()&&app.vault.adapter instanceof FileSystemAdapter,t('codex.desktopOnly'));
 assert(!signal.aborted,t('labels.request_cancelled'));
 // eslint-disable-next-line @typescript-eslint/no-require-imports, no-undef -- Desktop-only optional transport.
 const {spawn}=require('child_process') as typeof import('child_process');
 const relative=app.vault.configDir+'/plugins/emergence/.codex-agency',work=app.vault.adapter.getBasePath()+'/'+relative;
 if(!await app.vault.adapter.exists(relative))await app.vault.adapter.mkdir(relative);
 const args=['app-server','--listen','stdio://','-c','model_provider="openai"','-c','forced_login_method="chatgpt"','-c','analytics.enabled=false','-c','web_search="disabled"','-c','project_doc_max_bytes=0'];
 for(const feature of ['shell_tool','unified_exec','apps','plugins','hooks','memories','multi_agent','multi_agent_v2','computer_use','browser_use','in_app_browser','goals'])args.push('--disable',feature);
 args.push('--enable','image_generation','--enable','code_mode_host');
 const child=spawn(settings.executable.trim()||'codex',args,{cwd:work,stdio:['pipe','pipe','pipe'],shell:false,windowsHide:true});
 const rpc=new CodexRpc(line=>{child.stdin.write(line);});
 let stopped=false;const close=()=>{if(stopped)return;stopped=true;signal.removeEventListener('abort',cancel);rpc.close();child.stdin.end();child.kill();};
 const cancel=()=>close();signal.addEventListener('abort',cancel,{once:true});
 child.stdout.setEncoding('utf8');child.stdout.on('data',(chunk:string)=>rpc.receive(chunk));
 // Drain stderr, but do not save diagnostics containing account identifiers or request data.
 child.stderr.on('data',()=>{});
 child.stdin.on('error',error=>rpc.close(new Error(t('codex.launchError',{message:error.message}))));
 child.on('error',error=>rpc.close(new Error(t('codex.launchError',{message:error.message}))));
 child.on('exit',()=>rpc.close());
 try{
  await rpc.request('initialize',{clientInfo:{name:'emergence',title:'Emergence Agency',version:'0.0.12'},capabilities:{experimentalApi:true}});
  rpc.notify('initialized');
  const account=await rpc.request('account/read',{refreshToken:false});
  assert(object(account.account).type==='chatgpt',t('codex.loginRequired'));
  const readImage=async(path:string):Promise<string>=>{
   // eslint-disable-next-line @typescript-eslint/no-require-imports, no-undef -- Desktop guard above; read only images within this connector's scratch directory.
   const fs=require('fs/promises') as typeof import('fs/promises');
   const [root,target]=await Promise.all([fs.realpath(work),fs.realpath(path)]);
   assert(target.startsWith(root+'/')||target.startsWith(root+'\\'),t('codex.imageUnavailable'));
   const stat=await fs.stat(target);assert(stat.isFile()&&stat.size<=5_000_000,t('shortcuts.invalidImage'));
   return (await fs.readFile(target)).toString('base64');
  };
  return {rpc,work,close,readImage};
 }catch(error){close();throw error;}
}
