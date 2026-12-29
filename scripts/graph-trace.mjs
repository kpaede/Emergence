import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
// Chromium CPU chunks may be emitted from a profiler thread. Join by PID and profile ID.
for(const path of process.argv.slice(2)){
 const raw=readFileSync(path),events=JSON.parse((path.endsWith('.gz')?gunzipSync(raw):raw).toString()).traceEvents;
 const start=events.find(e=>e.name==='em-begin')??events.find(e=>e.name==='thread_name'&&e.args.name==='CrRendererMain');
 const main=events.filter(e=>e.pid===start.pid&&e.tid===start.tid);
 const lo=start.name==='em-begin'?start.ts:0,hi=main.find(e=>e.name==='em-end')?.ts??Infinity;
 const times={},durations=main.filter(e=>e.name==='RunTask'&&e.ts>=lo&&e.ts<=hi&&e.dur>=50000).map(e=>e.dur/1000);
 let inclusive=0,exclusive=0,active=0,samples=0;
 for(const profile of main.filter(e=>e.name==='Profile')){
  const nodes=new Map();
  let time=profile.args.data.startTime;
  const chunks=events.filter(e=>e.pid===profile.pid&&e.name==='ProfileChunk'&&e.id===profile.id).sort((a,b)=>a.ts-b.ts);
  for(const {args:{data}} of chunks)for(const node of data.cpuProfile.nodes??[])nodes.set(node.id,node);
  for(const {args:{data}} of chunks)for(const [i,id] of (data.cpuProfile.samples??[]).entries()){
   const dt=data.timeDeltas[i],end=time+dt,weight=Math.max(0,Math.min(end,hi)-Math.max(time,lo))/1000;
   time=end;
   if(!weight)continue;
   samples++;
   let node=nodes.get(id),found=false;
   const frames=new Set();
   if(node?.callFrame.functionName!=='(idle)')active+=weight;
   while(node){
    const frame=node.callFrame;
    if(/(?:id=|plugin:)emergence(?:$|[?&])/.test(frame.url??'')){
     if(node.id===id)exclusive+=weight;
     found=true;
     if(frame.functionName)frames.add(frame.functionName);
    }
    node=nodes.get(node.parent);
   }
   if(found)inclusive+=weight;
   for(const fn of frames)times[fn]=(times[fn]??0)+weight;
  }
 }
 console.log({path,ms:(hi-lo)/1000,samples,active,inclusive,exclusive,durations,top:Object.entries(times).sort((a,b)=>b[1]-a[1]).slice(0,15)});
}
