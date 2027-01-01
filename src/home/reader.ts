import {SourceNames} from './source-names';
import type {App} from 'obsidian';
import {articleContent,articleText} from './article';
import {iconAction} from './controls';
import {observeArticle} from './reader-layout';
export {articleText} from './article';
import {t} from '../i18n';
import {button} from '../ui/helpers';
import {articles,client,failure,HttpError,readerRequest} from './api';
import type {HomeSettings} from './model';
import {check,record} from './schedule';

type Article=ReturnType<typeof articles>[number];
export function articleBody(data:unknown,id:string){
 check(record(data)&&record(data.item)&&data.item.id===Number(id)&&data.item.read===false);
 const {content,summary,page}=data.item;
 const full=typeof content==='string'&&content.trim();
 return {text:full||(typeof summary==='string'?summary:''),excerpt:!full||page==='wanted'||page==='demo'};
}
type Page={items:Article[];next:string};
export function articlePage(data:unknown):Page{
 check(record(data));
 const items=articles(data);
 return {items,next:typeof data.next==='string'?data.next:''};
}
export class Reader {
 private names=new SourceNames();
 private detach?:()=>void;
 destroy(){this.detach?.();this.stop();}
 private pending?:AbortController;
 private current?:Article;
 private body?:ReturnType<typeof articleBody>;
 private page:Page={items:[],next:''};
 private marked=false;
 private retryAt=0;
 private writing=false;
 private notice:HTMLElement;
 private content:HTMLElement;
 constructor(private app:App,private h:HomeSettings,host:HTMLElement,private open:(id:string)=>void){
  host.addClass('em-home-reader');
  this.content=host.createDiv({cls:'em-home-reading'});
  this.notice=host.createDiv({cls:'em-home-muted',attr:{role:'status'}});
 }
 stop(){
  if(!this.pending)return;
  this.pending.abort();this.pending=undefined;
  if(this.writing)this.notice.setText(t('home.unconfirmed'));
  else if(this.marked){
   this.notice.setText(t('home.confirmed'));
   button(this.notice,t('home.refresh'),()=>{void this.run('resume');});
  }else this.notice.empty();
  const control=this.content.querySelector<HTMLButtonElement>('.em-home-mark');
  if(control&&!this.marked)control.disabled=false;
  this.writing=false;
 }
 refresh(force=false){
  if(this.pending||this.current&&!force||Date.now()<this.retryAt)return;
  void this.run(force?'reload':'resume');
 }
 private endOfList(page:Page,keepCurrent:boolean){
  this.page=page;
  if(keepCurrent){
   this.notice.setText(t('home.lastRead'));
   button(this.notice,t('home.refresh'),()=>this.refresh(true));return;
  }
  this.current=undefined;this.body=undefined;this.marked=false;
  this.detach?.();this.detach=undefined;this.content.empty();this.notice.setText(t('home.noArticles'));
 }
 private async run(action:'mark'|'reload'|'resume',article?:Article){
  if(this.pending||action==='mark'&&(!article||article!==this.current||this.marked))return;
  if(this.retryAt>Date.now())return;
  const request=this.pending=new AbortController();
  const timer=window.setTimeout(()=>request.abort(),15000);
  const {signal}=request;
  this.writing=action==='mark';
  if(this.writing)this.notice.setText(t('home.marking'));
  else if(!this.current&&!this.notice.hasChildNodes())this.notice.setText(t('home.loading'));
  const control=this.content.querySelector<HTMLButtonElement>('.em-home-mark');
  if(control)control.disabled=true;
  try{
   if(action==='mark'&&article){
    await readerRequest(this.app,this.h,article.id,signal,'markRead');
    if(this.pending!==request)return;
    this.writing=false;this.marked=true;
    this.page.items.shift();
    this.notice.setText(t('home.marked'));
   }
   const {folderId,sourceId}=this.h.read;
   const get=client(this.app,this.h,'read',signal);
   // Keep the original reading order even when newer articles arrive.
   let page=action==='reload'?{items:[],next:''}:this.page;
   for(let attempt=0;attempt<50;attempt++){
    if(!page.items.length){
     if(this.marked&&action!=='reload'&&!page.next)return this.endOfList(page,true);
     const data=await get('items',{show:'unread',order:'newest',limit:'20',folder:folderId,source:sourceId,before:page.next});
     if(this.pending!==request)return;
     page=articlePage(data);
     await this.names.shorten(page.items,lookup=>client(this.app,this.h,'read',lookup)('sources'),signal);
     if(this.pending!==request)return;
    }
    const first=page.items[0];
    if(!first){
     if(page.next)continue;
     return this.endOfList(page,this.marked&&action!=='reload');
    }
    const data=await readerRequest(this.app,this.h,first.id,signal,'prefetch');
    if(this.pending!==request)return;
    if(record(data)&&record(data.item)&&data.item.id===Number(first.id)&&data.item.read===true){
     page.items.shift();
     if(!page.items.length&&!page.next)return this.endOfList(page,this.marked&&action!=='reload');
     continue;
    }
    const body=articleBody(data,first.id);
    this.page=page;
    if(!this.marked&&first.id===this.current?.id&&first.title===this.current.title&&first.source===this.current.source&&
     body.text===this.body?.text&&body.excerpt===this.body.excerpt){
     this.notice.empty();return;
    }
    this.current=first;this.body=body;this.marked=false;
    this.show(first,body.text,body.excerpt,action==='mark');return;
   }
   throw new Error('schema');
  }catch(error){
   if(this.pending!==request)return;
   if(error instanceof HttpError&&error.status===429)this.retryAt=Date.now()+120000;
   const prefix=this.writing?t('home.unconfirmed'):this.marked?t('home.confirmed'):'';
   this.notice.setText([...new Set([prefix,failure(error)].filter(Boolean))].join(' '));
   button(this.notice,t('home.refresh'),()=>{void this.run(this.marked?'resume':'reload');});
  }finally{
   window.clearTimeout(timer);
   if(this.pending===request){this.pending=undefined;this.writing=false;}
   if(!this.pending&&control&&!this.marked)control.disabled=false;
  }
 }
 private show(first:Article,text:string,excerpt:boolean,focus:boolean){
  this.detach?.();this.content.empty();this.notice.empty();
  const info=this.content.createDiv({cls:'em-home-article-info'});
  const title=button(info,first.title,()=>this.open(first.id));
  title.addClass('em-home-item','em-home-heading');title.title=first.title;
  const source=info.createDiv({cls:'em-home-muted em-home-source',text:first.source});
  source.title=first.source;
  const actions=this.content.createDiv({cls:'em-home-read-actions'});
  const next=button(actions,t('home.markNext'),()=>{void this.run('mark',first);});
  next.addClass('em-home-mark');
  const original=iconAction(actions,'external-link',t('home.readOriginal'),()=>this.open(first.id));
  original.addClass('em-home-original');
  const article=this.content.createEl('article',{cls:'em-home-article',attr:{tabindex:'0','aria-label':first.title}});
  const plain=articleText(text);
  const preview=plain.trim().replace(/\s+/gu,' ')||t('home.noText');
  let previous:boolean|undefined,scroll=0;
  this.detach=observeArticle(this.content,this.h.read.mode==='reader',full=>{
   if(previous===full)return;
   if(previous)scroll=article.scrollTop;
   previous=full;
   this.content.classList.toggle('is-full',full);
   article.tabIndex=full?0:-1;
   if(full){
    if(plain&&text.includes('<'))article.replaceChildren(articleContent(text));
    else article.setText(plain||t('home.noText'));
   }else{
    article.setText(preview);
   }
   article.scrollTop=full?scroll:0;
  });
  if(excerpt)original.title=t('home.excerpt');
  if(focus)(previous?article:next).focus({preventScroll:true});
 }
}
