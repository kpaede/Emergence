// @vitest-environment jsdom
import {beforeEach,afterEach,describe,it,expect,vi} from 'vitest';
import type {App} from 'obsidian';
import {installDomHelpers} from './helpers/dom';
import {articleContent} from '../src/home/article';
import {Reader,articleText} from '../src/home/reader';
import {homeDefaults} from '../src/home/model';
import {readerRequest} from '../src/home/api';

vi.mock('obsidian',async(importOriginal)=>({...await importOriginal<object>(),Modal:class {},sanitizeHTMLToDom:(html:string)=>{
 const doc=new DOMParser().parseFromString(html,'text/html'),fragment=new DocumentFragment();
 fragment.append(...doc.body.childNodes);return fragment;
}}));
const fixture=(id:number)=>({id,title:'Item '+id,source:'Feed',read:false});
const page=(...ids:number[])=>({items:ids.map(fixture),order:'newest',upTo:100});
const detail=(id:number)=>({item:{...fixture(id),content:'Text '+id}});
const json=(data:unknown,status=200)=>({status,ok:status<300,text:async()=>JSON.stringify(data)});
const app={secretStorage:{getSecret:()=>['otr','fixture'].join('_')}} as unknown as App;
function setup(){
 const h=homeDefaults();
 Object.assign(h.read,{enabled:true,mode:'reader',baseUrl:'https://read.invalid',secretId:'read',folderId:'News',sourceId:'one'});
 const fetch=vi.fn<(url:string,options:RequestInit)=>Promise<ReturnType<typeof json>>>();
 vi.stubGlobal('fetch',fetch);
 const host=document.body.createDiv(),open=vi.fn(),reader=new Reader(app,h,host,open);
 const advance=()=>host.querySelector<HTMLButtonElement>('.em-home-mark')!.click();
 return {reader,host,fetch,advance,h,open};
}

