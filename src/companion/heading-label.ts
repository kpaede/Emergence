import {parser,type MarkdownConfig} from '@lezer/markdown';

const wikiLinks:MarkdownConfig={
 defineNodes:['WikiLink','HeadingLink','HeadingLinkLabel'],
 parseInline:[{name:'WikiLink',before:'Link',parse(context,next,pos){
  const start=pos-context.offset,text=context.text;if(next!==91||text[start+1]!=='[')return -1;
  for(let end=start+2;end<text.length-1;end++){
   if(text[end]==='\\'){end++;continue;}
   if(text[end]===']'&&text[end+1]===']')return context.addElement(context.elt('WikiLink',pos,context.offset+end+2));
  }
  return -1;
 }},{name:'HeadingLink',before:'Link',parse(context,next,pos){
  if(next!==91)return -1;const start=pos-context.offset,text=context.text;let depth=1,close=-1;
  for(let at=start+1;at<text.length;at++){
   if(text[at]==='\\'){at++;continue;}
   if(text[at]==='`'){let end=at+1;while(text[end]==='`')end++;const ticks=text.slice(at,end),code=text.indexOf(ticks,end);if(code>=0){at=code+ticks.length-1;continue;}}
   if(text[at]==='[')depth++;else if(text[at]===']'&&!--depth){close=at;break;}
  }
  if(close<0||text[close+1]!=='(')return -1;depth=1;let quote='',angle=false;
  for(let at=close+2;at<text.length;at++){
   const char=text[at]!;if(char==='\\'){at++;continue;}
   if(quote){if(char===quote)quote='';continue;}
   if(angle){if(char==='>')angle=false;continue;}
   if(char==='<'){angle=true;continue;}if((char==='"'||char==="'")&&/\s/u.test(text[at-1]??'')){quote=char;continue;}
   if(char==='(')depth++;else if(char===')'&&!--depth){
    // Let the Markdown parser validate the destination without unresolved nested labels.
    const candidate='label [text]'+text.slice(close+1,at+1),link=parser.parse(candidate).topNode.getChild('Paragraph')?.getChild('Link');
    if(link?.to!==candidate.length)return -1;
    const from=context.offset+start+1,to=context.offset+close,label=context.elt('HeadingLinkLabel',from,to,context.parser.parseInline(text.slice(start+1,close),from));
    return context.addElement(context.elt('HeadingLink',pos,context.offset+at+1,[label]));
   }
  }
  return -1;
 }}],
};
const markdown=parser.configure(wikiLinks);

/** Display text only. Source titles remain unchanged for navigation and reconciliation. */
export function headingLabel(title:string):string{
 // A paragraph prefix keeps a title such as "[label]: text" in inline context.
 const prefix='title ',text=prefix+title,edits:{from:number;to:number;text:string}[]=[];
 markdown.parse(text).iterate({enter(node){
  if(node.name==='WikiLink'){
   const inner=text.slice(node.from+2,node.to-2);let alias=-1;
   for(let at=0;at<inner.length;at++){if(inner[at]==='\\'){at++;continue;}if(inner[at]==='|'){alias=at;break;}}
   const label=alias>=0?inner.slice(alias+1):inner.split('#').filter(Boolean).join(' > ');
   edits.push({from:node.from,to:node.to,text:label});return false;
  }
  if(node.name==='HeadingLink'){
   const label=node.node.getChild('HeadingLinkLabel')!;edits.push({from:node.from,to:label.from,text:''},{from:label.to,to:node.to,text:''});
  }
  if(node.name==='Autolink')edits.push({from:node.from,to:node.from+1,text:''},{from:node.to-1,to:node.to,text:''});
  if(['EmphasisMark','CodeMark','StrikethroughMark'].includes(node.name))edits.push({from:node.from,to:node.to,text:''});
  if(node.name==='Escape')edits.push({from:node.from,to:node.from+1,text:''});
  return true;
 }});
 let result='',at=prefix.length;for(const edit of edits.sort((a,b)=>a.from-b.from||b.to-a.to)){if(edit.from<at)continue;result+=text.slice(at,edit.from)+edit.text;at=edit.to;}return result+text.slice(at);
}
