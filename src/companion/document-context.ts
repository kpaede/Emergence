import type {PairState} from './model';

interface DocumentContext {file:string;source?:string;previousSource:string;current:string;remembered?:string;pairs:readonly PairState[]}
/** Choices belong to one source document. Opening another note must not freeze the panel. */
export function companionPathForDocument({file,source,previousSource,current,remembered,pairs}:DocumentContext):string|undefined{
 if(!source)return;
 const matching=pairs.filter(pair=>pair.source===source),direct=matching.find(pair=>pair.path===file);
 if(direct)return direct.path;
 const available=(path:string)=>matching.some(pair=>pair.path===path)||!matching.length&&path===source;
 if(previousSource===source&&available(current))return current;
 if(remembered&&available(remembered))return remembered;
 return matching[0]?.path??source;
}
