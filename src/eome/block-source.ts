import {mermaidBlocks} from '../mermaid/blocks';
import {fingerprint} from '../companion/model';

export const workshopLanguage=/^(?:emergence-argument|argument-workshop-eome)$/iu;
export const workshopBlocks=(text:string)=>mermaidBlocks(text,workshopLanguage);
export const blockKey=(text:string)=>fingerprint(text.replace(/\r\n/gu,'\n').trim());
export const inlineSource=(text:string)=>!text.trim()||/^(?:---[ \t]*(?:\r?\n|$)|-\s)/u.test(text.trimStart());
const header='---\neome-outline-format: 2\n---\n';
export const blockDocument=(body:string)=>(body.startsWith('---\n')?'':header)+body+'\n';
export function blockBody(document:string,original:string):string {
 // Preserve a user-supplied header and any non-default workshop settings.
 return !original.startsWith('---\n')&&document.startsWith(header)?document.slice(header.length):document;
}
