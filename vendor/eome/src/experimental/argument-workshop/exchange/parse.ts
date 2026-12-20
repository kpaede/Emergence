import { t } from '../../../i18n';
import { type Feedback } from '../model';
import { structureKeys } from '../vocabulary';
import { Builder } from './builder';
import { inline, invalid } from './data';
import { addEdge, list } from './edges';
import { type Line, type IncludeFiles, type Data, lex, pcs, dashes, child, fail, relationLine, splitData, reference } from './lex';

function children(b:Builder,rows:Line[],cursor:number,parent:string,undercut?:string,inference=false) {
  const stack=[{indent:0,id:parent}];
  while (cursor<rows.length) {
    const row=rows[cursor],match=child.exec(row.text);
    if (!match) break;
    const {line,indent}=row;
    while (stack.length>1 && stack[stack.length-1].indent>=indent) {
      if (stack.pop()!.indent===indent) break;
    }
    const ancestor=stack[stack.length-1];
    if (!indent) fail(line,t('Indent the relation.', 'Rücke die Relation ein.'));
    const incoming=match[1]==='_'||match[1]==='<_';
    if (inference && stack.length===1 && !incoming) fail(line,'InferenceUndercut');
    const from=stack.length===1 && incoming && undercut ? undercut : ancestor.id;
    const target=b.element(match[2],line);
    addEdge(b,{source:from,target,op:match[1],line});
    stack.push({indent,id:target});
    cursor++;
  }
  return cursor;
}

function normalizeIndents(b:Builder,rows:Line[]) {
  const levels=[0];
  const whitespace=new Set<string>();
  for (const row of rows) {
    if (!child.test(row.text)) { levels.length=1; continue; }
    for (const c of row.space) whitespace.add(c);
    if (row.indent>levels[levels.length-1]) levels.push(row.indent);
    else {
      while (levels[levels.length-1]>row.indent) levels.pop();
      if (row.indent!==levels[levels.length-1]) {
        if (levels.length===1) fail(row.line,'DEDENT');
        b.warn(row.line,'DEDENT');
        row.indent=levels[levels.length-1];
      }
    }
  }
  if (whitespace.size>1) b.warn(rows[0].line,t('Mixed indentation.', 'Gemischte Einrückung.'));
}

function reconstruction(b:Builder,rows:Line[],header?:Line) {
  const arg=header ? b.element(header.text,header.line,true) : b.add('argument',rows[0].line,'');
  const definition=b.def(arg);
  if (definition.kind!=='argument') fail(rows[0].line,'ArgHeader');
  const skip=!!definition.inferences?.length;
  if (skip) b.warn(rows[0].line,t('Later reconstruction ignored.', 'Spätere Rekonstruktion ignoriert.'));
  const labels=new Map<string,string>();
  let premises:string[]=[], pending:{data:Data;spec:string;line:number}|undefined;
  let completed=false;
  for (let i=0;i<rows.length;) {
    const row=rows[i], {line,text}=row;
    const statement=pcs.exec(text);
    if (statement) {
      if (labels.has(statement[1])) fail(line,'PcsLabel · '+statement[1]);
      const id=b.element(statement[2],line);
      if (b.def(id).kind!=='statement') fail(line,'PcsStatement');
      labels.set(statement[1],id);
      completed=!!pending;
      if (pending) {
        if (!skip) {
          const {data,spec,line:at}=pending;
          const step=b.add('inference',at,inline(spec),data);
          const d=b.def(step);
          if (d.premises||d.conclusion) invalid(at,'premises / conclusion');
          d.premises=Array.from(new Set(premises));
          d.conclusion=id;
          (definition.inferences ??= []).push(step);
        }
        pending=undefined;
        premises=[];
      }
      premises.push(id);
      i=children(b,rows,i+1,id,completed?arg:undefined);
      continue;
    }
    if (!premises.length || pending) fail(line,'PcsStatement');
    let body='';
    if (dashes.test(text)) {
      if (rows[i+1] && !child.test(rows[i+1].text) && !pcs.test(rows[i+1].text) && dashes.test(rows[i+2]?.text??'')) {
        body=rows[i+1].text; i+=2;
      }
    } else {
      const inference=/^-{2,}\s+(.+)\s+-{2,}$/.exec(text);
      if (!inference) fail(line,'InferenceLine');
      body=inference[1];
    }
    const {body:spec,data}=splitData(body,line);
    const refs:string[]=[];
    const tokens=/\\.|@([A-Za-z0-9_]*\d)/g;
    let token:RegExpExecArray|null;
    while ((token=tokens.exec(spec))) {
      if (!token[1] || /[\p{L}\p{N}_]/u.test(spec[token.index-1]??'')) continue;
      const id=labels.get(token[1]);
      if (!id) fail(line,'PcsStatementRef · '+token[0]);
      refs.push(id);
    }
    if (refs.length) premises=refs;
    pending={spec,data,line};
    i=children(b,rows,i+1,arg,arg,true);
  }
  if (!completed || pending) fail(rows[rows.length-1].line,'Reconstruction');
}

export function importArgdown(input:string,files?:IncludeFiles,name?:string) {
  const fence=/^\s*(\x60{3,}|~{3,})(argdown)\s*\r?\n([\s\S]*?)\r?\n\1\s*$/.exec(input);
  const source=fence ? fence[3] : input;
  const {blocks,front}=lex(source,files,name);
  const b=new Builder(front);
  for (let n=0;n<blocks.length;n++) {
    const rows=blocks[n],first=rows[0],{text,line}=first;
    normalizeIndents(b,rows);
    if (/^<[^>]+>(?:\s+\{.*\}|:\s+.*)?$/.test(text)) {
      if (rows.length===1 && pcs.test(blocks[n+1]?.[0].text??'')) {
        const next=blocks[++n]; normalizeIndents(b,next); reconstruction(b,next,first); continue;
      }
      if (rows[1] && pcs.test(rows[1].text)) { reconstruction(b,rows.slice(1),first); continue; }
    }
    if (pcs.test(text)) { reconstruction(b,rows); continue; }
    const heading=/^(#+)\s+(.+)$/.exec(text);
    if (heading && rows.length===1) {
      const {body,data}=splitData(heading[2],line);
      b.section(first,heading[1].length,body,data); continue;
    }
    if (rows.every(r=>/^(?:\*|\d+\.)\s+/.test(r.text))) {
      b.warn(line,t('List omitted from model.', 'Liste gehört nicht zum Modell und wurde ausgelassen.')); continue;
    }
    if (relationLine(text)) {
      for (let i=0;i<rows.length;i++) {
        const row=rows[i],rel=relationLine(row.text);
        if (!rel) fail(row.line,'RelationLine');
        list(b,rel.parts,row.line);
      }
      continue;
    }
    if (child.test(text)||/^(-{2,}(?:\s|$)|===|#+\s)/.test(text)) fail(line,'RelationTree');
    const root=b.element(text,line,true);
    const end=children(b,rows,1,root);
    if (end!==rows.length) fail(rows[end].line,'RelationTree');
  }
  return b.finish();
}
