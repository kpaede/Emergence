import {t} from '../i18n';

type Properties = Record<string, unknown>;
export type PrimaryTag = {kind:'tags'; tag:string; index:number};
export type PropertyTag = {kind:'property'; tag:string; path:(string|number)[]; text:string; offset:number};
export type TagEntry = PrimaryTag | PropertyTag | {kind:'body'; tag:string};
export interface TagDocument {
 entries: TagEntry[];
 key: string;
 values: string[];
 valid: boolean;
}
export type TagChange = {kind:'insert'; index:number; value:string}
 | {kind:'rename'; entry:PrimaryTag|PropertyTag; value:string}
 | {kind:'remove'; entry:PrimaryTag};

const bare = (name:string) => name.trim().replace(/^#/u,'');
const keyOf = (name:string) => bare(name).toLowerCase();
const valid = (name:string) => /^[\p{L}\p{N}\p{M}\p{S}_\p{Join_Control}-]+(?:\/[\p{L}\p{N}\p{M}\p{S}_\p{Join_Control}-]+)*$/u.test(name) && !/^\d+$/u.test(name);

// Other properties have no tag type. Only explicit #tokens are editable.
// Skip code, wiki links, URLs, and fragments attached to words.
function collect(value: unknown, path: (string|number)[], entries:TagEntry[], seen:Set<object>): void {
 if (typeof value === 'string') {
  const pattern = /\[\[.*?\]\]|\x60[^\x60]*\x60|(?:https?|obsidian):\/\/\S+|(?:^|[\s([{,;])(#[\p{L}\p{N}\p{M}\p{S}_\p{Join_Control}/-]+)/gu;
  for (const match of value.matchAll(pattern)) {
   const tag = match[1];
   if (!tag || !valid(tag.slice(1))) continue;
   entries.push({kind:'property',tag,path,text:value,offset:match.index+match[0].length-tag.length});
  }
 } else if (value && typeof value === 'object' && !seen.has(value)) {
  seen.add(value);
  if (Array.isArray(value)) value.forEach((v,i)=>collect(v,[...path,i],entries,seen));
  else for (const [k,v] of Object.entries(value)) collect(v,[...path,k],entries,seen);
 }
}

export function tagDocument(properties:Properties = {}, body:readonly string[] = []):TagDocument {
 const keys = Object.keys(properties).filter(k=>k.toLowerCase()==='tags');
 const key = keys[0] ?? 'tags', current = properties[key];
 const items:unknown[] = current == null ? [] : typeof current==='string'
  ? current.split(',').map(part=>part.trim()).filter(Boolean) : Array.isArray(current) ? current : [current];
 const values = items.filter((item):item is string=>typeof item==='string');
 const entries:TagEntry[]=[];
 values.forEach((name,index)=>{if(bare(name))entries.push({kind:'tags',tag:'#'+bare(name),index});});
 const seen = new Set<object>();
 for(const [name,value] of Object.entries(properties)) {
  if(name.toLowerCase()!=='tags' && name!=='position')collect(value,[name],entries,seen);
 }
 const locked = new Set<string>();
 for(const name of body) {
  if(!bare(name)||locked.has(keyOf(name)))continue;
  locked.add(keyOf(name));
  entries.push({kind:'body',tag:'#'+bare(name)});
 }
 return {entries,key,values,valid:keys.length<=1 && values.length===items.length};
}

function conflict():never {throw new Error(t('settings.tagConflict'));}

function renameProperty(properties:Properties, entry:PropertyTag, name:string):void {
 let container:unknown=properties;
 for(const part of entry.path.slice(0,-1)){
  if(!container||typeof container!=='object'||!Object.prototype.hasOwnProperty.call(container,part))conflict();
  container=(container as Properties)[part];
 }
 const last=entry.path.at(-1);
 if(last===undefined||!container||typeof container!=='object'||!Object.prototype.hasOwnProperty.call(container,last))conflict();
 const record=container as Properties;
 if(record[last]!==entry.text||entry.text.slice(entry.offset,entry.offset+entry.tag.length)!==entry.tag)conflict();
 record[last]=entry.text.slice(0,entry.offset)+'#'+name+entry.text.slice(entry.offset+entry.tag.length);
}

/** Run inside processFrontMatter. Compare only the affected value, never
 * replace a newer property from the metadata cache or write body tags. */
export function applyTagChange(properties:Properties, before:TagDocument, change:TagChange):TagDocument {
 const name=change.kind==='remove'?'':bare(change.value);
 if(change.kind!=='remove'&&!valid(name))throw new Error(t('settings.tagInvalid'));
 const latest=tagDocument(properties);
 if(change.kind==='rename'&&change.entry.kind==='property'){
  const entry=change.entry;
  const live=latest.entries.find(item=>item.kind==='property'&&item.offset===entry.offset&&item.tag===entry.tag&&JSON.stringify(item.path)===JSON.stringify(entry.path));
  if(!live||live.kind!=='property'||live.text!==entry.text)conflict();
  renameProperty(properties,live,name);
 }else{
  if(!latest.valid||!before.valid)throw new Error(t('settings.tagFormat'));
  if(before.key!==latest.key||JSON.stringify(before.values)!==JSON.stringify(latest.values))conflict();
  const values=latest.values;
  const index=change.kind==='insert'?change.index:change.entry.kind==='tags'?change.entry.index:conflict();
  if(!Number.isInteger(index)||index<0||index>values.length)conflict();
  if(change.kind!=='insert'&&(!values[index]||'#'+bare(values[index])!==change.entry.tag))conflict();
  if(change.kind!=='remove'&&values.some((value,i)=>(change.kind==='insert'||index!==i)&&keyOf(value)===keyOf(name)))throw new Error(t('settings.tagDuplicate'));
  if(change.kind==='remove')values.splice(index,1);
  else if(change.kind==='insert')values.splice(index,0,name);
  else values[index]=(values[index]!.trim().startsWith('#')?'#':'')+name;
  properties[latest.key]=values;
 }
 return tagDocument(properties,before.entries.flatMap(entry=>entry.kind==='body'?[entry.tag]:[]));
}
