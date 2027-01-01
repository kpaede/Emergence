// @vitest-environment jsdom
import {describe,it,expect,vi,afterEach,beforeEach} from 'vitest';
import type EmergencePlugin from '../src/main';
import {progress} from '../src/home/progress';
import {createScratch} from '../src/home/new-scratch';
import {t} from '../src/i18n';
import {companionFixture} from './helpers/companion-service';
import {installDomHelpers} from './helpers/dom';

vi.mock('obsidian',async original=>({...await original<Record<string,unknown>>(),normalizePath:(path:string)=>path,Component:(await import('./helpers/reader-host')).TestComponent}));
beforeEach(()=>{
 installDomHelpers();
 Object.defineProperty(HTMLElement.prototype,'setCssProps',{configurable:true,value:vi.fn()});
});
afterEach(()=>vi.unstubAllGlobals());

describe('Home writing counters',()=>{
 async function meter(f:ReturnType<typeof companionFixture>,path:string){
  const row=document.body.createDiv();
  await progress({app:f.app,companionService:f.service} as EmergencePlugin,path,row);
  return row.querySelector('.em-home-progress');
 }
 it('does not create even an empty meter without a goal and follows a standalone goal change',async()=>{
  const f=companionFixture();
  try{
   expect(await meter(f,'Paper.md')).toBeNull();
   expect(f.service.snapshot()).toMatchObject({outlines:[]});
   await f.service.readStandaloneOutline('Paper.md');
   expect(await meter(f,'Paper.md')).toBeNull();
   await f.service.setCharacterTarget('Paper.md',100);
   expect((await meter(f,'Paper.md'))?.querySelector('[role=progressbar]')).toBeTruthy();
   await f.service.setCharacterTarget('Paper.md',undefined);
   expect(await meter(f,'Paper.md')).toBeNull();
  }finally{f.service.unload();}
 });
 it('never assigns the default companion goal just because a plain note was viewed',async()=>{
  const f=companionFixture();
  try{
   f.settings.companion={storage:f.service.storageDefaults(),defaultCharacterTarget:1000};
   const standalone=await f.service.readStandaloneOutline('Paper.md');
   expect(standalone.targetCharacters).toBeUndefined();
   expect(await meter(f,'Paper.md')).toBeNull();
   await f.service.create('Unrelated.md');
   expect(await meter(f,'Unrelated.md')).toBeTruthy();
  }finally{f.service.unload();}
 });
 it('only shows a companion target for its source and ignores stale metadata after removal',async()=>{
  const f=companionFixture();
  try{
   const companion=await f.service.create('Paper.md');
   await f.service.setCharacterTarget(companion,500);
   expect(await meter(f,'Paper.md')).toBeTruthy();
   expect(await meter(f,companion)).toBeNull();
   expect(await meter(f,'Unrelated.md')).toBeNull();
   const stale=f.app.metadataCache.getFileCache(f.file(companion)!);
   await f.service.setCharacterTarget(companion,undefined);
   const get=f.app.metadataCache.getFileCache.bind(f.app.metadataCache);
   f.app.metadataCache.getFileCache=file=>file.path===companion?stale:get(file);
   expect(await meter(f,'Paper.md')).toBeNull();
  }finally{f.service.unload();}
 });
});

describe('creating a free note',()=>{
 it.each(['','Folder'])('uses the Obsidian location "%s" and never overwrites an existing note',async folder=>{
  const f=companionFixture();
  try{
   const parent={path:folder||'/',isRoot:()=>!folder};
   const getNewFileParent=vi.fn(()=>parent);
   Object.assign(f.app.fileManager,{getNewFileParent});
   Object.assign(f.app.vault,{getRoot:()=>parent,getFolderByPath:()=>parent});
   const base=(folder?folder+'/':'')+t('home.scratch');
   f.data.set(base+'.md','keep');
   const file=await createScratch(f.app,'Paper.md');
   expect(getNewFileParent).toHaveBeenCalledWith('Paper.md',t('home.scratch')+'.md');
   expect(file.path).toBe(base+' 1.md');expect(f.data.get(file.path)).toBe('');
   expect((await createScratch(f.app,file.path)).path).toBe(base+' 2.md');
   expect(f.data.get(base+'.md')).toBe('keep');
   await expect(createScratch(f.app,'',{folder,name:t('home.scratch')})).rejects.toThrow();
  }finally{f.service.unload();}
 });
});