describe('Home reader',()=>{
 beforeEach(()=>{installDomHelpers();document.body.empty();});
 afterEach(()=>vi.unstubAllGlobals());
 it('prefetches without changing status and progresses along the original filtered list only on explicit button activation',async()=>{
  const {reader,host,fetch,advance}=setup();
  fetch.mockResolvedValueOnce(json(page(4,3))).mockResolvedValueOnce(json(detail(4)))
   .mockResolvedValueOnce(json(null,204)).mockResolvedValueOnce(json(detail(3)));
  reader.refresh();
  await vi.waitFor(()=>expect(host.querySelector('article')?.textContent).toBe('Text 4'));
  const [list,item]=fetch.mock.calls;
  const params=new URL(list![0]).searchParams;
  expect([params.get('source'),params.get('folder'),params.get('order'),params.get('show')]).toEqual(['one','News','newest','unread']);
  expect(item![1]).toMatchObject({method:'GET',headers:{Purpose:'prefetch'}});
  reader.refresh();
  const article=host.querySelector('article')!,action=host.querySelector('.em-home-mark')!;
  expect(action.parentElement?.nextElementSibling).toBe(article);
  expect(action.parentElement?.previousElementSibling?.classList.contains('em-home-article-info')).toBe(true);
  expect(host.querySelector('kbd,[aria-keyshortcuts]')).toBeNull();
  for(const target of [article,action,document.body])target.dispatchEvent(new KeyboardEvent('keydown',{key:'n',bubbles:true}));
  article.scrollTop=300;
  expect(fetch).toHaveBeenCalledTimes(2);
  advance();advance();
  await vi.waitFor(()=>expect(host.querySelector('article')?.textContent).toBe('Text 3'));
  expect(fetch).toHaveBeenCalledTimes(4);
  expect(fetch.mock.calls[2]).toEqual(['https://read.invalid/api/v1/items/4',expect.objectContaining({method:'PATCH',body:'{"state":"read"}',credentials:'omit',redirect:'error'})]);
  expect(fetch.mock.calls[3]![0]).toBe('https://read.invalid/api/v1/items/3');
  expect(document.activeElement).toBe(host.querySelector('article'));
  expect(host.querySelector('article')?.scrollTop).toBe(0);
 });
 it('keeps the article if the server did not confirm the write and does not advance on a double click',async()=>{
  const {reader,host,fetch}=setup();
  fetch.mockResolvedValueOnce(json(page(4,3))).mockResolvedValueOnce(json(detail(4))).mockResolvedValueOnce(json({},403));
  reader.refresh();
  await vi.waitFor(()=>expect(host.querySelector('article')).toBeTruthy());
  const button=host.querySelector<HTMLButtonElement>('.em-home-mark')!;
  button.click();button.click();
  await vi.waitFor(()=>expect(button.disabled).toBe(false));
  expect(host.querySelector('article')?.textContent).toBe('Text 4');
  expect(fetch).toHaveBeenCalledTimes(3);
  expect(host.textContent).toContain('nicht bestätigt');
 });
 it('retries only the next fetch after success and keeps the last article on screen',async()=>{
  const {reader,host,fetch,advance}=setup();
  fetch.mockResolvedValueOnce(json(page(4,3))).mockResolvedValueOnce(json(detail(4))).mockResolvedValueOnce(json(null,204))
   .mockResolvedValueOnce(json({},500)).mockResolvedValueOnce(json(detail(3))).mockResolvedValueOnce(json(null,204));
  reader.refresh();await vi.waitFor(()=>expect(host.querySelector('article')).toBeTruthy());
  const first=host.querySelector('article')!;first.scrollTop=147;
  advance();await vi.waitFor(()=>expect(host.querySelector('[role=status] button')).toBeTruthy());
  expect(host.querySelector('article')).toBe(first);expect(first.scrollTop).toBe(147);
  advance();host.querySelector<HTMLButtonElement>('[role=status] button')!.click();
  await vi.waitFor(()=>expect(host.querySelector('article')?.textContent).toBe('Text 3'));
  advance();await vi.waitFor(()=>expect(host.textContent).toContain('Ende der Liste'));
  advance();expect(fetch.mock.calls.filter(([,opt])=>opt.method==='PATCH')).toHaveLength(2);
  expect(host.querySelector('article')?.textContent).toBe('Text 3');
 });
 it('keeps the last article if another client has read the remaining item',async()=>{
  const {reader,host,fetch,advance}=setup();
  fetch.mockResolvedValueOnce(json(page(4,3))).mockResolvedValueOnce(json(detail(4)))
   .mockResolvedValueOnce(json(null,204)).mockResolvedValueOnce(json({item:{...fixture(3),read:true}}));
  reader.refresh();await vi.waitFor(()=>expect(host.querySelector('article')).toBeTruthy());
  const first=host.querySelector('article')!;
  advance();await vi.waitFor(()=>expect(host.textContent).toContain('Ende der Liste'));
  expect(host.querySelector('article')).toBe(first);
  expect(host.querySelector<HTMLButtonElement>('.em-home-mark')?.disabled).toBe(true);
  expect(fetch.mock.calls.filter(([,opt])=>opt.method==='PATCH')).toHaveLength(1);
  reader.destroy();
 });
 it('manually refreshes same-ID content without replacing identical articles or marking them read',async()=>{
  const {reader,host,fetch}=setup();
  fetch.mockResolvedValueOnce(json(page(4))).mockResolvedValueOnce(json(detail(4)))
   .mockResolvedValueOnce(json(page(4))).mockResolvedValueOnce(json(detail(4)))
   .mockResolvedValueOnce(json(page(4))).mockResolvedValueOnce(json({item:{...fixture(4),content:'Revised text'}}));
  reader.refresh();
  await vi.waitFor(()=>expect(host.querySelector('article')?.textContent).toBe('Text 4'));
  const old=host.querySelector('article')!;old.scrollTop=33;
  reader.refresh(true);
  await vi.waitFor(()=>expect(fetch).toHaveBeenCalledTimes(4));
  expect(host.querySelector('article')).toBe(old);expect(old.scrollTop).toBe(33);
  reader.refresh(true);
  await vi.waitFor(()=>expect(host.querySelector('article')?.textContent).toBe('Revised text'));
  expect(fetch.mock.calls.every(([,options])=>options.method==='GET')).toBe(true);
  reader.destroy();
 });
 it('never sends a status change in list mode or to an invalid target',()=>{
  const {h,fetch}=setup(),signal=new AbortController().signal;
  for(const id of ['../3','-1','a','0','1?x=y'])expect(()=>readerRequest(app,h,id,signal,'markRead')).toThrow();
  h.read.mode='list';expect(()=>readerRequest(app,h,'1',signal,'markRead')).toThrow();
  expect(fetch).not.toHaveBeenCalled();
 });
 it('uses only inert text with paragraph breaks',()=>{
  expect(articleText('<p>First &amp; second</p><p>Third</p><script>hidden</script><img src="https://invalid.test">')).toBe('First & second\nThird');
 });
 it('previews inert text and opens the original item independently of the read action',async()=>{
  const {h,reader,host,open,fetch,advance}=setup();h.read.mode='preview';
  fetch.mockResolvedValueOnce(json(page(4,3))).mockResolvedValueOnce(json(detail(4)))
   .mockResolvedValueOnce(json(null,204)).mockResolvedValueOnce(json(detail(3)));
  reader.refresh();await vi.waitFor(()=>expect(host.querySelector('article')).toBeTruthy());
  const link=host.querySelector<HTMLButtonElement>('.em-home-original')!;
  expect(link.parentElement?.nextElementSibling).toBe(host.querySelector('article'));
  expect(link.previousElementSibling).toBe(host.querySelector('.em-home-mark'));
  expect(link.getAttribute('aria-label')).toBeTruthy();
  link.click();expect(open).toHaveBeenCalledWith('4');expect(fetch).toHaveBeenCalledTimes(2);
  advance();await vi.waitFor(()=>expect(host.querySelector('article')?.textContent).toBe('Text 3'));
  expect(fetch.mock.calls.filter(([,opt])=>opt.method==='PATCH')).toHaveLength(1);
 });
 it('retains semantic text and safe HTTP links without adopting remote styling or embedded content',()=>{
  const content=articleContent('<p class="external"><b>Body</b><a href="https://example.org" onclick="bad()">Open</a><a href="javascript:bad()">X</a><img src="https://example.org/i"><iframe></iframe></p>');
  expect(content.querySelector('p b')?.textContent).toBe('Body');
  expect(content.querySelectorAll('a')).toHaveLength(1);
  expect(content.querySelector('a')?.rel).toBe('noopener noreferrer');
  expect(content.querySelector('img,iframe,[onclick],[class]')).toBeNull();
 });
});
