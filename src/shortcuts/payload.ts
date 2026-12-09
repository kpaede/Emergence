import type {ShortcutPrompt} from './model';
import type {ShortcutCallbacks} from './runs';

/** One receiving shortcut can handle every input choice through requests[].prompt. */
export function shortcutPayload(composition:ShortcutPrompt,text:string,callbacks?:ShortcutCallbacks):string{
 const request=composition.input==='fieldIdeas'?JSON.parse(text) as Record<string,unknown>:{
  schema:'emergence.agency-request.v1',
  requests:[{prompt:text,messages:[{role:'user',content:text}]}],
 };
 request.input=composition.input;
 if(callbacks)request.callbacks=callbacks;
 return JSON.stringify(request);
}

/** The native Apple action consumes prompt only. Do not duplicate long inputs in messages. */
export function compactShortcutPayload(text:string):string {
 const payload=JSON.parse(text) as {requests:Record<string,unknown>[]};
 for(const request of payload.requests)if(typeof request.prompt==='string')delete request.messages;
 return JSON.stringify(payload);
}
