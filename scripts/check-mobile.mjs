import {build} from 'esbuild';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {webcrypto} from 'node:crypto';
import vm from 'node:vm';

const nativeRequire=createRequire(import.meta.url),hostModules=['obsidian','@codemirror/commands','@codemirror/language','@codemirror/state','@codemirror/view','@lezer/common','@lezer/highlight','@lezer/lr'];
const result=await build({entryPoints:['src/main.ts'],define:{EOME_HOST_PREFIX:JSON.stringify('emergence-')},loader:{'.md':'text'},bundle:true,platform:'browser',format:'cjs',target:['es2021','safari16.4'],write:false,external:[...hostModules,'fs/promises','child_process'],logLevel:'silent'});
function checkEntry(code,label){
 const nodeAttempts=[];class HostComponent {}
 const platform={isDesktop:false,isDesktopApp:false,isMobile:true,isMobileApp:true,isIosApp:true,isAndroidApp:false,isMacOS:false,isWin:false};
 const obsidian=new Proxy({Platform:platform},{get(target,key){return key in target?target[key]:HostComponent;}});
 const exports={},sandbox={exports,module:{exports},console,crypto:webcrypto,TextEncoder,TextDecoder,URL,URLSearchParams,AbortController,setTimeout,clearTimeout,setInterval,clearInterval,
  navigator:{userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15',language:'en'},document:{},
  require(id){if(id==='obsidian')return obsidian;if(hostModules.includes(id))return nativeRequire(id);nodeAttempts.push(id);throw Error('Unavailable on mobile: '+id);},
 };
 sandbox.window=sandbox;sandbox.self=sandbox;
 vm.runInNewContext(code,sandbox,{filename:label,timeout:15000});
 if(typeof sandbox.module.exports.default!=='function')throw Error('Plugin entry did not load: '+label);
 if(nodeAttempts.some(id=>['fs/promises','child_process'].includes(id)))throw Error('Desktop file preparation or CLI transport ran on mobile.');
 return {bundle:label,mobileEntryLoaded:true,nodeGlobalsAvailable:false,desktopFilesystemLoaded:false,guardedOptionalNodeProbes:[...new Set(nodeAttempts)]};
}
const checks=[checkEntry(result.outputFiles[0].text,'browser-check'),checkEntry(readFileSync('main.js','utf8'),'production-main.js')];
console.log(JSON.stringify({browserBundle:true,target:'Safari 16.4+',checks,limitation:'Build and entry loading only; physical iPhone/iPad interaction tests are still required.'},null,2));
