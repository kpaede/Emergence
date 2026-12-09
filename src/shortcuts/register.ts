import {Notice,type Plugin} from 'obsidian';
import {shortcutOutputs} from './outputs';
import type {ShortcutRuns} from './runs';
import {errorMessage} from '../util';

export function registerShortcutCallbacks(plugin:Plugin,runs:ShortcutRuns,show:()=>Promise<void>):void{
 plugin.registerObsidianProtocolHandler('emergence-shortcut-result',params=>{
  void runs.receive(params,raw=>shortcutOutputs(raw,plugin.app)).then(async accepted=>{if(accepted)await show();}).catch(error=>new Notice(errorMessage(error)));
 });
}
