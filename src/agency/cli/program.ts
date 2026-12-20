import {Platform} from 'obsidian';
import {t} from '../../i18n';
import {assert} from '../../util';
import {providers,validateCli,type CliSettings,type CliId} from './model';

/** Check executable metadata only. Never invoke a shell, CLI, login or vault adapter here. */
export async function resolveProgram(id:CliId,config:CliSettings,signal:AbortSignal):Promise<string>{
 if(!Platform.isDesktop)throw Error(t('agency.cliDesktop'));
 assert(Platform.isDesktopApp,t('agency.cliDesktop'));
 validateCli(id,config);
 const {name,command}=providers[id];
 const program=config.executable.trim()||command;
 // eslint-disable-next-line @typescript-eslint/no-require-imports, no-undef -- Desktop only, no executable contents are read.
 const fs=require('fs/promises') as typeof import('fs/promises');
 // eslint-disable-next-line no-undef -- Desktop only.
 const env=process.env;
 const absolute=(s:string)=>/^(?:\/|[a-z]:[\\/])/iu.test(s);
 const directories=(env.PATH??'').split(Platform.isWin?';':':');
 if(Platform.isMacOS)directories.push(env.NVM_BIN??'','/opt/homebrew/bin','/usr/local/bin');
 const candidates=absolute(program)?[program]:[...new Set(directories.filter(absolute))].map(dir=>dir+'/'+program+(Platform.isWin&&!program.endsWith('.exe')?'.exe':''));
 let denied=false;
 for(const path of candidates){
  assert(!signal.aborted,t('labels.request_cancelled'));
  try{
   if(!(await fs.stat(path)).isFile())continue;
   await fs.access(path,fs.constants.X_OK);
   return path;
  }catch(error){
   if((error as {code?:string}).code==='EACCES')denied=true;
  }
 }
 throw Error(t(denied?'agency.cliDenied':'agency.cliMissing',{name,command}));
}

export async function checkProgram(id:CliId,config:CliSettings,signal:AbortSignal){
 const abort=new AbortController();
 let timer:number|undefined;
 const cancel=()=>abort.abort();
 signal.addEventListener('abort',cancel,{once:true});
 try{
  assert(!signal.aborted,t('labels.request_cancelled'));
  return await Promise.race([resolveProgram(id,config,abort.signal),new Promise<never>((_,reject)=>{
   timer=window.setTimeout(cancel,3500);
   abort.signal.addEventListener('abort',()=>reject(Error(t(signal.aborted?'labels.request_cancelled':'agency.checkTimeout'))),{once:true});
  })]);
 }finally{
  window.clearTimeout(timer);signal.removeEventListener('abort',cancel);
 }
}
