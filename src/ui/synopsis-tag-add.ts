import {getAllTags, type App, type TFile} from 'obsidian';
import {t} from '../i18n';
import type {EmergenceController} from '../controller';
import type {TagChange, TagDocument} from '../graph/tag-properties';

export interface TagEditor {
 input(host: HTMLElement, initial: string, commit: (value: string)=>void, cancel: ()=>void): ()=>void;
 save(before: TagDocument, change: TagChange): Promise<TagDocument>;
}
interface TagsWidget {
 type: string;
 render(host: HTMLElement, value: string[], context: {
  app: App; key: string; sourcePath: string; onChange(tags: string[]): void; blur(): void;
 }): {focus(): void};
}

/** Use the properties editor for one tag at the chosen insertion point.
 * Keep the original value untouched until Obsidian accepts a suggestion or text. */
function nativeInput(app: App, file: TFile, host: HTMLElement, change: (value:string)=>void, cancel: ()=>void) {
 const manager = (app as App & {metadataTypeManager?: {getWidget?(type:string):TagsWidget|undefined}}).metadataTypeManager;
 try {
  const widget = manager?.getWidget?.('tags');
  if (widget?.type !== 'tags' || typeof widget.render !== 'function') return;
  widget.render(host, [], {app,key:'tags',sourcePath:file.path,onChange:tags=>{if(tags[0])change(tags[0]);},blur:cancel});
  return host.querySelector<HTMLElement>('.multi-select-input');
 } catch {return;}
}

function fallbackInput(app: App, host: HTMLElement, change:(value:string)=>void) {
 host.empty();
 const id='em-tag-options-'+crypto.randomUUID();
 const input=host.createEl('input',{type:'text',attr:{list:id}});
 const list=host.createEl('datalist',{attr:{id}});
 const options=new Set<string>();
 for(const file of app.vault.getMarkdownFiles()){
  const cache=app.metadataCache.getFileCache(file);
  if(cache)for(const tag of getAllTags(cache)??[])options.add(tag);
 }
 for(const tag of [...options].sort())list.createEl('option',{value:tag});
 input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();change(input.value);}};
 input.onblur=()=>change(input.value);
 return input;
}

export function createTagEditor(controller: EmergenceController, path:string): TagEditor | undefined {
 const app=controller.app, file=app.vault.getFileByPath(path);
 if(!file||file.extension!=='md')return;
 return {
  save:(before,change)=>controller.updateSynopsisTag(file,before,change),
  input(host,initial,commit,cancel){
   let active=true;
   const finish=(value?:string)=>{
    if(!active)return;
    active=false;
    if(value?.trim())commit(value.trim());else cancel();
   };
   const input=nativeInput(app,file,host,finish,()=>finish())??fallbackInput(app,host,finish);
   const name=initial.replace(/^#/u,'');
   const plain=input.tagName==='INPUT';
   if(plain)(input as HTMLInputElement).value=name;
   else input.setText(name);
   input.setAttribute('aria-label',t('settings.chooseTag'));
   input.setAttribute('placeholder',t('settings.chooseTag'));
   host.addEventListener('keydown',event=>{
    if(event.key==='Escape'&&!event.isComposing){event.preventDefault();event.stopPropagation();finish();}
   },{capture:true});
   // The widget emits change before blur when the value is valid. An empty
   // or invalid edit must never turn into an implicit deletion.
   input.addEventListener('blur',()=>queueMicrotask(()=>finish()));
   input.focus();
   if(plain)(input as HTMLInputElement).select();
   else if(name)input.ownerDocument.getSelection()?.selectAllChildren(input);
   input.scrollIntoView({block:'nearest'});
   return ()=>{
    active=false;
    if(plain)(input as HTMLInputElement).value='';else input.setText('');
    input.blur();
   };
  }
 };
}
