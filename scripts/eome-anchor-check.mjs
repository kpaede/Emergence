import {command,evaluate} from './obsidian-cli.mjs';
import {resolve} from 'node:path';
if(command('vault',['info=path'])!==resolve('../../..'))throw Error('Select the development vault.');
async function probe(){
 const path='EOME anchor check '+crypto.randomUUID()+'.md';
 const wait=ms=>new Promise(r=>setTimeout(r,ms));
 const file=await app.vault.create(path,[
  '- One ^single',
  '- Kartentyp: Aussage ^first','  Akzeptanz: Unsicher','  Text [@citation]','  ','  Second paragraph','  - nested','    - deep','  1. List','  > Quote','  | A |','  |---|','  | x |','  ```','  code','  ```','  $$x$$','  [^1]: footnote',
  '\t- Kartentyp: Aussage ^child','\t  Text',
  '- Kartentyp: Verbindungsknoten ^joint','  Bezeichnung: Name','  Ziel: [Wille](#^first)',
  '- Kartentyp: Aussage ^test','  Verbindung r-123: [Line](#^child "r-123")','  Text',
  '- Kartentyp: Aussage ^em <!-- em-note:em -->','  Text',
  '- Kartentyp: Aussage <!-- em-note:e2 --> ^e2','  Text',
  '- Kartentyp: Aussage','  Text ^last',
  '- Kartentyp: Aussage','  Text','  ^own',
  '- Kartentyp: Aussage','  Text','  - innere','    - mehr','  ^list',
  '- Kartentyp: Aussage','  Text','  ```','  code','  ```','  ^code',
  '- Kartentyp: Aussage','  Text','  ','  Absatz','  ^para',
  '- Kartentyp: Aussage','  Text','  > Zitat','  ^quote',
  '- Kartentyp: Aussage','  ^early','  Text',
  '- Kartentyp: Aussage ^hard  ','  Text',
  '- Kartentyp: Aussage ^continued','  ','  Text',
  '- Kartentyp: Aussage','  ID: ^native','  Text'].join('\n'));
 const previous=app.workspace.activeLeaf;
 const leaf=app.workspace.getLeaf('tab');
 try{
  let cache;
  for(let i=0;i<80;i++){await wait(100);cache=app.metadataCache.getFileCache(file);if(cache?.blocks)break;}
  if(!cache?.blocks)throw Error('Missing block cache');
  const blocks=Object.fromEntries(Object.entries(cache.blocks).map(([id,b])=>[id,[b.position.start.line,b.position.end.line]]));
  await leaf.openFile(file,{state:{mode:'source'}});
  const jumps={};
  for(const id of ['first','child','joint','test','last','own','list','code','para','early']){
   await app.workspace.openLinkText('#^'+id,file.path,false);
   await wait(180);jumps[id]=leaf.view.editor?.getCursor()?.line;
  }
  return {blocks,links:cache.links?.map(l=>[l.link,l.displayText]),jumps};
 }finally{leaf.detach();if(previous)app.workspace.setActiveLeaf(previous,{focus:false});await app.vault.delete(file);}
}
evaluate(`(()=>{window.__emAnchor={done:false};(${probe.toString()})().then(value=>window.__emAnchor={done:true,value},error=>window.__emAnchor={done:true,failure:String(error)});return true;})()`);
for (let i=0;i<90;i++) {const result=evaluate('window.__emAnchor');if(result.done){console.log(JSON.stringify(result));break;}await new Promise(r=>setTimeout(r,250));}
