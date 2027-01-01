import {parser} from '@lezer/markdown';
import type {Text} from '@codemirror/state';
import type {NavigationHeading} from './model';

interface CalloutHeading extends NavigationHeading {block:number;endLine:number}

/** Keep callouts out of storage and reconciliation. The outline may come from
 * CodeMirror, metadata or a fallback parser, each reporting different titles. */
function readCallouts(text:string):CalloutHeading[]{
 if(!/>[ \t]*\[!/u.test(text))return [];
 const yaml=/^(?:\uFEFF)?---[ \t]*\r?\n[\s\S]*?^(?:---|\.\.\.)[ \t]*(?:\r?\n|$)/mu.exec(text);
 const start=yaml?.index===0?yaml[0].length:0;
 const found:CalloutHeading[]=[],ends=new Map<number,number>();
 let line=0,from=0;
 parser.parse(text.slice(start)).iterate({enter(node){
  const match=/^(ATX|Setext)Heading([1-6])$/u.exec(node.name);
  if(!match)return;
  let parent=node.node.parent;
  while(parent){
   if(parent.name==='Blockquote'&&/^>[ \t]*\[![^\]\r\n]+\]/u.test(text.slice(start+parent.from,start+parent.to)))break;
   parent=parent.parent;
  }
  if(!parent)return;
  const offset=start+node.from;
  while(from<offset){
   const next=text.indexOf('\n',from);
   if(next<0||next>=offset)break;
   from=next+1;line++;
  }
  const raw=text.slice(offset,start+node.to);
  const title=match[1]==='ATX'?raw.replace(/^#{1,6}/u,'').replace(/[ \t]+#+[ \t]*$/u,'').trim():
   raw.split(/\r?\n/u).slice(0,-1).map(s=>s.replace(/^(?:[ \t]*>[ \t]*)+/u,'').trim()).join(' ');
  let endLine=ends.get(parent.from);
  if(endLine===undefined){
   endLine=line+(text.slice(from,start+parent.to).match(/\n/gu)?.length??0);
   ends.set(parent.from,endLine);
  }
  found.push({key:'callout-'+from,endLine,kind:'excluded',title,from,line,level:Number(match[2]),parent:-1,body:'',block:parent.from});
 }});
 return found;
}

/** One cached parse per source revision. Callout nesting ends with the quote,
 * even when a quoted H1 is followed by a normal H2. */
export class CalloutOutline {
 private source?:string|Text;
 private found:CalloutHeading[]=[];
 private last?:{input:NavigationHeading[];show:boolean;result:NavigationHeading[]};
 project(headings:NavigationHeading[],source:string|Text|undefined,show:boolean):NavigationHeading[]{
  if(source!==this.source){
   this.found=source===undefined?[]:readCallouts(source.toString());
   this.source=source;this.last=undefined;
  }
  if(!this.found.length)return headings;
  if(this.last?.input===headings&&this.last.show===show)return this.last.result;
  const originals=new Map(headings.filter(h=>h.kind!=='marker').map(h=>[h.line,h]));
  const quoted=new Set(this.found.map(h=>h.line));
  const result:NavigationHeading[]=[],stack:number[]=[],local:number[]=[];
  let index=0,block=-1;
  const addCallouts=(before:number)=>{
   while(index<this.found.length&&this.found[index]!.line<=before){
    const h=this.found[index++]!;
    if(!show)continue;
    if(block!==h.block){block=h.block;local.length=0;}
    while(local.length&&result[local.at(-1)!]!.level>=h.level)local.pop();
    const original=originals.get(h.line);
    const parent=local.at(-1)??stack.at(-1)??-1;
    local.push(result.length);
    result.push({...(original??h),title:h.title,level:h.level,parent,calloutEnd:h.endLine});
   }
  };
  for(const heading of headings){
   addCallouts(heading.line);
   if(heading.kind==='marker'){result.push({...heading,parent:stack.at(-1)??-1});continue;}
   if(quoted.has(heading.line))continue;
   while(stack.length&&result[stack.at(-1)!]!.level>=heading.level)stack.pop();
   result.push({...heading,parent:stack.at(-1)??-1});stack.push(result.length-1);
  }
  addCallouts(Infinity);
  this.last={input:headings,show,result};
  return result;
 }
}
