import type {App} from 'obsidian';
import {t} from '../i18n';
import {assert} from '../util';

export type ShortcutOutput=({kind:'text';text:string}|{kind:'image';name:string;dataUrl:string})&{savedPath?:string};
const MAX_IMAGE=5_000_000;
export function imageBytes(dataUrl:string):{bytes:Uint8Array;extension:string}{
 const match=/^data:image\/(png|jpeg|gif|webp);base64,([A-Za-z0-9+/=\r\n]+)$/u.exec(dataUrl);
 assert(match&&match[2]!.length<=MAX_IMAGE*4/3+100,t('shortcuts.invalidImage'));
 let raw:string;try{raw=atob(match[2]!.replace(/[\r\n]/gu,''));}catch{throw new Error(t('shortcuts.invalidImage'));}
 assert(raw.length<=MAX_IMAGE,t('shortcuts.invalidImage'));
 const type=match[1],valid=type==='png'?raw.startsWith('\x89PNG\r\n\x1a\n'):type==='jpeg'?raw.startsWith('\xff\xd8\xff'):type==='gif'?/^GIF8[79]a/u.test(raw):raw.startsWith('RIFF')&&raw.slice(8,12)==='WEBP';
 assert(valid,t('shortcuts.invalidImage'));
 return {bytes:Uint8Array.from(raw,char=>char.charCodeAt(0)),extension:type==='jpeg'?'jpg':type!};
}
function safePath(value:unknown):value is string{return typeof value==='string'&&value.length<=1024&&!value.startsWith('/')&&!value.startsWith('\\')&&!/[\\\0\r\n]/u.test(value)&&value.split('/').every(part=>part&&part!=='.'&&part!=='..'&&!part.startsWith('.'));}
export function safeResultName(value:string):string{return [...value].map(char=>char.charCodeAt(0)<32||'<>:"/\\|?*'.includes(char)?'-':char).join('').replace(/^\.+/u,'').trim().slice(0,100)||'image';}
function dataUrl(bytes:ArrayBuffer,extension:string):string{
 const data=new Uint8Array(bytes),chunks:string[]=[];for(let i=0;i<data.length;i+=8192)chunks.push(String.fromCharCode(...data.subarray(i,i+8192)));
 return `data:image/${extension==='jpg'||extension==='jpeg'?'jpeg':extension};base64,`+btoa(chunks.join(''));
}
/** Return data is local text, inline raster images, or explicitly referenced vault images. */
export async function shortcutOutputs(raw:string,app?:App):Promise<ShortcutOutput[]>{
 assert(raw.length<=8_000_000,t('shortcuts.resultTooLarge'));
 if(!raw)return [];
 if(raw.trim().startsWith('data:image/')){imageBytes(raw.trim());return [{kind:'image',name:'image',dataUrl:raw.trim()}];}
 let parsed:unknown;try{parsed=JSON.parse(raw);}catch{return [{kind:'text',text:raw}];}
 if(!parsed||typeof parsed!=='object'||!('schema'in parsed)||parsed.schema!=='emergence.shortcut-result.v1')return [{kind:'text',text:raw}];
 const value=parsed as {text?:unknown;images?:unknown};assert(value.text===undefined||typeof value.text==='string',t('shortcuts.invalidResult'));
 assert(value.images===undefined||Array.isArray(value.images)&&value.images.length<=8,t('shortcuts.invalidResult'));
 const outputs:ShortcutOutput[]=typeof value.text==='string'&&value.text?[{kind:'text',text:value.text}]:[];
 for(const item of value.images as unknown[]??[]){
  assert(item&&typeof item==='object',t('shortcuts.invalidImage'));const image=item as {name?:unknown;dataUrl?:unknown;path?:unknown};let data=image.dataUrl;
  if(data===undefined&&safePath(image.path)&&app){const file=app.vault.getFileByPath(image.path);assert(file&&/^(?:png|jpe?g|gif|webp)$/iu.test(file.extension)&&file.stat.size<=MAX_IMAGE,t('shortcuts.invalidImage'));data=dataUrl(await app.vault.readBinary(file),file.extension.toLowerCase());}
  assert(typeof data==='string',t('shortcuts.invalidImage'));imageBytes(data);outputs.push({kind:'image',name:typeof image.name==='string'?image.name.slice(0,120):'image',dataUrl:data});
 }
 assert(JSON.stringify(outputs).length<=8_000_000,t('shortcuts.resultTooLarge'));return outputs;
}
export async function saveShortcutImage(app:App,image:Extract<ShortcutOutput,{kind:'image'}>,sourcePath?:string):Promise<string>{
 const {bytes,extension}=imageBytes(image.dataUrl),stem=safeResultName(image.name.replace(/\.[^.]+$/u,''));
 const path=await app.fileManager.getAvailablePathForAttachment(stem+'.'+extension,sourcePath);
 await app.vault.createBinary(path,bytes.buffer as ArrayBuffer);return path;
}
