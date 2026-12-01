import type {Menu} from 'obsidian';
import {addFreeThoughtsVisibilityItem} from '../src/companion/workbench-menu';
import {TestMenu} from './helpers/reader-host';
import {emptyCompanion} from '../src/companion/codec';
import {withWorkbench} from '../src/companion/workbench';
import {afterEach,describe,expect,it,vi} from 'vitest';
import {CompanionService} from '../src/companion/service';
import {parseCompanion} from '../src/companion/codec';
import {freeThoughts} from '../src/companion/workbench';
import {companionFixture} from './helpers/companion-service';

vi.mock('obsidian',async original=>({...await original<Record<string,unknown>>(),Component:(await import('./helpers/reader-host')).TestComponent}));
afterEach(()=>{vi.restoreAllMocks();vi.unstubAllGlobals();});
describe('free thought footer visibility stored in the companion',()=>{
 it.each([false,true])('offers the correct native menu action when hidden=%s',hidden=>{const doc={...withWorkbench(emptyCompanion('Main.md')),freeThoughtsHidden:hidden},menu=new TestMenu(),apply=vi.fn();addFreeThoughtsVisibilityItem(menu as unknown as Menu,doc,apply);expect(menu.items.map(item=>item.title)).toEqual([hidden?'Freie Gedanken einblenden':'Freie Gedanken ausblenden']);menu.items[0]!.action!();expect(apply).toHaveBeenCalledWith(hidden);});
 it('does not offer visibility actions for an absent free area',()=>{const menu=new TestMenu();addFreeThoughtsVisibilityItem(menu as unknown as Menu,emptyCompanion('Main.md'),vi.fn());expect(menu.items).toHaveLength(0);});
 it.each(['document','sections'] as const)('saves hide/show in the central %s file, retaining thoughts, other documents and chapter files',async mode=>{
  const f=companionFixture();let restored:CompanionService|undefined;try{
   const path=await f.service.create('Paper.md',{mode,location:'beside',folder:''},undefined,'free'),pool=freeThoughts(await f.service.viewDocument(path))!;
   await f.service.execute(path,{kind:'add',section:pool.id,placement:'last',text:'Keep this thought'});const before=new Map(f.data),writes=f.writes.length;
   await f.service.setFreeThoughtsVisible(path,false);expect(parseCompanion(f.data.get(path)!).freeThoughtsHidden).toBe(true);expect(f.data.get(path)).toContain('emergence-free-thoughts-hidden: true');expect(f.writes.slice(writes)).toEqual([path]);
   for(const [file,text]of before)if(file!==path)expect(f.data.get(file)).toBe(text);
   restored=new CompanionService(f.app,f.service.snapshot(),()=>f.settings,f.persist);expect((await restored.viewDocument(path)).freeThoughtsHidden).toBe(true);expect(freeThoughts(await restored.viewDocument(path))?.raw).toContain('Keep this thought');
   const other=await f.service.create('Unrelated.md',undefined,undefined,'free');expect((await f.service.viewDocument(other)).freeThoughtsHidden).toBeUndefined();
   const hiddenWrites=f.writes.length;await f.service.setFreeThoughtsVisible(path,false);expect(f.writes).toHaveLength(hiddenWrites);
   await f.service.setFreeThoughtsVisible(path,true);expect(f.data.get(path)).not.toContain('emergence-free-thoughts-hidden');expect((await f.service.viewDocument(path)).freeThoughtsHidden).toBeUndefined();expect(freeThoughts(await f.service.viewDocument(path))?.raw).toContain('Keep this thought');
  }finally{restored?.unload();f.service.unload();}
 });
 it('keeps the previous visibility if persisting the change fails',async()=>{
  const f=companionFixture();try{const path=await f.service.create('Paper.md',undefined,undefined,'free'),before=f.data.get(path);vi.spyOn(f.app.vault,'process').mockRejectedValueOnce(new Error('Cannot save'));await expect(f.service.setFreeThoughtsVisible(path,false)).rejects.toThrow('Cannot save');expect(f.data.get(path)).toBe(before);expect((await f.service.viewDocument(path)).freeThoughtsHidden).toBeUndefined();}finally{f.service.unload();}
 });
 it('rejects malformed stored visibility instead of hiding content through a truthy string',async()=>{
  const f=companionFixture();try{const path=await f.service.create('Paper.md',undefined,undefined,'free'),text=f.data.get(path)!;expect(()=>parseCompanion(text.replace('---\n','---\nemergence-free-thoughts-hidden: "false"\n'))).toThrow();}finally{f.service.unload();}
 });
});
