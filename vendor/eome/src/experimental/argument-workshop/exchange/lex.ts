import { parseYaml } from 'obsidian';
import { t } from '../../../i18n';
import { record } from '../model';

export type Data = Record<string,unknown>;
export type Line = { text:string; indent:number; line:number; space:string };
export const idPattern = /^[A-Za-z][A-Za-z0-9-]*$/;
export const reference = /^(?:\[([^\]\n]+)\]|<([^>\n]+)>)/;
export const child = /^(<\+|<-|<_|[+-]>|_>|><|==|[+_-])\s+(.+)$/;
export const pcs = /^\(([A-Za-z0-9_]*\d)\)\s+(.+)$/;
export const dashes = /^-{2,}$/;
const marker = /^(?:#+\s|-{2,}(?:\s|$)|(?:\*|\d+\.)\s|===$)/;
const symbol = /^(?:<\+|<-|<_|[+-]>|_>|><|==|[!|])$/;
export function fail(line:number, reason:string):never {
  throw new Error(t('Line ', 'Zeile ')+line+' · '+reason);
}
export function mapping(value:string,line:number):Data {
  try {
    const data:unknown = parseYaml(value);
    if (record(data)) return data;
  } catch { /* Include the source line, never the entire document. */ }
  return fail(line,t('Expected a YAML mapping with unique keys.', 'YAML-Mapping mit eindeutigen Schlüsseln erwartet.'));
}

// A quoted '}' inside a flow mapping is not its end. Never interpret inline
// mentions or braces escaped with a backslash as structural delimiters.
export function splitData(value:string,line:number):{body:string;data:Data} {
  for (let i=0;i<value.length;i++) {
    if (value[i]==='\\') { i++; continue; }
    if (value[i]!=='{' || (i>0 && !/\s/.test(value[i-1]))) continue;
    if (!value.endsWith('}')) break;
    return {body:value.slice(0,i).replace(/\s+$/,''),data:mapping(value.slice(i),line)};
  }
  return {body:value,data:{}};
}

export function relationLine(text:string) {
  // Tokenize complete references first. Spaces inside a title do not split it.
  const parts:string[]=[];
  while (text) {
    const ref=reference.exec(text)?.[0];
    if (!ref) return;
    parts.push(ref);
    text=text.slice(ref.length);
    if (!text) break;
    if (!/^\s/.test(text)) return;
    text=text.replace(/^\s+/,'');
    const token=/^\S+(?=\s)/.exec(text)?.[0];
    if (!token || !symbol.test(token)) return;
    parts.push(token);
    text=text.slice(token.length).replace(/^\s+/,'');
  }
  if (parts.length<3 || parts.length%2!==1) return;
  return {parts};
}

function removeComments(lines:string[],start:number) {
  const clean:Line[]=[];
  let close='', buffer='', line=0, space='';
  for (let n=start;n<lines.length;n++) {
    const raw=lines[n];
    if (!close) {
      line=n+1;
      space=/^[ \t]*/.exec(raw)![0];
      buffer='';
      if (!raw.trim()) { clean.push({text:'',line,space:'',indent:0}); continue; }
    }
    for (let i=0;i<raw.length;) {
      if (close) {
        const end=raw.indexOf(close,i);
        if (end<0) break;
        i=end+close.length;
        close='';
      } else if (raw[i]==='\\' && i+1<raw.length) {
        buffer+=raw.slice(i,i+2);
        i+=2;
      } else if (raw.startsWith('<!--',i)) {
        close='-->'; i+=4;
      } else if ((!i || /\s/.test(raw[i-1])) && raw.startsWith('//',i)) break;
      else if ((!i || /\s/.test(raw[i-1])) && raw.startsWith('/*',i)) { close='*/'; i+=2; }
      else buffer+=raw[i++];
    }
    if (!close && buffer.trim()) clean.push({text:buffer.trim(),space,indent:space.length,line});
  }
  if (close) fail(line,t('Unclosed comment.', 'Nicht abgeschlossener Kommentar.'));
  return clean;
}

export type IncludeFiles = ReadonlyMap<string,string>;
function physical(source:string, files:IncludeFiles, seen:Set<string>, directory='', depth=0):{front:Data;rows:Line[]} {
  const lines=source.replace(/^\uFEFF/,'').split(/\r\n?|\n/);
  let start=0, front:Data={};
  if (lines[0]==='===') {
    const end=lines.indexOf('===',1);
    if (end<0) fail(1,t('Unclosed front matter.', 'Frontmatter nicht abgeschlossen.'));
    const yaml=lines.slice(1,end).join('\n');
    if (!depth && yaml.trim()) front=mapping(yaml,2);
    start=end+1;
  }
  const rows:Line[]=[];
  for (const row of removeComments(lines,start)) {
    const include=/^@include\((.+)\)$/.exec(row.text);
    if (!include) { rows.push(row); continue; }
    // Only explicitly supplied documents. No filesystem/network access.
    const path=directory.split('/').filter(Boolean);
    for (const part of include[1].split('/')) {
      if (part==='..') {
        if (!path.length) fail(row.line,'@include · '+include[1]);
        path.pop();
      } else if (part && part!=='.') path.push(part);
    }
    const key=path.join('/');
    if (seen.has(key)) continue;
    const input=files.get(key);
    if (input===undefined || depth>64) fail(row.line,t('Select the included file too · ', 'Wähle auch die eingebundene Datei aus · ')+key);
    seen.add(key);
    for (const child of physical(input,files,seen,path.slice(0,-1).join('/'),depth+1).rows) rows.push(child);
  }
  return {front,rows};
}

export function lex(source:string, files:IncludeFiles=new Map(), name='') {
  const {front,rows}=physical(source,files,new Set([name]));
  if (front['eome-format']!==undefined) fail(2,t('Unknown EOME format.', 'Unbekanntes EOME-Format.'));
  const blocks:Line[][]=[];
  let block:Line[]=[];
  for (const row of rows) {
    const {text}=row;
    if (!text) { block=[]; continue; }
    const previous=block[block.length-1];
    if (!previous) blocks.push(block);
    if (!previous || marker.test(text) || child.test(text) || pcs.test(text) ||
        dashes.test(previous.text) || relationLine(text)) block.push(row);
    else previous.text+=' '+text;
  }
  return {front,blocks};
}
