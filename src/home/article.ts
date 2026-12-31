import {sanitizeHTMLToDom} from 'obsidian';

// Feed markup is never attached directly. Preserve text, simple structure and safe links.
// No image requests, embedded players, styles, remote attributes or vault Markdown.
export function articleText(value:string){
 if(!/[<&]/u.test(value))return value;
 const fragment=sanitizeHTMLToDom(value);
 fragment.querySelectorAll('style,script,svg,iframe,object,form,template').forEach(el=>el.remove());
 fragment.querySelectorAll('p,br,li,blockquote,pre,div,h1,h2,h3,h4,h5,h6,tr').forEach(el=>el.after('\n'));
 return (fragment.textContent??'').replace(/\n{3,}/gu,'\n\n').trim();
}

const allowed=new Set('p br strong em i b a ol ul li blockquote pre code h1 h2 h3 h4 h5 h6'.split(' '));
export function articleContent(value:string){
 const fragment=sanitizeHTMLToDom(value);
 for(const el of Array.from(fragment.querySelectorAll('*'))){
  const tag=el.localName;
  if(['script','style','svg','iframe','object','form','template','math'].includes(tag)){el.remove();continue;}
  if(tag==='img'){el.replaceWith(el.getAttribute('alt')??'');continue;}
  if(!allowed.has(tag)){el.replaceWith(...Array.from(el.childNodes),' ');continue;}
  const href=el.getAttribute('href');
  for(const name of el.getAttributeNames())el.removeAttribute(name);
  if(tag==='a'){
   let url:URL|undefined;
   try{if(href)url=new URL(href);}catch{/* Unusable link retains its label. */}
   if(!url||!['https:','http:'].includes(url.protocol)||url.username||url.password){
    el.replaceWith(...Array.from(el.childNodes));continue;
   }
   el.setAttribute('href',url.href);el.setAttribute('target','_blank');el.setAttribute('rel','noopener noreferrer');
  }
 }
 return fragment;
}
