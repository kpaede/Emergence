/** Local, opt-in User Timing entries. No paths or note contents in the payload. */
let sequence=0;
export class GraphTiming {
 readonly id=++sequence;
 readonly counts={changed:0,processed:0,nodes:0,edges:0,hits:0,misses:0,coalesced:0,discarded:0,breadcrumbs:0,renders:0,full:0};
 private start=0;
 private phaseStart=0;
 private phaseName='';
 private readonly name='emergence.graph.'+this.id;
 constructor(private enabled:boolean,private triggers:string[],requests:number){
  this.counts.coalesced=Math.max(0,requests-1);
  if(enabled)this.start=performance.mark(this.name).startTime;
 }
 phase(next:string):void{
  if(!this.enabled)return;
  const now=performance.now();
  if(this.phaseName){
   const label=this.name+'.'+this.phaseName;
   performance.measure(label,{start:this.phaseStart,end:now});
   performance.clearMeasures(label);
  }
  this.phaseName=next;this.phaseStart=now;
 }
 finish():void{
  if(!this.enabled)return;
  this.phase('');
  const detail={id:this.id,triggers:this.triggers,...this.counts};
  performance.measure(this.name,{start:this.start,detail});
  performance.clearMarks(this.name);performance.clearMeasures(this.name);
  console.debug('Emergence graph',detail);
 }
}
