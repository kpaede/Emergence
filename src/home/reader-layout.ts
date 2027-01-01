/** Remaining space in the leaf, independent of the length or scroll position of the article. */
export function readerHeight(available:number){
 return available<96?0:Math.min(240,Math.floor(available));
}

export function previewLines(available:number,lineHeight:number){
 // In a naturally scrolling page the article may start below the fold.
 if(available<=0||!lineHeight)return 4;
 return Math.min(4,Math.max(1,Math.floor(available/lineHeight)));
}

export function observeArticle(content:HTMLElement,full:boolean,change:(full:boolean)=>void){
 const root=content.closest<HTMLElement>('.em-home');
 const page=root?.querySelector<HTMLElement>('.em-home-page');
 const info=content.querySelector<HTMLElement>('.em-home-article-info');
 const actions=content.querySelector<HTMLElement>('.em-home-read-actions');
 if(!root||!page||!info||!actions||typeof ResizeObserver==='undefined'){
  change(full&&!root);
  return ()=>{};
 }
 const win=root.ownerDocument.defaultView!;
 const measure=()=>{
  if(!page.clientHeight)return; // A hidden leaf has no usable size. Keep its reading position.
  const edge=page.getBoundingClientRect().top+page.clientTop+page.clientHeight;
  const top=actions.getBoundingClientRect().bottom+page.scrollTop;
  const gap=parseFloat(win.getComputedStyle(content).rowGap)||0;
  const padding=parseFloat(win.getComputedStyle(page).paddingBottom)||0;
  const available=edge-top-padding-gap;
  const height=full?readerHeight(available):0;
  const article=content.querySelector('article');
  const line=article?parseFloat(win.getComputedStyle(article).lineHeight):0;
  const lines=previewLines(available,line);
  content.style.setProperty('--eh-preview-lines',String(lines));
  content.style.setProperty('--eh-reader-body-height',height+'px');
  change(height>0);
 };
 const observer=new ResizeObserver(measure);
 const header=content.closest('section')?.querySelector('.em-home-header');
 for(const el of [root,page,header,info,actions,...Array.from(page.children).slice(0,-1)])if(el)observer.observe(el);
 measure();
 return ()=>observer.disconnect();
}
