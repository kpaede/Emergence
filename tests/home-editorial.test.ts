// @vitest-environment jsdom
import {beforeEach,afterEach,describe,it,expect,vi} from 'vitest';
import {installDomHelpers} from './helpers/dom';
import {calendarDestination,googleDay,googleEventLink} from '../src/home/links';
import {SourceNames} from '../src/home/source-names';
import {events} from '../src/home/schedule';
import {homeDefaults,migrateHome,validHome} from '../src/home/model';
import {layout,type Entry} from '../src/home/schedule';
import {timeAxis} from '../src/home/timeline';
import {renderSchedule} from '../src/home/schedule-view';
import {previewLines,readerHeight,observeArticle} from '../src/home/reader-layout';

vi.mock('obsidian',async(importOriginal)=>({...await importOriginal<object>(),Modal:class {}}));
const now=new Date('2026-12-31T12:00Z'),minute=60000;
const entry=(id:string,start:number,duration:number|null,kind:Entry['kind']='calendar'):Entry=>({
 id,kind,title:'Test '+id,start:+now+start*minute,end:duration===null?null:+now+(start+duration)*minute
});

describe('Editorial Home',()=>{
 beforeEach(()=>{
  installDomHelpers();document.body.empty();
  Object.defineProperty(HTMLElement.prototype,'setCssProps',{configurable:true,value(this:HTMLElement,props:Record<string,string>){
   for(const [key,value] of Object.entries(props))this.style.setProperty(key,value);
  }});
 });
 afterEach(()=>{vi.unstubAllGlobals();vi.restoreAllMocks();});
 it('defaults to preview and preserves the existing choice and filters',()=>{
  expect(homeDefaults().read.mode).toBe('preview');
  for(const mode of ['list','reader','preview'] as const){
   const h=homeDefaults();Object.assign(h.read,{mode,sourceId:'src',folderId:'folder'});
   expect(migrateHome(h)).toEqual(h);expect(validHome(h)).toBe(true);
  }
 });
 it('clips to the day and uses elapsed time for fractional hours',()=>{
  const result=layout([entry('before',-900,120),entry('left',-750,95),entry('right',700,120),entry('after',720,5)],now,'UTC');
  expect(result.placed.map(e=>e.id)).toEqual(['left','right']);
  const axis=timeAxis(result,+now);
  expect(axis.hours).toBe(24);expect(axis.left(+now)).toBe('50%');
  expect(axis.left(result.placed[0]!.left)).toBe('0%');
  expect(axis.left(result.placed[1]!.right)).toBe('100%');
 });
 it('keeps point events accessible, limits lanes and routes each item to its own action',()=>{
  const strip=document.body.createDiv(),host=document.body.createDiv(),open=vi.fn();
  const entries=[entry('a',-10,15),entry('b',-5,20,'task'),entry('c',0,1),entry('d',0,null,'task')];
  renderSchedule(strip,host,{entries,zone:'UTC',now,compact:false,empty:false,time:String,open});
  const events=host.querySelectorAll<HTMLButtonElement>('.em-home-event');
  expect(events).toHaveLength(3);
  expect(events[0]!.dataset.state).toBe('current');
  expect(events[1]!.dataset.kind).toBe('task');
  expect(parseFloat(events[2]!.parentElement!.style.getPropertyValue('--width'))).toBeCloseTo(100/240); // 10:00–14:00 UTC
  const more=host.querySelectorAll<HTMLButtonElement>('details button');
  expect(more).toHaveLength(4);expect(host.querySelectorAll('.em-home-agenda button')).toHaveLength(4);
  events[0]!.click();events[1]!.click();more[3]!.click();
  expect(open.mock.calls.map(([e])=>(e as Entry).id)).toEqual(['a','b','d']);
  expect(host.querySelector('.em-home-now')).toBeTruthy();
 });
 it('keeps the axis and distinguishes an empty day from an error',()=>{
  const strip=document.body.createDiv(),host=document.body.createDiv();
  for(const empty of [true,false]){
   renderSchedule(strip,host,{entries:[],zone:'UTC',now,compact:false,empty,time:String,open:vi.fn()});
   expect(strip.childElementCount).toBe(0);
   expect(host.querySelectorAll('.em-home-tick')).toHaveLength(24);
   expect(!!host.querySelector('.em-home-muted')).toBe(empty);
  }
 });
 it('uses the panel budget and unregisters its observers without observing article length',()=>{
  expect([0,95.99,96,178.7,480].map(readerHeight)).toEqual([0,0,96,178,240]);
  const root=document.body.createDiv({cls:'em-home'}),page=root.createDiv({cls:'em-home-page'});
  const top=page.createDiv(),content=page.createDiv();
  content.createDiv({cls:'em-home-article-info'});
  const actions=content.createDiv({cls:'em-home-read-actions'});
  const article=content.createEl('article');
  expect([22,43,59,160].map(n=>previewLines(n,19.5))).toEqual([1,2,3,4]);
  const observe=vi.fn(),disconnect=vi.fn(),changed=vi.fn();
  let resize=()=>{};
  vi.stubGlobal('ResizeObserver',class {constructor(cb:()=>void){resize=cb;}observe=observe;disconnect=disconnect;});
  let height=640;
  Object.defineProperty(page,'clientHeight',{get:()=>height});
  vi.spyOn(actions,'getBoundingClientRect').mockReturnValue({bottom:470} as DOMRect);
  const release=observeArticle(content,true,changed);
  expect(content.style.getPropertyValue('--eh-reader-body-height')).toBe('170px');
  expect(changed).toHaveBeenLastCalledWith(true);
  expect(observe).toHaveBeenCalledWith(top);expect(observe).not.toHaveBeenCalledWith(article);
  height=0;resize();expect(changed).toHaveBeenLastCalledWith(true);
  height=550;resize();expect(changed).toHaveBeenLastCalledWith(false);
  release();expect(disconnect).toHaveBeenCalledTimes(1);
 });
 it('opens the day in OpenTodo or Google and never opens a feed URL or a task reference',()=>{
  const h=homeDefaults();h.todo.baseUrl='https://todo.example';
  const event={id:'1',subscriptionId:'s',uid:'test@google.com',summary:'Test',free:false,allDay:false,
   start:{date:'2026-12-31',time:'10:00'},end:{date:'2026-12-31',time:'11:00'},link:'https://example.org/ref'};
  const e=events({subscriptions:[{id:'s',enabled:true,url:'private'}],events:[event]},null,'','UTC').items[0]!;
  expect(e.google).toBe(true);
  expect(calendarDestination(h,now,'UTC',false)).toBe('https://todo.example/day/2026-12-31');
  expect(calendarDestination(h,now,'UTC',false,e)).toBe('https://calendar.google.com/calendar/u/0/r/day/2026/12/31');
  const htmlLink='https://calendar.google.com/calendar/event?eid=ABC';
  expect(calendarDestination(h,now,'UTC',false,{htmlLink})).toBe(htmlLink);
  for(const value of ['javascript:1','https://calendar.google.com.example/calendar/event?eid=ABC','https://calendar.google.com/calendar/ical/private/basic.ics'])expect(googleEventLink(value)).toBeUndefined();
  h.schedule.calendarUrlDesktop='https://calendar.example/{date}';
  expect(calendarDestination(h,now,'UTC',true,e)).toBe('https://calendar.example/2026-12-31');
  h.schedule.calendarUrlMobile=googleDay;
  expect(calendarDestination(h,now,'UTC',true)).toContain('calendar.google.com');
 });
 it('keeps event states and complete timing labels even if a narrow block hides the second line',()=>{
  const strip=document.body.createDiv(),host=document.body.createDiv();
  renderSchedule(strip,host,{entries:[entry('a',-3,1),entry('b',-1,2),entry('c',1,5)],zone:'UTC',now,compact:false,empty:false,time:ms=>new Date(ms).toISOString().slice(11,16),open:vi.fn()});
  const blocks=Array.from(host.querySelectorAll<HTMLElement>('.em-home-event'));
  expect(blocks.map(el=>el.dataset.state)).toEqual(['past','current','future']);
  expect(blocks[1]!.querySelector('.em-home-period')?.textContent).toBe('11:59 – 12:01');
  expect(blocks[1]!.getAttribute('aria-label')).toContain('11:59 – 12:01');
 });
 it('shortens only through a matching separate source and caches the result',async()=>{
  const names=new SourceNames(),signal=new AbortController().signal;
  const load=vi.fn(async()=>({sources:[{id:'one',name:'A-B',title:'Longer name'}]}));
  const rows=[{sourceId:'one',source:'Folder / A-B'},{sourceId:'two',source:'Other - Name'}];
  await names.shorten(rows,load,signal);await names.shorten(rows,load,signal);
  expect(rows.map(r=>r.source)).toEqual(['A-B','Other - Name']);expect(load).toHaveBeenCalledTimes(1);
 });
});
