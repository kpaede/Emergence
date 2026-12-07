import type {Text} from '@codemirror/state';
import type {CompanionDocument,SourceHeading} from './model';
import {navigationOutline} from './outline-rules';
import {CheckboxMarkerCache} from './outline-checkboxes';

export interface NavigationRuntime {
 checkboxCache?:CheckboxMarkerCache;revision:number;documentRevision?:number;document?:CompanionDocument;headings?:SourceHeading[];
 anchors:Map<string,number>;anchorSource?:string;anchorDoc?:Text;liveDoc?:Text;outlineDirty?:boolean;
}
/** Publish source navigation in RAM. Stored sections and their original text remain untouched. */
export function updateNavigation(runtime:NavigationRuntime,source:string,headings:SourceHeading[],editorOpen:boolean):boolean{
 const document=runtime.document;if(!document||runtime.documentRevision!==runtime.revision)return false;
 const live=runtime.liveDoc?.toString()===source;
 if(editorOpen&&runtime.liveDoc&&!live)return false;
 if(!runtime.outlineDirty&&runtime.anchorSource===source&&runtime.headings?.length===headings.length&&runtime.headings.every((heading,index)=>heading.title===headings[index]!.title&&heading.level===headings[index]!.level&&heading.from===headings[index]!.from))return false;
 document.outline=navigationOutline(document,headings,live?runtime.anchors:undefined,source,runtime.checkboxCache??=new CheckboxMarkerCache());
 const sections=new Set(document.sections.map(section=>section.id));
 runtime.anchors=new Map([...runtime.anchors].filter(([key])=>sections.has(key)));
 for(const heading of document.outline)runtime.anchors.set(heading.key,heading.from);
 runtime.headings=headings;runtime.anchorSource=source;runtime.anchorDoc=live?runtime.liveDoc:undefined;
 if(!editorOpen&&!live)runtime.liveDoc=undefined;
 runtime.outlineDirty=false;return true;
}
