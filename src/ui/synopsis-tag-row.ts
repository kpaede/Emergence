import {Menu, setIcon} from 'obsidian';
import {t} from '../i18n';
import type {TagChange, TagDocument, TagEntry} from '../graph/tag-properties';
import {visibleTags} from '../graph/synopsis-tags';
import {errorMessage} from '../util';
import {iconButton} from './panel';
import {registerList} from './synopsis-registers';
import type {TagEditor} from './synopsis-tag-add';

type Editable = Exclude<TagEntry,{kind:'body'}>;
type Slot = {entry:Editable} | {index:number};

/** All mutations use a source occurrence. Equal tag names in different
 * properties or in the body remain independent. */
export class SynopsisTagRow {
 private readonly row: ReturnType<typeof registerList>;
 private readonly message: HTMLElement;
 private readonly win: Window;
 private readonly done: HTMLButtonElement;
 private expanded=false;
 private saving=false;
 private closed=false;
 private cleanup?:()=>void;
 private timer?:number;
 get busy():boolean {return this.saving||!!this.cleanup;}

 constructor(host:HTMLElement, private data:TagDocument, private roots:string[]|undefined,
  private open:((tag:string)=>void)|undefined, private editor:TagEditor|undefined, private layout:()=>void,label?:string){
  this.win=host.ownerDocument.defaultView??window;
  this.row=registerList(host,'tags',label||t('settings.tags'));
  const {group,list}=this.row;
  const plus=iconButton(group,'plus',t('settings.addTag'),()=>this.begin({index:this.data.values.length}),false);
  plus.disabled=!editor;plus.dataset.synAdd='tags';
  this.done=iconButton(group,'check',t('settings.tagDone'),()=>this.close(),false);
  this.done.addClass('em-tag-done');
  this.message=list.parentElement!.createDiv({cls:'em-muted em-tag-message',attr:{role:'status'}});
  if(editor){
   list.addClass('is-editable');
   list.onclick=event=>{
    if(event.target!==list||this.saving)return;
    const next=[...list.querySelectorAll<HTMLElement>('[data-tag-index]')].find(item=>{
     const r=item.getBoundingClientRect();
     return event.clientY<r.top||(event.clientY<=r.bottom&&event.clientX<r.left);
    });
    this.begin({index:next?Number(next.dataset.tagIndex):this.data.values.length});
   };
  }
  this.draw();
 }

 private stopClick():void{
  if(this.timer!==undefined)this.win.clearTimeout(this.timer);
  this.timer=undefined;
 }
 private navigate(event:MouseEvent,target:string,editable:boolean):void{
  this.stopClick();
  if(!editable||event.detail===0){if(event.detail<2)this.open?.(target);return;}
  if(event.detail===1)this.timer=this.win.setTimeout(()=>{
   this.timer=undefined;if(!this.closed)this.open?.(target);
  },380);
 }

