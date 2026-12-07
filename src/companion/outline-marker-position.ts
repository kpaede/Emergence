import type {Text} from '@codemirror/state';
import type {NavigationHeading} from './model';
import {headingContentStart} from './outline-size';

export interface OutlineMarkerPosition {previous?:string;next?:string;fraction:number}
export type OutlineMarkerPositions=ReadonlyMap<string,OutlineMarkerPosition>;

/** Tasks occupy their actual text positions, including between consecutive tasks. */
export function outlineMarkerPositions(outline:readonly NavigationHeading[],anchors:ReadonlyMap<string,number>,source:string|Text):OutlineMarkerPositions{
 const positions=new Map<string,OutlineMarkerPosition>();let previous:NavigationHeading|undefined,pending:NavigationHeading[]=[];
 const offset=(heading:NavigationHeading)=>anchors.get(heading.key)??heading.from;
 const flush=(next?:NavigationHeading)=>{
  const previousFrom=previous?offset(previous):0,end=next?offset(next):source.length;
  if(previousFrom<0||previousFrom>source.length||end<previousFrom||end>source.length){pending=[];return;}
  const start=previous?headingContentStart(source,previousFrom):0;
  if(start>end){pending=[];return;}
  for(const marker of pending){const from=offset(marker);if(from<start||from>end)continue;positions.set(marker.key,{previous:previous?.key,next:next?.key,fraction:!previous&&next?0:end>start?(from-start)/(end-start):0});}
  pending=[];
 };
 for(const heading of outline){if(heading.kind==='marker')pending.push(heading);else{flush(heading);previous=heading;}}flush();return positions;
}
