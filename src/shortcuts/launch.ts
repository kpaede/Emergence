import {t} from '../i18n';
import {shortcutHandoff,type ShortcutAction} from './model';
import type {ShortcutCallbacks} from './runs';

/** A button press authorizes the handoff; report failures inline, without a second dialog. */
export async function launchShortcut(action:ShortcutAction,text:string|undefined,signal:AbortSignal,open:(url:string)=>void,callbacks?:ShortcutCallbacks):Promise<boolean>{
 if(signal.aborted)return false;
 const handoff=shortcutHandoff(action,text,callbacks);
 if(handoff.clipboard){
  try{await navigator.clipboard.writeText(handoff.text!);}catch{throw new Error(t('shortcuts.clipboardFailed'));}
 }
 if(signal.aborted)return false;open(handoff.url);return true;
}