 private item(entry:TagEntry):void{
  const {list}=this.row;
  const item=list.createEl('li',{attr:{'data-tag-kind':entry.kind}});
  if(entry.kind==='tags')item.dataset.tagIndex=String(entry.index);
  const editable=!!this.editor&&entry.kind!=='body'&&(entry.kind!=='tags'||this.data.valid);
  let path='';
  for(const part of entry.tag.split('/')){
   if(path)item.appendText('/');
   path=path?path+'/'+part:part;
   const target=path;
   if(!this.open){item.createSpan({cls:'em-syn-tag',text:part});continue;}
   const button=item.createEl('button',{cls:'em-syn-tag',text:part,attr:{type:'button','aria-label':target}});
   button.onclick=event=>{event.stopPropagation();this.navigate(event,target,editable);};
  }
  if(entry.kind==='body'){
   const lock=item.createSpan({cls:'em-tag-lock',attr:{role:'img','aria-label':t('settings.tagLocked')}});
   setIcon(lock,'lock');
   return;
  }
  if(entry.kind==='property')item.createSpan({cls:'em-tag-origin',text:entry.path.join('.')});
  if(!editable)return;
  const edit=()=>this.begin({entry});
  if(entry.kind==='tags'){
   const tools=item.createSpan({cls:'em-tag-tools'});
   iconButton(tools,'x',t('settings.tagRemove',{tag:entry.tag}),()=>{void this.save({kind:'remove',entry});},false);
   tools.onmousedown=e=>e.preventDefault();
   tools.ondblclick=e=>e.stopPropagation();
  }
  item.oncontextmenu=event=>{
   event.preventDefault();event.stopPropagation();this.stopClick();
   const menu=new Menu();
   menu.addItem(action=>action.setTitle(t('settings.tagEdit',{tag:entry.tag})).onClick(edit));
   if(entry.kind==='tags')menu.addItem(action=>action.setTitle(t('settings.tagRemove',{tag:entry.tag})).setIcon('x').onClick(()=>this.save({kind:'remove',entry})));
   menu.showAtMouseEvent(event);
  };
  item.ondblclick=e=>{e.preventDefault();this.stopClick();edit();};
  item.onkeydown=e=>{
   if(e.key==='F2'){e.preventDefault();edit();}
   if(entry.kind==='tags'&&(e.key==='Delete'||e.key==='Backspace')){
    e.preventDefault();if(!e.repeat)void this.save({kind:'remove',entry});
   }
  };
 }

 private draw(slot?:Slot):void{
  const {list,updateCount}=this.row;
  list.empty();this.done.hidden=!this.expanded;
  const visible=this.expanded?this.data.entries:this.data.entries.filter(entry=>visibleTags([entry.tag],this.roots).length);
  let input:HTMLElement|undefined;
  const insert=()=>{input=list.createEl('li',{cls:'em-tag-input metadata-property-value',attr:{'data-property-type':'tags'}});};
  for(const entry of visible){
   if(slot&&'entry' in slot&&slot.entry===entry){insert();continue;}
   if(slot&&'index' in slot&&!input&&(entry.kind!=='tags'||entry.index>=slot.index))insert();
   this.item(entry);
  }
  if(slot&&!input)insert();
  updateCount(visible.length);
  if(input&&slot&&this.editor){
   const initial='entry' in slot?slot.entry.tag:'';
   this.cleanup=this.editor.input(input,initial,value=>{
    if(initial&&value.replace(/^#/u,'')===initial.slice(1)){this.close();return;}
    void this.save('entry' in slot?{kind:'rename',entry:slot.entry,value}:{kind:'insert',index:slot.index,value});
   },()=>this.close());
  }
  this.layout();
 }
 private begin(slot:Slot):void{
  if(!this.editor||this.saving||this.closed)return;
  this.stopClick();
  if(!this.data.valid&&'index' in slot){this.message.setText(t('settings.tagFormat'));return;}
  this.cleanup?.();this.cleanup=undefined;
  this.message.empty();
  this.expanded=true;
  this.draw(slot);
 }
 private async save(change:TagChange):Promise<void>{
  if(!this.editor||this.saving||this.closed)return;
  this.stopClick();
  this.saving=true;
  this.message.empty();
  try{
   this.data=await this.editor.save(this.data,change);
   if(change.kind!=='remove'&&!visibleTags([change.value],this.roots).length)this.message.setText(t('settings.tagFiltered'));
  }catch(error){this.message.setText(errorMessage(error));}
  finally{
   this.saving=false;
   this.cleanup?.();this.cleanup=undefined;
   if(!this.closed)this.draw();
  }
 }
 private close():void{
  if(this.closed)return;
  this.expanded=false;
  this.cleanup?.();this.cleanup=undefined;
  if(!this.saving)this.draw();
 }
 destroy():void{
  this.closed=true;this.stopClick();this.cleanup?.();this.cleanup=undefined;
 }
}
