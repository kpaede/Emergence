// @vitest-environment jsdom
import {beforeEach,afterEach,describe,it,expect,vi} from 'vitest';
import type {App} from 'obsidian';
import {installDomHelpers} from './helpers/dom';
import {homeDefaults} from '../src/home/model';
import {Widgets} from '../src/home/widgets';

vi.mock('obsidian',async(importOriginal)=>({...await importOriginal<object>(),Modal:class {},Component:class {
 private dispose:Array<()=>void>=[];
 register(callback:()=>void){this.dispose.push(callback);}
 unload(){this.dispose.forEach(fn=>fn());}
}}));
const app={secretStorage:{getSecret:(name:string)=>[name,'fixture'].join('_')}} as unknown as App;
describe('Home refresh stability',()=>{
 beforeEach(()=>{
  installDomHelpers();document.body.empty();
  Object.defineProperties(HTMLElement.prototype,{
   setCssProps:{configurable:true,value(this:HTMLElement,props:Record<string,string>){
    for(const [key,value] of Object.entries(props))this.style.setProperty(key,value);
   }},
   toggleClass:{configurable:true,value(this:HTMLElement,cls:string,on:boolean){this.classList.toggle(cls,on);}}
  });
 });
 afterEach(()=>{vi.unstubAllGlobals();vi.restoreAllMocks();});
 it.each(['reader','preview','list'] as const)('keeps content and focus between delayed %s responses',async mode=>{
  const h=homeDefaults();
  Object.assign(h.read,{enabled:true,mode,baseUrl:'https://read.invalid',secretId:'otr'});
  Object.assign(h.todo,{enabled:true,list:'project:a',baseUrl:'https://tasks.invalid',secretId:'ot'});
  const top=document.body.createDiv(),tasks=document.body.createDiv(),read=document.body.createDiv();
  const widget=new Widgets(app,h,top,tasks,read,vi.fn());
  let pending=false,title='Test task';
  const releases:Array<()=>void>=[];
  const fetch=vi.fn(async(url:string)=>{
   const path=new URL(url).pathname.split('/').pop()!;
   if(pending)await new Promise<void>(resolve=>releases.push(resolve));
   const item={id:1,title:'Example',source:'Journal',read:false,content:'Demo'};
   const data:Record<string,unknown>={
    projects:{projects:[{id:'a',name:'Project'}]},workspaces:{workspaces:[{id:'w',name:'Work'}]},
    tasks:{tasks:[{id:'1',title,project_id:'a'}]},
    events:{subscriptions:[{id:'a',workspaceId:'w',enabled:true}],events:[]},
    items:{items:[item],order:'newest',upTo:1},'1':{item}
   };
   return {ok:true,status:200,text:async()=>JSON.stringify(data[path])};
  });
  vi.stubGlobal('fetch',fetch);
  try{
   widget.visible(true);
   const get=(host:HTMLElement,selector:string)=>host.querySelector<HTMLElement>(selector);
   await vi.waitFor(()=>{
    expect(get(tasks,'.em-home-item')?.textContent).toBe(title);
    expect(get(read,'.em-home-item')?.textContent).toBe('Example');
    expect(get(top,'[role=status]')?.textContent).toBe('');
   });
   const task=get(tasks,'.em-home-item')!,article=get(read,'.em-home-item'),filter=get(tasks,'.em-home-muted');
   task.focus();
   const original=document.body.textContent;
   const check=()=>{
    expect(document.body.textContent).toBe(original);
    expect(document.activeElement).toBe(task);
    expect(get(tasks,'.em-home-muted')).toBe(filter);
    expect(get(read,'.em-home-item')).toBe(article);
   };
   pending=true;widget.refresh(true);check();
   while(releases.length){
    releases.shift()!();await new Promise(resolve=>window.setTimeout(resolve,0));check();
   }
   expect(fetch.mock.calls.filter(([url])=>url.includes('/tasks?'))).toHaveLength(2);
   pending=false;title='Revised task';widget.refresh();
   await vi.waitFor(()=>expect(get(tasks,'.em-home-item')?.textContent).toBe(title));
  }finally{widget.visible(false);}
 });
});
