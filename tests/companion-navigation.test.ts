// @vitest-environment jsdom
import {beforeEach,describe,expect,it,vi} from 'vitest';
import {installDomHelpers} from './helpers/dom';
import {CompanionNavigation} from '../src/companion/navigation';
import type {ThoughtOperation} from '../src/companion/thoughts';
import type {CompanionDocument,CompanionSection} from '../src/companion/model';

vi.mock('obsidian',async importOriginal=>({
 ...await importOriginal<Record<string,unknown>>(),Component:(await import('./helpers/reader-host')).TestComponent,
}));
beforeEach(()=>{
 installDomHelpers();document.body.empty();Object.defineProperties(HTMLElement.prototype,{
  addClasses:{configurable:true,value:function(this:HTMLElement,names:string[]){this.classList.add(...names);}},
  toggleClass:{configurable:true,value:function(this:HTMLElement,name:string,on:boolean){this.classList.toggle(name,on);}},
  scrollIntoView:{configurable:true,value:vi.fn()},
 });
});
function fixture(files=false){
 const make=(id:string,index:number,level:number,parent:number):CompanionSection=>({id,title:id.toUpperCase(),level,state:'linked',raw:'',base:{index,title:id.toUpperCase(),level,parent,from:index,line:index,body:''}}),sections=[make('a',0,1,-1),make('b',1,2,0),make('c',2,3,1),make('d',3,1,-1)];
 const doc:CompanionDocument={id:'companion',source:'Main.md',sections,preamble:'',newline:'\n',original:'',header:'',...(files?{storage:{mode:'sections' as const,location:'beside' as const,folder:''},files:Object.fromEntries(sections.map(section=>[section.id,section.id+'.md']))}:{})};
 const host=document.body.createDiv(),choose=vi.fn(),move=vi.fn<(operations:ThoughtOperation[])=>void|Promise<void>>(),open=vi.fn(),history=vi.fn<(redo:boolean,path:string)=>void>(),navigation=new CompanionNavigation(host,{choose,apply:operations=>move(operations),openFile:open,history:(redo,path)=>history(redo,path)}),row=(id:string)=>host.querySelector<HTMLElement>('[data-em-section="'+id+'"]')!,key=(id:string,key:string)=>row(id).dispatchEvent(new KeyboardEvent('keydown',{key,bubbles:true,cancelable:true}));
 return {doc,host,choose,move,open,history,navigation,row,key};
}
describe('Companion outline keyboard navigation',()=>{
 it('retains the outline rows and focus when only source positions change',()=>{
  const f=fixture();f.navigation.render(f.doc,'a','Companion.md');const row=f.row('b'),revision=f.navigation.revision;row.focus();for(const section of f.doc.sections){section.base!.from+=50;section.base!.line+=3;section.base!.body='updated';}f.navigation.render(f.doc,'a','Companion.md');expect(f.row('b')).toBe(row);expect(document.activeElement).toBe(row);expect(f.navigation.revision).toBe(revision);f.navigation.unload();
 });
 it('displays link labels as plain text while keeping the original heading for selection',()=>{
  const f=fixture(),section=f.doc.sections[0]!,title='[[Target|Visible]] and [Label](target.md)';section.title=title;section.base!.title=title;
  f.navigation.render(f.doc,'a','Companion.md');expect(f.row('a').querySelector('.tree-item-inner')!.textContent).toBe('Visible and Label');expect(f.row('a').querySelector('a')).toBeNull();f.row('a').click();expect(f.choose).toHaveBeenLastCalledWith(section);expect(section.title).toBe(title);expect(section.base!.title).toBe(title);f.navigation.unload();
 });
 it('provides standalone navigation and section sizes without note counters or drop targets',()=>{
  const f=fixture();f.doc.outlineOnly=true;f.navigation.render(f.doc,'a','Main.md');
  expect(f.host.querySelector('.em-companion-outline-count')).toBeNull();
  f.navigation.setSizes(new Map([['a',{characters:42,percentage:100}]]),'subtree');
  expect(f.row('a').querySelector('[data-em-characters]')?.getAttribute('data-em-characters')).toBe('42');
  f.key('a','Enter');expect(f.choose).toHaveBeenCalledWith(f.doc.sections[0]);
  const event=new Event('dragenter',{bubbles:true,cancelable:true});Object.defineProperty(event,'dataTransfer',{value:{types:['text/plain'],dropEffect:'none'}});f.row('a').dispatchEvent(event);expect(event.defaultPrevented).toBe(false);expect(f.move).not.toHaveBeenCalled();f.navigation.unload();
 });
 it('shows headings with unknown counts before chapter contents load, then updates the same rows',()=>{const f=fixture(true);f.navigation.render(f.doc,'a','Companion.md',true);const row=f.row('a');expect(row.querySelector('.em-companion-count-value')!.textContent).toBe('—');f.doc.sections[0]!.raw='- Loaded entry\n';f.navigation.render(f.doc,'a','Companion.md');expect(f.row('a')).toBe(row);expect(row.querySelector('.em-companion-count-value')!.textContent).toBe('1');const event=new Event('dragenter',{bubbles:true,cancelable:true});Object.defineProperty(event,'dataTransfer',{value:{types:['text/plain','text/html'],dropEffect:'none'}});row.dispatchEvent(event);expect(event.defaultPrevented).toBe(true);expect(row.classList.contains('is-being-dragged-over')).toBe(true);f.navigation.unload();});
 it('marks an external target on dragenter without waiting for the delayed native dragover',()=>{const f=fixture();f.navigation.render(f.doc,'a','Companion.md');const event=new Event('dragenter',{bubbles:true,cancelable:true});Object.defineProperty(event,'dataTransfer',{value:{types:['text/plain','text/html'],dropEffect:'none'}});f.row('a').dispatchEvent(event);expect(f.row('a').classList.contains('is-being-dragged-over')).toBe(true);expect(f.move).not.toHaveBeenCalled();expect(f.choose).not.toHaveBeenCalled();f.navigation.unload();});
 it('adds optional source sizes without replacing native rows, changing focus, or altering note counts',()=>{
  const f=fixture();f.navigation.render(f.doc,'a','Companion.md');f.row('b').focus();f.key('b','ArrowLeft');const row=f.row('b'),text=row.querySelector('.tree-item-inner')!,noteCount=row.querySelector('.em-companion-outline-count')!.textContent;f.navigation.setSizes(new Map([['b',{characters:12345,percentage:25}]]),'subtree');expect(f.row('b')).toBe(row);expect(document.activeElement).toBe(row);expect(row.parentElement!.getAttribute('aria-expanded')).toBe('false');expect(text.textContent).toBe('B');expect(row.querySelector('.em-companion-size-count')!.textContent).toBe('12.345 Z.');expect(row.querySelector<HTMLElement>('.em-companion-size-bar')!.style.width).toBe('25%');expect(row.querySelector('.em-companion-outline-count')!.textContent).toBe(noteCount);f.navigation.setSizes(new Map([['b',{characters:12346,percentage:25}]]),'subtree');expect(f.row('b')).toBe(row);expect(row.querySelector('.em-companion-size-count')!.textContent).toBe('12.346 Z.');f.navigation.setSizes(undefined,'off');expect(row.querySelector('.em-companion-size-count')).toBeNull();expect(row.querySelector('.em-companion-size-bar')).toBeNull();expect(text.textContent).toBe('B');expect(document.activeElement).toBe(row);f.navigation.unload();
 });
 it('adds external text or URLs to the dropped section without changing the main outline or selecting another chapter',async()=>{
  const f=fixture();f.navigation.render(f.doc,'a','Companion.md');const event=(type:string,text:string)=>{const e=new Event(type,{bubbles:true,cancelable:true});Object.defineProperty(e,'dataTransfer',{value:{types:['text/plain'],getData:(kind:string)=>kind==='text/plain'?text:'',dropEffect:''}});return e;};
  const before=JSON.stringify(f.doc);f.row('b').dispatchEvent(event('dragover','Excerpt\n\nSecond paragraph.'));expect(f.row('b').classList.contains('is-being-dragged-over')).toBe(true);f.row('b').dispatchEvent(event('drop','Excerpt\n\nSecond paragraph.'));await f.navigation.flush();expect(f.move).toHaveBeenCalledWith([{kind:'add',section:'b',placement:'last',text:'Excerpt\n\nSecond paragraph.',id:expect.any(String) as unknown}]);expect(f.choose).not.toHaveBeenCalled();expect(JSON.stringify(f.doc)).toBe(before);expect(f.row('b').classList.contains('is-being-dragged-over')).toBe(false);f.move.mockClear();f.row('b').dispatchEvent(event('drop','  '));expect(f.move).not.toHaveBeenCalled();f.navigation.unload();
 });
 it('retains complete internal moves and never imports a malformed internal payload as text',async()=>{
  const f=fixture();f.navigation.render(f.doc,'a','Companion.md');const event=(raw:string)=>{const e=new Event('drop',{bubbles:true,cancelable:true});Object.defineProperty(e,'dataTransfer',{value:{types:['application/x-emergence-companion','text/plain'],getData:(kind:string)=>kind==='application/x-emergence-companion'?raw:'Do not import me'}});return e;};f.row('d').dispatchEvent(event(JSON.stringify({path:'Companion.md',id:'entry',section:'a'})));await f.navigation.flush();expect(f.move).toHaveBeenLastCalledWith([{kind:'move',id:'entry',section:'d',target:undefined,placement:'last',expectedSection:'a',expectedParent:undefined}]);f.move.mockClear();f.row('d').dispatchEvent(event('{bad'));expect(f.move).not.toHaveBeenCalled();f.navigation.unload();
 });
 it('updates entry counts in place while retaining row identity, focus and size elements',()=>{
  const f=fixture();f.navigation.render(f.doc,'a','Companion.md');f.navigation.setSizes(new Map([['b',{characters:10,percentage:50}]]),'section');const row=f.row('b'),count=row.querySelector('.em-companion-size-count'),revision=f.navigation.revision;row.focus();f.doc.sections[1]!.raw='- New entry\n';f.navigation.render(f.doc,'a','Companion.md');expect(f.row('b')).toBe(row);expect(document.activeElement).toBe(row);expect(row.querySelector('.em-companion-size-count')).toBe(count);expect(row.querySelector('.em-companion-count-value')!.textContent).toBe('1');expect(f.navigation.revision).toBe(revision);f.navigation.unload();
 });
 it('acknowledges a drop without inventing an entry and binds immediate undo to its original document while saving',async()=>{
  const f=fixture(),order:string[]=[];f.navigation.render(f.doc,'a','Companion.md');let release!:()=>void;const saving=new Promise<void>(resolve=>{release=resolve;});f.move.mockImplementation(async()=>{order.push('save');await saving;order.push('saved');});f.history.mockImplementation(()=>{order.push('undo');});const event=new Event('drop',{bubbles:true,cancelable:true});Object.defineProperty(event,'dataTransfer',{value:{types:['text/plain'],getData:()=> 'New excerpt'}});f.row('a').dispatchEvent(event);expect(f.row('a').getAttribute('aria-busy')).toBe('true');expect(f.row('a').classList.contains('is-drop-pending')).toBe(true);expect(f.row('a').querySelector('.em-companion-count-value')!.textContent).toBe('0');f.row('a').dispatchEvent(new KeyboardEvent('keydown',{key:'z',metaKey:true,bubbles:true,cancelable:true}));expect(f.history).not.toHaveBeenCalled();f.navigation.render(f.doc,'a','Another companion.md');expect(f.row('a').hasAttribute('aria-busy')).toBe(false);await vi.waitFor(()=>expect(f.move).toHaveBeenCalledOnce());release();await f.navigation.flush();await vi.waitFor(()=>expect(f.history).toHaveBeenCalledWith(false,'Companion.md'));expect(order).toEqual(['save','saved','undo']);expect(f.row('a').hasAttribute('aria-busy')).toBe(false);expect(f.row('a').classList.contains('is-drop-pending')).toBe(false);f.navigation.unload();
 });
 it('shows a pending size instead of inventing zero when a structural update is incomplete',()=>{
  const f=fixture();f.navigation.render(f.doc,'a','Companion.md');f.navigation.setSizes(undefined,'section');expect(f.row('a').querySelector('.em-companion-size-count')!.textContent).toBe('— Z.');expect(f.row('a').querySelector<HTMLElement>('.em-companion-size-bar')!.hidden).toBe(true);f.navigation.unload();
 });
 it('has one row tab stop and does not steal focus from the main editor on render',()=>{
  const f=fixture(),outside=document.body.createEl('input');outside.focus();f.navigation.render(f.doc,'d','Companion.md');expect(document.activeElement).toBe(outside);expect([...f.host.querySelectorAll<HTMLElement>('[data-em-section]')].filter(row=>row.tabIndex===0)).toEqual([f.row('d')]);f.navigation.unload();
 });
 it('uses up/down and home/end for visible heading focus, then Enter or Space to choose',()=>{
  const f=fixture();f.navigation.render(f.doc,'a','Companion.md');f.row('a').focus();for(const id of ['b','c','d']){f.key((document.activeElement as HTMLElement).dataset.emSection!,'ArrowDown');expect(document.activeElement).toBe(f.row(id));}f.key('d','ArrowDown');expect(document.activeElement).toBe(f.row('d'));f.key('d','Home');expect(document.activeElement).toBe(f.row('a'));f.key('a','End');expect(document.activeElement).toBe(f.row('d'));expect(f.choose).not.toHaveBeenCalled();f.key('d','Enter');expect(f.choose).toHaveBeenLastCalledWith(f.doc.sections[3]);f.key('d',' ');expect(f.choose).toHaveBeenCalledTimes(2);f.navigation.unload();
 });
 it('uses left/right to collapse, expand and move between immediate parents and children',()=>{
  const f=fixture();f.navigation.render(f.doc,'a','Companion.md');f.row('a').focus();f.key('a','ArrowLeft');expect(f.row('a').parentElement!.getAttribute('aria-expanded')).toBe('false');f.key('a','ArrowDown');expect(document.activeElement).toBe(f.row('d'));f.key('d','ArrowUp');expect(document.activeElement).toBe(f.row('a'));f.key('a','ArrowRight');expect(f.row('a').parentElement!.getAttribute('aria-expanded')).toBe('true');expect(document.activeElement).toBe(f.row('a'));f.key('a','ArrowRight');expect(document.activeElement).toBe(f.row('b'));f.key('b','ArrowRight');expect(document.activeElement).toBe(f.row('c'));f.key('c','ArrowLeft');expect(document.activeElement).toBe(f.row('b'));f.key('b','ArrowLeft');expect(f.row('b').parentElement!.getAttribute('aria-expanded')).toBe('false');f.key('b','ArrowLeft');expect(document.activeElement).toBe(f.row('a'));f.navigation.unload();
 });
 it('retains focused heading after rerender and uses a visible fallback if that heading disappears',()=>{
  const f=fixture();f.navigation.render(f.doc,'a','Companion.md');f.row('c').focus();const before=f.row('c');f.navigation.render(f.doc,'a','Companion.md');expect(f.row('c')).toBe(before);expect(document.activeElement).toBe(f.row('c'));expect(f.row('c').tabIndex).toBe(0);f.doc.sections=f.doc.sections.filter(section=>section.id!=='c');f.navigation.render(f.doc,'a','Companion.md');expect(document.activeElement).toBe(f.row('a'));f.navigation.unload();
 });
 it.each(['a','b'])('keeps the selected heading %s manually collapsed after a repaint',id=>{
  const f=fixture();f.navigation.render(f.doc,id,'Companion.md');f.row(id).focus();f.key(id,'ArrowLeft');expect(f.row(id).parentElement!.getAttribute('aria-expanded')).toBe('false');f.navigation.render(f.doc,id,'Companion.md');expect(f.row(id).parentElement!.getAttribute('aria-expanded')).toBe('false');expect(document.activeElement).toBe(f.row(id));f.key(id,'ArrowDown');expect(document.activeElement).toBe(f.row('d'));f.navigation.unload();
 });
 it('does not restore outline focus after the user has returned to the main editor',()=>{
  const f=fixture();f.navigation.render(f.doc,'a','Companion.md');f.row('b').focus();const outside=document.body.createEl('input');outside.focus();f.navigation.render(f.doc,'b','Companion.md');expect(document.activeElement).toBe(outside);f.navigation.unload();
 });
 it('retains keyboard access to the focused chapter file action without selecting its heading',()=>{
  const f=fixture(true);f.navigation.render(f.doc,'a','Companion.md');const file=f.row('b').querySelector<HTMLButtonElement>('button')!;file.focus();expect(file.tabIndex).toBe(0);expect(f.row('a').querySelector<HTMLButtonElement>('button')!.tabIndex).toBe(-1);f.navigation.render(f.doc,'a','Companion.md');const restored=f.row('b').querySelector<HTMLButtonElement>('button')!;expect(document.activeElement).toBe(restored);restored.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true,cancelable:true}));expect(f.choose).not.toHaveBeenCalled();restored.click();expect(f.open).toHaveBeenCalledWith(f.doc.sections[1]);expect(f.choose).not.toHaveBeenCalled();f.navigation.unload();
 });
 it('includes unassigned rows only when their group is open and retains that state on render',()=>{
  const f=fixture();f.doc.sections.push({id:'free',title:'Unassigned',level:1,state:'detached',raw:''});f.navigation.render(f.doc,'d','Companion.md');f.row('d').focus();f.key('d','ArrowDown');expect(document.activeElement).toBe(f.row('d'));f.host.querySelector('details')!.open=true;f.key('d','ArrowDown');expect(document.activeElement).toBe(f.row('free'));f.navigation.render(f.doc,'d','Companion.md');expect(f.host.querySelector('details')!.open).toBe(true);expect(document.activeElement).toBe(f.row('free'));f.navigation.unload();
 });
});
