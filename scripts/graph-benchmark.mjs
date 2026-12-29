// Run from the repository root. No vault, disk cache, or running Obsidian required.
import {build} from 'esbuild';
import {writeFile,mkdtemp} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';

const outfile=join(await mkdtemp(join(tmpdir(),'em-graph-')),'bench.cjs');
await build({stdin:{contents:"export {GraphService} from './src/graph/service';export {defaults} from './src/config';export {SynopsisGraph} from './src/graph/synopsis';",resolveDir:process.cwd()},bundle:true,plugins:[{name:'host',setup(b){b.onResolve({filter:/^obsidian$/},()=>({path:'obsidian',namespace:'mock'}));b.onLoad({filter:/.*/,namespace:'mock'},()=>({contents:'module.exports={};'}));}}],format:'cjs',platform:'node',outfile});
const {GraphService,defaults,SynopsisGraph}=(await import(pathToFileURL(outfile))).default;
globalThis.window=globalThis;
const elapsed=async fn=>{const start=performance.now();await fn();return +(performance.now()-start).toFixed(3);};
async function run(n,bytes=2048,links=2,density=0,transitive=0,enabled=false){
 const files=new Map(),resolvedLinks={},caches=new Map();
 const name=i=>i+'.md';
 for(let i=0;i<n;i++){
  const path=name(i),targets=resolvedLinks[path]={};
  const items=[];
  for(let j=1;j<=links;j++){
   const link=name((i+j)%n);targets[link]=1;items.push({link,position:{start:{line:j}}});
  }
  files.set(path,{path,basename:String(i),extension:'md',stat:{size:bytes,mtime:1}});
  caches.set(path,{links:items,frontmatter:{},frontmatterLinks:Array.from({length:density},(_,j)=>({key:'Überbau.'+j,link:name((i+j+1)%n)}))});
 }
 const app={vault:{getFiles:()=>[...files.values()],getFileByPath:p=>files.get(p)},metadataCache:{
  getFileCache:f=>caches.get(f.path),getFirstLinkpathDest:l=>files.get(l),resolvedLinks,unresolvedLinks:{}}};
 let refreshes=0;
 window.BCAPI=enabled?{plugin:{graph:{}},fields:[{label:'Überbau'}],field_groups:[],refresh:async()=>{refreshes++;},
  get_neighbours:path=>({get_edges:()=>Array.from({length:density+transitive},(_,j)=>({
   edge_type:'Überbau',source_path:()=>path,target_path:()=>name((parseInt(path)+j+1)%n),
   explicit:()=>j<density,edge_source:()=>j<density?'typed_link':'implied',
  }))})}:undefined;
 const settings=defaults(),service=new GraphService(app,()=>settings),file=files.get(name(0)),body='x'.repeat(bytes);
 const cold=await elapsed(()=>service.rebuild());
 const edges=service.snapshot.edges.length;
 const warm=await elapsed(()=>service.refresh.flush());
 const identical=await elapsed(()=>{service.fileChanged(file,body);return service.refresh.flush();});
 const single=await elapsed(()=>{file.stat.mtime++;service.fileChanged(file,body);return service.refresh.flush();});
 const processed=service.refresh.last.counts.processed;
 const changeLink=await elapsed(()=>{resolvedLinks[file.path][name(31)]=1;service.refresh.invalidate(false,'resolve',file.path);return service.refresh.flush();});
 const burst=await elapsed(()=>{for(let i=0;i<100;i++){const f=files.get(name(i%10));f.stat.mtime++;service.fileChanged(f,body);}return service.refresh.flush();});
 assert.equal(service.refresh.last.counts.processed,10);
 assert.equal(refreshes,0);
 let model;
 const modelMs=await elapsed(()=>{model=new SynopsisGraph(service.snapshot,settings);});
 const navigate100=await elapsed(()=>{for(let i=0;i<100;i++){model.entries(name(i),'links',2);model.ancestorPaths(name(i),2).next();}});
 service.dispose();
 return {n,bytes,links,density,transitive,enabled,edges,cold,warm,identical,single,processed,changeLink,burst,modelMs,navigate100};
}
const results=[];
for(const params of [[100],[1000],[7000],[10000],[25000],[50000],[7000,1048576],[7000,2048,8],[7000,2048,2,1,0,true],[7000,2048,2,4,0,true],[7000,2048,2,1,3,true]]){
 for(let trial=1;trial<=3;trial++){
  globalThis.gc?.();
  const row=await run(...params);results.push({...row,trial});console.log(JSON.stringify({...row,trial}));
 }
}
if(process.argv[2])await writeFile(process.argv[2],JSON.stringify(results,null,2));
