import {execFileSync} from 'node:child_process';
export const cli = process.env.OBSIDIAN_CLI ?? '/Applications/Obsidian.app/Contents/MacOS/Obsidian';
export const command = (name, args = []) => execFileSync(cli, [...(process.env.OBSIDIAN_VAULT ? ['vault=' + process.env.OBSIDIAN_VAULT] : []), name, ...args], {encoding: 'utf8', timeout: 30000}).trim();
export function evaluate(code) {
 command('eval', ['code=window.__emergenceUX=null']);
 let text = command('eval', [`code=window.__emergenceUX=JSON.stringify((()=>{try{return (${code});}catch(e){return {error:String(e)};}})())`]);
 for (let i=0;i<30&&(!text.includes('=> ')||text.endsWith('=> null'));i++) text=command('eval',['code=window.__emergenceUX']);
 if(!text.includes('=> ')) throw new Error('No CLI result: '+code.slice(0,70));
 const value=JSON.parse(text.slice(text.lastIndexOf('=> ')+3)); if(value?.error) throw new Error(value.error); return value;
}
/** Preserve every native view, closed-editor session and unsent prompt across a development reload. */
export async function capturePluginState({preserveSettingsDraft=false}={}) {
 const {captureReloadState}=await import('./native-reload-state.mjs');
 evaluate(`(()=>{window.__emReloadCapture={done:false};(${captureReloadState.toString()})(${preserveSettingsDraft}).then(state=>{window.__emReloadState=state;window.__emReloadCapture={done:true};}).catch(error=>window.__emReloadCapture={done:true,error:String(error)});return true;})()`);
 waitForReloadStep('__emReloadCapture');evaluate('delete window.__emReloadCapture');
}
function waitForReloadStep(key){
 for(let attempt=0;attempt<80;attempt++){const state=evaluate(`window.${key}`);if(state?.done){if(state.error)throw Error(state.error);return;}}
 throw Error('Native state preservation timed out; captured state remains available.');
}
export async function reloadPlugin(options={}) {
 await capturePluginState(options);
 let failure;try{command('plugin:reload',['id=emergence']);}catch(error){if(error.code!=='ETIMEDOUT')throw error;failure=error;}
 let ready=false;for(let attempt=0;attempt<60;attempt++)if(evaluate('!!app.plugins.plugins.emergence?.workspaces')){ready=true;break;}
 if(!ready)throw failure??Error('Emergence did not finish loading. Captured drafts remain available.');
 await restorePluginState();
}
export async function restorePluginState(){
 const {restoreReloadState}=await import('./native-reload-state.mjs');
 evaluate(`(()=>{window.__emReloadRestore={done:false};(${restoreReloadState.toString()})().then(()=>window.__emReloadRestore={done:true}).catch(error=>window.__emReloadRestore={done:true,error:String(error)});return true;})()`);
 waitForReloadStep('__emReloadRestore');evaluate('delete window.__emReloadRestore');
}
