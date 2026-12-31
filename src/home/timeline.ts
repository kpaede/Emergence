import type {layout} from './schedule';

// Give each label the space up to its next peer. CSS suppresses a label when
// its slot gets too small, leaving every second, fourth or eighth hour visible.
export function tickSpan(index:number,hours:number){
 const step=[16,8,4,2,1].find(n=>index%n===0)??1;
 return Math.min(step,hours-index)/hours*100+'%';
}

const hour=3600000;

export function timeAxis(result:ReturnType<typeof layout>,now:number){
 const {lo,hi,placed}=result;
 let start=lo,end=hi;
 if(placed.length){
  let first=now,last=now;
  for(const e of placed){first=Math.min(first,e.left);last=Math.max(last,e.right);}
  start=Math.max(lo,lo+(Math.floor((first-lo)/hour)-1)*hour);
  end=Math.min(hi,lo+(Math.ceil((last-lo)/hour)+1)*hour);
 }
 const hours=(end-start)/hour;
 const left=(instant:number)=>100*(instant-start)/(end-start)+'%';
 return {start,end,hours,left};
}
