import type {Text} from '@codemirror/state';
import {parser,TaskList,type MarkdownConfig} from '@lezer/markdown';
import type {NavigationHeading} from './model';

const math:MarkdownConfig={defineNodes:[{name:'BlockMath',block:true}],parseBlock:[{
 name:'BlockMath',before:'FencedCode',parse(context,line){
  const text=line.text.slice(line.pos);if(!text.startsWith('$$')||line.indent>=line.baseIndent+4)return false;
  const from=context.lineStart+line.pos;
  if(text.slice(2).includes('$$'))context.nextLine();else while(context.nextLine())if(line.text.slice(line.pos).includes('$$')){context.nextLine();break;}
  context.addElement(context.elt('BlockMath',from,context.prevLineEnd()));return true;
 },
}]};
const markdown=parser.configure([TaskList,math]);

function sourceCheckboxes(source:string):NavigationHeading[]{
 if(!/\[[ xX]\]/u.test(source))return [];
 const opening=/^(?:\uFEFF)?---[ \t]*\r?\n/u.exec(source),closing=opening?/^(?:---|\.\.\.)[ \t]*\r?(?:\n|$)/mu.exec(source.slice(opening[0].length)):undefined;
 const frontmatter=opening?closing?opening[0].length+closing.index+closing[0].length:source.length:0;
 const tasks:NavigationHeading[]=[];let line=0,lineStart=0;
 // Parse after YAML so its contents cannot change Markdown block context.
 markdown.parse(source.slice(frontmatter)).iterate({enter(node){
  // Obsidian also renders a checkbox when its list item has no label yet.
  if(node.name!=='TaskMarker'&&!(node.name==='Paragraph'&&node.node.parent?.name==='ListItem'&&/^\[[ xX]\][ \t]*$/u.test(source.slice(frontmatter+node.from,frontmatter+node.to))))return;
  const from=frontmatter+node.from;
  while(lineStart<from){const end=source.indexOf('\n',lineStart);if(end<0||end>=from)break;line++;lineStart=end+1;}
  const end=source.indexOf('\n',from),title=source.slice(from+3,end<0?source.length:end).trim();
  tasks.push({key:'task-'+from,kind:'marker',checked:/[xX]/u.test(source.slice(from,from+3)),title,from:lineStart,line,parent:-1,level:1,body:''});
 }});
 return tasks;
}

/** Cache one source snapshot; editing companion notes never reparses the main text. */
export class CheckboxMarkerCache {
 private source?:string|Text;private text?:string;private tasks:NavigationHeading[]=[];
 get(source:string|Text):readonly NavigationHeading[]{
  if(this.source!==source){const text=typeof source==='string'?source:source.toString();if(text!==this.text){this.tasks=sourceCheckboxes(text);this.text=text;}this.source=source;}
  return this.tasks;
 }
}

/** Tasks are navigation targets only; they never create companion sections. */
export function checkboxOutline(headings:readonly NavigationHeading[],source:string|Text,cache?:CheckboxMarkerCache):NavigationHeading[]{
 const tasks=cache?cache.get(source):sourceCheckboxes(typeof source==='string'?source:source.toString());
 const result:NavigationHeading[]=[],parents=new Map<number,number>();let task=0,previous=-1;
 for(let index=0;index<headings.length;index++){
  const heading=headings[index]!;
  while(task<tasks.length&&tasks[task]!.from<heading.from){result.push({...tasks[task++]!,parent:previous,level:previous<0?1:result[previous]!.level+1});}
  parents.set(index,result.length);previous=result.length;
  result.push({...heading,parent:parents.get(heading.parent)??-1});
 }
 while(task<tasks.length)result.push({...tasks[task++]!,parent:previous,level:previous<0?1:result[previous]!.level+1});
 return result;
}
