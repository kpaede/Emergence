import {describe,expect,it,vi} from 'vitest';
import {type SettingDefinitionPage} from 'obsidian';
import {initializeLanguage,t} from '../src/i18n';
import {HomeDraft,validateHomePage} from '../src/home/settings-draft';
import {homeDefaults} from '../src/home/model';
import {HomePreferences} from '../src/home/preferences';
import type EmergencePlugin from '../src/main';
import {includesFolder} from '../src/home/collections';
import {calendars} from '../src/home/catalog';
import {events} from '../src/home/schedule';

vi.mock('obsidian',async original=>({...await original<Record<string,unknown>>(),Modal:class {}}));
describe('Home settings',()=>{
 it.each(['de','en'] as const)('uses searchable native groups and disables startup without Home (%s)',language=>{
  try{
   initializeLanguage(language);
   const home=homeDefaults(),before=structuredClone(home);
   const menu=new HomePreferences({settings:{home}} as EmergencePlugin,{busy:()=>false,set:vi.fn()});
   const defs=menu.definitions();
   const groups=defs.filter(d=>'type'in d&&d.type==='group');
   expect(groups).toHaveLength(2);
   const pages=groups.flatMap(d=>'items'in d?d.items??[]:[]) as SettingDefinitionPage[];
   expect(pages).toHaveLength(8);
   expect(new Set(pages.map(page=>page.name)).size).toBe(8);
   expect(pages.every(page=>page.desc&&page.items?.length===1)).toBe(true);
   const aliases=(page:SettingDefinitionPage)=>page.items?.flatMap(item=>'aliases'in item?item.aliases??[]:[])??[];
   for(const name of ['Templater','Notebook Navigator',t('home.readFolder'),t('home.workspace'),t('home.googleCalendar')]){
    expect(pages.filter(page=>aliases(page).includes(name))).toHaveLength(1);
   }
   expect(home).toEqual(before);
   const startup=defs[1]!;
   if(!('control'in startup)||typeof startup.control?.disabled!=='function')throw new Error('Missing start toggle');
   expect(startup.control.disabled()).toBe(true);home.enabled=true;expect(startup.control.disabled()).toBe(false);
  }finally{initializeLanguage('de');}
 });
 it('keeps unsaved credentials isolated and preserves renames, startup and concurrent limits',()=>{
  const home=homeDefaults(),invalid=new HomeDraft(home),sizes=new HomeDraft(home),article=new HomeDraft(home);
  invalid.value.todo.baseUrl='https://invalid.test/a';
  sizes.value.read.previewLimit=13;article.value.read.mode='list';
  home.openOnStartup=true;home.scratchPath='Renamed.md';
  const next=article.prepare(sizes.prepare(home));
  expect(next.read).toMatchObject({mode:'list',previewLimit:13});
  expect(next.openOnStartup).toBe(true);expect(next.scratchPath).toBe('Renamed.md');
  expect(next.todo.baseUrl).toBe('');
  expect(()=>invalid.prepare(next)).toThrow(t('home.addressError'));
  expect(home.read.mode).toBe('preview');
  expect(home.read.previewLimit).toBe(3);
 });
 it('merges size edits by collection ID and never restores deleted collections',()=>{
  const h=homeDefaults(),sizes=new HomeDraft(h),areas=new HomeDraft(h);
  sizes.value.collections[0]!.limit=12;
  areas.value.collections[0]!.label='Text';areas.value.collections.reverse();
  const result=sizes.prepare(areas.prepare(h));
  expect(result.collections.at(-1)).toMatchObject({label:'Text',limit:12});
  expect(areas.prepare(sizes.prepare(h))).toEqual(result);
  h.collections.shift();
  expect(()=>sizes.prepare(h)).toThrow(t('home.changed'));
 });
 it('does not silently overwrite a different edit to the same field or another workspace',()=>{
  const h=homeDefaults(),a=new HomeDraft(h),b=new HomeDraft(h);
  a.value.scratchLines=20;b.value.scratchLines=24;
  expect(()=>b.prepare(a.prepare(h))).toThrow(t('home.changed'));
  const calendar=new HomeDraft(h);
  calendar.value.schedule.visibleCalendarIds=['c'];
  h.todo.workspaceId='other';
  expect(()=>calendar.prepare(h)).toThrow(t('home.changed'));
 });
 it('keeps Read filters and secrets tied to the original server',()=>{
  const h=homeDefaults(),read=new HomeDraft(h);
  read.value.read.sourceId='local';h.read.baseUrl='https://different.test';
  expect(()=>read.prepare(h)).toThrow(t('home.changed'));
 });
 it('explains invalid fields before persisting a draft',()=>{
  const h=homeDefaults();
  h.read.enabled=true;h.read.baseUrl='https://read.example';
  expect(()=>validateHomePage(h)).toThrow(t('home.noKey'));
  h.read.secretId='read';
  h.schedule.timezone='No/Zone';
  expect(()=>validateHomePage(h)).toThrow(t('home.zoneHelp'));
  h.schedule.timezone='system';h.schedule.calendarUrlDesktop='https://example.test';
  expect(()=>validateHomePage(h)).toThrow(t('home.customDayHelp'));
  h.schedule.calendarUrlDesktop='';h.collections[0]!.tag='#two tags';
  expect(()=>validateHomePage(h)).toThrow(t('home.invalidTag'));
 });
 it('requires a new destination to be inside the actual collection',()=>{
  const h=homeDefaults(),a=new HomeDraft(h),c=a.value.collections[0]!;
  c.includeFolders=['Folder'];c.excludeFolders=['Folder/Archive'];
  expect(['','Folder','Folder/Foo','FolderX','Folder/Archive/A'].map(v=>includesFolder(c,v))).toEqual([false,true,true,false,false]);
  c.createFolder='Folder/Archive/A';expect(()=>a.prepare(h)).toThrow(t('home.untaggedFolder'));
  c.createFolder='Folder';expect(a.prepare(h).collections[0]?.createFolder).toBe('Folder');
 });
 it('uses the same workspace for calendar selection and schedule, including legacy names',()=>{
  const subscriptions=[{id:'one',enabled:true,name:'First',workspace_id:'one'},{id:'two',enabled:true,name:'Second',workspaceId:'two'},{id:'default',enabled:true,name:'Default'}];
  const choices=calendars({subscriptions},{id:'two',name:'Other',standard:false});
  expect(choices.map(i=>i.id)).toEqual(['two']);
  expect(calendars({subscriptions},{id:'one',name:'Main',standard:true}).map(i=>i.id)).toEqual(['one','default']);
  expect(events({subscriptions,events:[]},['one'],'one')).toMatchObject({missing:false});
  expect(events({subscriptions,events:[]},['one'],'two')).toMatchObject({missing:true});
  expect(events({subscriptions,events:[]},null,'other')).toMatchObject({none:true,missing:false});
 });
});
