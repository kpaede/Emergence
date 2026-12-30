import type {Settings} from '../types';
import {t} from '../i18n';
import {defaultSynopsisDepths,synopsisLabels,type CustomRelation,type SynopsisRelation} from './synopsis-types';
import {groupIds,listOnly,newSource,type GroupId,type Creatable} from './content';

export const synopsisPositions=['top','left','right','bottom','list','hidden'] as const;
export type SynopsisPosition=typeof synopsisPositions[number];
export interface SynopsisPlacement {position:SynopsisPosition;order:number}
const defaults:Partial<Record<GroupId,SynopsisPosition>>={broader:'top',similar:'left',friction:'right',narrower:'bottom'};

export function synopsisLabel(s:Settings,id:GroupId):string{
 const label=s.synopsis?.labels?.[id]?.trim();
 if(label)return label;
 if(id==='tags')return t('settings.tags');
 if(id==='backlinks')return t('common.backlinks');
 const source=s.synopsis?.sources?.[id];
 if(source?.kind==='base'||source?.kind==='markdown')return source.mode==='file'&&source.path?
  source.path.split('/').pop()!.replace(/\.(?:md|base)$/iu,''):source.kind==='base'?'Obsidian Bases':'Markdown';
 return synopsisLabels[id]||source?.kind==='breadcrumbs'&&source.group||s.synopsis?.fields?.[id]?.join(', ')||t('settings.graphNewArea');
}
export function synopsisPlacement(s:Settings,id:GroupId):SynopsisPlacement{
 return s.synopsis?.placements?.[id]??{position:defaults[id]??'list',order:groupIds(s).indexOf(id)};
}
export function isVisible(s:Settings,id:GroupId):boolean{
 if(synopsisPlacement(s,id).position==='hidden')return false;
 return id==='tags'?!!s.synopsis?.showTags:s.synopsis?.visible?.[id]!==false;
}
export function setVisible(s:Settings,id:GroupId,visible:boolean):void{
 const syn=s.synopsis??={};
 if(visible&&syn.placements?.[id]?.position==='hidden')delete syn.placements[id];
 if(id==='tags')syn.showTags=visible;
 else syn.visible={...syn.visible,[id]:visible};
}
function ordered(s:Settings,position:SynopsisPosition){
 return groupIds(s).filter(id=>synopsisPlacement(s,id).position===position)
  .sort((a,b)=>synopsisPlacement(s,a).order-synopsisPlacement(s,b).order);
}
export function groupsAt(s:Settings,position:SynopsisPosition):GroupId[]{
 return position==='hidden'?groupIds(s).filter(id=>!isVisible(s,id)):ordered(s,position).filter(id=>isVisible(s,id));
}
export function synopsisAt(s:Settings,position:SynopsisPosition):SynopsisRelation[]{
 return groupsAt(s,position).filter((id):id is SynopsisRelation=>id!=='tags'&&id!=='backlinks');
}
/** Never discard the original slot when toggling visibility. */
export function placeSynopsis(s:Settings,id:GroupId,position:SynopsisPosition,before?:GroupId):void{
 if(listOnly(s,id)&&position!=='list'&&position!=='hidden')return;
 if(id===before)return;
 const items=ordered(s,position).filter(item=>item!==id),index=before?items.indexOf(before):-1;
 items.splice(index<0?items.length:index,0,id);
 const placements={...s.synopsis?.placements};
 for(const [order,item]of items.entries())placements[item]={position,order};
 s.synopsis={...s.synopsis,placements};
}
export function reorderSynopsis(s:Settings,id:GroupId,offset:-1|1):void{
 const position=synopsisPlacement(s,id).position,items=groupsAt(s,position),index=items.indexOf(id);
 if(index<0||!items[index+offset])return;
 placeSynopsis(s,id,position,items[index+(offset===1?2:-1)]);
}
export function addArea(s:Settings,position:SynopsisPosition,kind?:Creatable):CustomRelation{
 const id:CustomRelation=`custom-${crypto.randomUUID()}`;
 s.synopsis={...s.synopsis,custom:[...s.synopsis?.custom??[],id]};
 if(kind)s.synopsis.sources={...s.synopsis.sources,[id]:newSource(kind)};
 placeSynopsis(s,id,listOnly(s,id)?'list':position);
 return id;
}
export function removeArea(s:Settings,id:GroupId):void{
 const syn=s.synopsis;
 if(id==='tags'||id==='backlinks'||!syn?.custom?.some(item=>item===id))return;
 syn.custom=syn.custom.filter(item=>item!==id);
 for(const map of [syn.fields,syn.labels,syn.depths,syn.depthEnabled,syn.placements,syn.sources,syn.visible])if(map)delete map[id];
}
export function resetPresentation(s:Settings):void{
 const syn=s.synopsis??={};
 delete syn.placements;delete syn.labels;delete syn.visible;syn.depths=defaultSynopsisDepths();delete syn.depthEnabled;
}
