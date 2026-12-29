import {renamedPath} from '../graph/rename';

export type GraphDirection = -1 | 1;

/** A panel owns its history. Previews and repeated renders are not visits. */
export class GraphHistory {
 private paths:string[]=[];
 private cursor=-1;
 visit(path:string):void{
  if(!path||path===this.paths[this.cursor])return;
  this.paths.length=this.cursor+1;
  this.paths.push(path);
  this.cursor++;
 }
 rename(from:string,to:string):void{
  this.paths=this.paths.map(path=>renamedPath(path,from,to));
 }
 private destination(direction:GraphDirection,available:(path:string)=>boolean):number{
  for(let i=this.cursor+direction;i>=0&&i<this.paths.length;i+=direction){
   const path=this.paths[i]!;
   if(path!==this.paths[this.cursor]&&available(path))return i;
  }
  return -1;
 }
 canMove(direction:GraphDirection,available:(path:string)=>boolean):boolean{
  return this.destination(direction,available)!==-1;
 }
 move(direction:GraphDirection,available:(path:string)=>boolean):string|undefined{
  const next=this.destination(direction,available);
  if(next<0)return;
  this.cursor=next;
  return this.paths[next];
 }
}
