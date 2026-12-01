// @vitest-environment jsdom
import {afterEach,beforeEach,describe,expect,it,vi} from 'vitest';
import {CompanionNavigation} from '../src/companion/navigation';
import {COMPANION_DRAG} from '../src/companion/drag';
import type {ThoughtOperation} from '../src/companion/thoughts';
import type {HeadingAssignment} from '../src/companion/workbench';
import {freeThoughts} from '../src/companion/workbench';
import {thoughts} from '../src/companion/thoughts';
import {companionFixture} from './helpers/companion-service';
import {installDomHelpers} from './helpers/dom';

vi.mock('obsidian',async original=>({...await original<Record<string,unknown>>(),Component:(await import('./helpers/reader-host')).TestComponent}));
beforeEach(()=>{
 installDomHelpers();document.body.empty();Object.defineProperties(HTMLElement.prototype,{addClasses:{configurable:true,value:function(this:HTMLElement,names:string[]){this.classList.add(...names);}},toggleClass:{configurable:true,value:function(this:HTMLElement,name:string,on:boolean){this.classList.toggle(name,on);}},scrollIntoView:{configurable:true,value:vi.fn()}});
});
afterEach(()=>{vi.unstubAllGlobals();});
function event(type:string,payload:string){const result=new Event(type,{bubbles:true,cancelable:true});Object.defineProperty(result,'dataTransfer',{value:{types:[COMPANION_DRAG],getData:(type:string)=>type===COMPANION_DRAG?payload:'',dropEffect:'none'}});return result;}
describe('free thought outline drag targets and empty chapter indicators',()=>{
 it('uses the latest heading position and content for a drop while keeping the existing row',async()=>{
  const browser=window,f=companionFixture();vi.stubGlobal('window',browser);const host=document.body.createDiv(),path=await f.service.create('Paper.md',{mode:'document',location:'beside',folder:''},undefined,'free'),doc=await f.service.viewDocument(path),pool=freeThoughts(doc)!.id;
  await f.service.executeMany(path,[{kind:'add',id:'root',section:pool,placement:'last',text:'Root'}]);
  const apply=vi.fn((operations:ThoughtOperation[],path:string,assignment?:HeadingAssignment)=>f.service.executeOutlineMany(path,operations,assignment)),errors=vi.fn(),navigation=new CompanionNavigation(host,{apply,choose:vi.fn(),openFile:vi.fn(),error:errors});
  try{
   navigation.render(doc,pool,path);const heading=doc.outline![1]!,row=host.querySelector<HTMLElement>('[data-em-section="'+heading.key+'"]')!;
   f.data.set('Paper.md','Prefix\n\n'+f.data.get('Paper.md')!.replace('Body B','New body B'));await f.service.sync(path);const next=await f.service.viewDocument(path);navigation.render(next,pool,path);
   expect(host.querySelector('[data-em-section="'+heading.key+'"]')).toBe(row);row.dispatchEvent(event('drop',JSON.stringify({path,id:'root',section:pool})));await navigation.flush();
   expect(errors).not.toHaveBeenCalled();expect(apply).toHaveBeenCalledWith(expect.any(Array),path,{source:'Paper.md',heading:next.outline![1]});expect(thoughts((await f.service.viewDocument(path)).sections.find(section=>section.state==='linked')!).map(node=>node.id)).toEqual(['root']);
  }finally{navigation.unload();f.service.unload();}
 });
 it.each(['document','sections'] as const)('creates a target only on drop and distinguishes an uncreated section from a stored empty section (%s)',async mode=>{
  const browser=window,f=companionFixture();vi.stubGlobal('window',browser);const host=document.body.createDiv(),path=await f.service.create('Paper.md',{mode,location:'beside',folder:''},undefined,'free'),initial=await f.service.viewDocument(path),pool=freeThoughts(initial)!.id;
  await f.service.executeMany(path,[{kind:'add',id:'root',section:pool,placement:'last',text:'Root'},{kind:'add',id:'child',section:pool,target:'root',placement:'last',text:'Child'}]);
  const apply=vi.fn((operations:ThoughtOperation[],path:string,assignment?:HeadingAssignment)=>f.service.executeOutlineMany(path,operations,assignment)),choose=vi.fn(),navigate=vi.fn(),errors=vi.fn(),navigation=new CompanionNavigation(host,{apply,choose,navigate,openFile:vi.fn(),error:errors});
  try{
   let doc=await f.service.viewDocument(path);navigation.render(doc,pool,path);const heading=doc.outline![0]!,row=()=>host.querySelector<HTMLElement>('[data-em-section="'+heading.key+'"]')!,badge=row().querySelector<HTMLElement>('.em-companion-outline-count')!;
   expect(host.querySelector('.em-companion-free-thoughts')?.getAttribute('data-em-section')).toBe(pool);const footer=host.querySelector('.em-companion-free-footer')!,scroll=host.querySelector('.em-companion-outline-scroll')!;expect(host.lastElementChild).toBe(footer);expect(footer.querySelector('[data-em-section]')?.getAttribute('data-em-section')).toBe(pool);expect(scroll.querySelector('[data-em-section="'+pool+'"]')).toBeNull();expect(badge.textContent).toBe('0');expect(badge.classList.contains('is-unassigned')).toBe(true);expect(badge.getAttribute('aria-label')).toContain(mode==='sections'?'keine Kapiteldatei':'kein Begleitabschnitt');expect(row().querySelector('.em-companion-section-open')).toBeNull();
   const payload=JSON.stringify({path,id:'root',section:pool}),count=f.data.size,enter=event('dragenter',payload);row().dispatchEvent(enter);expect(enter.defaultPrevented).toBe(true);expect(row().classList.contains('is-being-dragged-over')).toBe(true);expect(f.data.size).toBe(count);
   row().dispatchEvent(event('drop',payload));await navigation.flush();expect(errors).not.toHaveBeenCalled();expect(apply).toHaveBeenCalledWith(expect.any(Array),path,{source:'Paper.md',heading});doc=await f.service.viewDocument(path);const target=doc.sections.find(section=>section.state==='linked')!;
   expect(thoughts(target).map(node=>node.id)).toEqual(['root','child']);navigation.render(doc,pool,path);const stored=host.querySelector<HTMLElement>('[data-em-section="'+target.id+'"]')!;expect(stored.querySelector('.em-companion-outline-count')?.textContent).toBe('2');expect(stored.dataset.emSectionState).toBe('stored');expect(stored.querySelector('.is-unassigned')).toBeNull();expect(f.data.size).toBe(count+(mode==='sections'?1:0));
   await f.service.history(path);doc=await f.service.viewDocument(path);navigation.render(doc,pool,path);const empty=host.querySelector<HTMLElement>('[data-em-section="'+target.id+'"]')!;expect(empty.querySelector('.em-companion-outline-count')?.textContent).toBe('0');expect(empty.querySelector('.is-unassigned')).toBeNull();if(mode==='sections')expect(empty.querySelector<HTMLButtonElement>('.em-companion-section-open')?.disabled).toBe(false);
   await f.service.history(path,true);doc=await f.service.viewDocument(path);navigation.render(doc,target.id,path);const free=host.querySelector<HTMLElement>('[data-em-section="'+pool+'"]')!;free.dispatchEvent(event('drop',JSON.stringify({path,id:'root',section:target.id})));await navigation.flush();doc=await f.service.viewDocument(path);expect(thoughts(freeThoughts(doc)!).map(node=>node.id)).toEqual(['root','child']);expect(thoughts(doc.sections.find(section=>section.id===target.id)!)).toHaveLength(0);
   const scrolling=host.querySelector<HTMLElement>('.em-companion-outline-scroll')!;scrolling.scrollTop=120;await f.service.setFreeThoughtsVisible(path,false);doc=await f.service.viewDocument(path);navigation.render(doc,pool,path);expect(host.querySelector<HTMLElement>('.em-companion-free-footer')!.hidden).toBe(true);expect(host.querySelector('[data-em-section="'+pool+'"]')).toBeNull();expect(host.querySelector<HTMLElement>('.em-companion-outline-scroll')!.scrollTop).toBe(120);expect(thoughts(freeThoughts(doc)!).map(node=>node.id)).toEqual(['root','child']);
   await f.service.setFreeThoughtsVisible(path,true);doc=await f.service.viewDocument(path);navigation.render(doc,'',path);const fixed=host.querySelector<HTMLElement>('.em-companion-free-footer [data-em-section]')!;fixed.click();expect(choose).toHaveBeenLastCalledWith(freeThoughts(doc));const headingRow=host.querySelector<HTMLElement>('.em-companion-outline-scroll [data-em-section]')!;headingRow.focus();headingRow.dispatchEvent(new KeyboardEvent('keydown',{key:'End',bubbles:true,cancelable:true}));expect(document.activeElement).toBe(fixed);
  }finally{navigation.unload();f.service.unload();}
 });
});
