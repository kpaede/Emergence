/** The app-server uses newline-delimited JSON-RPC, without a jsonrpc field. */
export type WireObject=Record<string,unknown>;
export const object=(value:unknown):WireObject=>value!==null&&typeof value==='object'&&!Array.isArray(value)?value as WireObject:{};
export const wireText=(value:unknown,fallback=''):string=>typeof value==='string'?value:fallback;
export class CodexRpc {
 private sequence=0;private buffer='';private ended?:Error;
 private pending=new Map<number,{resolve:(value:WireObject)=>void;reject:(error:Error)=>void;timer:number}>();
 event:(method:string,params:WireObject)=>void=()=>{};
 disconnected:(error:Error)=>void=()=>{};
 constructor(private send:(line:string)=>void){}
 request(method:string,params:WireObject={},timeout=30_000):Promise<WireObject>{
  if(this.ended)return Promise.reject(this.ended);
  const id=++this.sequence;
  return new Promise((resolve,reject)=>{
   const timer=window.setTimeout(()=>{this.pending.delete(id);reject(new Error('Codex: '+method+' timed out.'));},timeout);
   this.pending.set(id,{resolve,reject,timer});
   try{this.send(JSON.stringify({id,method,params})+'\n');}catch(error){this.pending.delete(id);window.clearTimeout(timer);reject(error instanceof Error?error:new Error(String(error)));}
  });
 }
 notify(method:string,params:WireObject={}):void{if(!this.ended)this.send(JSON.stringify({method,params})+'\n');}
 receive(chunk:string):void{
  if(this.ended)return;this.buffer+=chunk;
  if(this.buffer.length>16_000_000){this.close(new Error('Codex response exceeds the size limit.'));return;}
  let end:number;
  while((end=this.buffer.indexOf('\n'))>=0){
   const line=this.buffer.slice(0,end);this.buffer=this.buffer.slice(end+1);if(!line.trim())continue;
   let message:WireObject;try{message=object(JSON.parse(line));}catch{this.close(new Error('Invalid Codex app-server response.'));return;}
   if(typeof message.method==='string'){
    if(message.id!==undefined){
     // Agency never approves shell commands, filesystem changes or third-party tools.
     this.send(JSON.stringify({id:message.id,error:{code:-32601,message:'This Agency client does not support tool approvals or interactive tools.'}})+'\n');
    }else this.event(message.method,object(message.params));
    continue;
   }
   const pending=this.pending.get(message.id as number);if(!pending)continue;
   window.clearTimeout(pending.timer);this.pending.delete(message.id as number);
   if(message.error)pending.reject(new Error(wireText(object(message.error).message,'Codex request failed.')));else pending.resolve(object(message.result));
  }
 }
 close(error=new Error('Codex connection closed.')):void{
  if(this.ended)return;this.ended=error;for(const pending of this.pending.values()){window.clearTimeout(pending.timer);pending.reject(error);}this.pending.clear();this.buffer='';this.disconnected(error);
 }
}
