/** A single serialized writer. Retain the last accepted bytes, including CRLF. */
export class Draft {
 private pending=Promise.resolve();
 private writing?:string;
 text:string;
 constructor(private base:string,private process:(update:(current:string)=>string)=>Promise<unknown>){
  this.text=this.normalized(base);
 }
 private normalized(text:string){return text.replace(/\r\n?/gu,'\n');}
 get dirty(){return this.text!==this.normalized(this.base);}
 accept(disk:string):boolean{
  if(disk===this.base||disk===this.writing)return true;
  if(this.dirty&&this.normalized(disk)!==this.text)return false;
  this.base=disk;this.text=this.normalized(disk);return true;
 }
 flush():Promise<void>{
  const write=this.pending.then(async()=>{
   if(!this.dirty)return;
   const base=this.base,next=base.includes('\r\n')?this.text.replace(/\n/gu,'\r\n'):this.text;
   // Vault.modify can arrive before process resolves, even after the
   // user has already typed more. Do not treat our own write as a conflict.
   this.writing=next;
   try{
    await this.process(current=>{
     if(current!==base&&current!==next)throw new Error('conflict');
     return next;
    });
    this.base=next;
   }finally{this.writing=undefined;}
  });
  this.pending=write.catch(()=>{});return write;
 }
}
