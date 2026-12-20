// Run from the repository root with node --expose-gc. Optional argument is a clean EOME checkout.
import {build} from 'esbuild';
import {resolve,join} from 'node:path';
import {mkdtempSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {execFileSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';

const tmp=mkdtempSync(join(tmpdir(),'eome-benchmark-'));
async function engine(root,current){
 const dir=resolve(root,'src/experimental/argument-workshop');
 const file=join(tmp,current?'new.cjs':'old.cjs');
 const modules=['codec','controller','operations','map-layout','outline-syntax',...current?['managed-links']:[]];
 await build({stdin:{contents:modules.map(name=>"export * from './"+name+"';").join('\n'),resolveDir:dir},
  platform:'node',bundle:true,format:'cjs',outfile:file,nodePaths:[resolve('node_modules')],
  plugins:[{name:'mock-obsidian',setup(build){
   build.onResolve({filter:/^obsidian$/},()=>({path:'obsidian',namespace:'mock'}));
   build.onLoad({filter:/.*/,namespace:'mock'},()=>({contents:"export {parse as parseYaml} from 'yaml'; export class Setting {} export class TFile {} export class Notice {} export class Component {} export class Modal {}",resolveDir:process.cwd()}));
  }}]});
 return (await import(pathToFileURL(file))).default;
}
function median(fn,runs=11){
 fn();fn();
 const samples=[];
 for(let n=0;n<runs;n++){const start=performance.now();fn();samples.push(performance.now()-start);}
 return +samples.sort((a,b)=>a-b)[Math.floor(runs/2)].toFixed(2);
}
function measure(e,n,current){
 const nodes=Array.from({length:n},(_,i)=>{
  const entity='c'+i;
  const meta=i%5===0 && i>1;
  const relations=i?[{id:'r'+i,target:meta?'r'+(i-1):'c'+Math.floor((i-1)/5),family:'support',direction:'forward',participants:[],sketch:false,onRelation:meta}]:[];
  const card=e.encodeArgumentCard('Thought '+i+(i%10===0?' Philosophy [@Author, p. 12]'.repeat(60):''),{entity,placement:entity,definition:{kind:'statement',label:'',relations}});
  const depth=i===0?0:Math.floor(Math.log(4*i+1)/Math.log(5));
  const pad='\t'.repeat(depth);
  return pad+'- '+card.split('\n').join('\n'+pad+'  ');
 });
 const raw=e.blankWorkshop()+nodes.join('\n')+'\n';
 const source=current?e.refreshLabels(raw):raw;
 const doc=e.readWorkshop(source);
 const cards=doc.cards;
 assert.equal(cards.length,n);
 global.gc?.();
 const heap=process.memoryUsage().heapUsed;
 const snapshot=e.workshopSnapshot(source);
 global.gc?.();
 const retained=process.memoryUsage().heapUsed-heap;
 const stats={n,bytes:Buffer.byteLength(source),heapKiB:Math.round(retained/1024),
  decode:median(()=>cards.forEach(c=>e.decodeArgumentCard(c.node.text))),
  read:median(()=>e.readWorkshop(source)),snapshot:median(()=>e.workshopSnapshot(source)),
  edit:median(()=>e.editEntity(source,'c0','Revised title')),
  encode:median(()=>cards.forEach(c=>e.encodeArgumentCard(c.markdown,c.properties))),
  links:current?median(()=>e.synchronize(doc)):null,layout:median(()=>e.layoutWorkshop(snapshot),5)};
 console.log(current?'markdown':'upstream',JSON.stringify(stats));
}
function pandoc(source,format){
 return JSON.parse(execFileSync(process.env.PANDOC??'pandoc',['-f',format,'-t','json'],{input:source,encoding:'utf8'}));
}
function scientific(e){
 const input=readFileSync('vendor/eome/docs/argument-workshop/denklandschaft.md','utf8');
 const changed=e.changeNotation(e.reviseDefinition(input,'j-201',{label:'Changed'}),'en');
 const bodies=s=>e.readWorkshop(s).cards.map(c=>c.markdown).join('\n\n')+'\n\n[^1]: Ein fiktiver Literaturhinweis.';
 assert.equal(bodies(input),bodies(changed));
 for(const format of ['markdown+citations+footnotes','commonmark_x']){
  const before=pandoc(bodies(input),format);
  assert.deepEqual(before,pandoc(bodies(changed),format));
  const types={};
  JSON.stringify(before,(key,value)=>{if(key==='t')types[value]=(types[value]??0)+1;return value;});
  assert.equal(types.BulletList,2);
  assert.equal(types.Note,1);
  if(format.startsWith('markdown'))assert.equal(types.Cite,1);
  const links=[];
  JSON.stringify(pandoc(changed,format),(key,value)=>{if(value?.t==='Link')links.push(value.c[2]);return value;});
  assert.ok(links.some(([target,title])=>decodeURIComponent(target)==='#^c-104' && title==='r-101'));
  console.log(format,JSON.stringify(types),links.length,'links');
 }
}
try {
 const current=await engine('vendor/eome',true);
 scientific(current);
 for(const n of [100,500])measure(current,n,true);
 if(process.argv[2]){const original=await engine(process.argv[2],false);for(const n of [100,500])measure(original,n,false);}
} finally {rmSync(tmp,{recursive:true,force:true});}
