import {entries,record} from './schedule';

type SourceLabel={source:string;sourceId?:string};

// Some feeds put the folder or a long subscription label in "source".
// Trust a separate name for the same source, never split punctuation in a title.
export class SourceNames {
 private names?:Map<string,string[]>;
 async shorten(rows:SourceLabel[],load:(lookup:AbortSignal)=>Promise<unknown>,signal:AbortSignal){
  if(!rows.some(row=>row.sourceId))return;
  if(!this.names){
   if(signal.aborted)return;
   const lookup=new AbortController();
   const cancel=()=>lookup.abort();
   const timeout=window.setTimeout(cancel,2000);
   signal.addEventListener('abort',cancel,{once:true});
   try{
    const data=await load(lookup.signal);
    if(signal.aborted||!record(data))return;
    const names=new Map<string,string[]>();
    for(const row of entries(data.sources)){
     if(typeof row.id!=='string')continue;
     names.set(row.id,[row.name,row.title].filter((s):s is string=>typeof s==='string'&&!!s.trim()).map(s=>s.trim()));
    }
    this.names=names;
   }catch{
    // An optional source lookup must not replace the article with an error.
    if(!signal.aborted)this.names=new Map();
    return;
   }finally{
    window.clearTimeout(timeout);
    signal.removeEventListener('abort',cancel);
   }
  }
  for(const row of rows){
   if(!row.sourceId)continue;
   const name=this.names.get(row.sourceId)?.find(label=>label.length<row.source.length);
   if(name)row.source=name;
  }
 }
}
