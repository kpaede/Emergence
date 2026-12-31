import {validZone} from './timezone';
import {renamedPath} from '../graph/rename';
import {t} from '../i18n';

export interface Collection {
 id:string; label:string; tag:string; includeNestedTags:boolean;
 includeFolders:string[]; excludeFolders:string[]; createFolder:string|null;
 sort:'modified-desc'|'created-desc'|'title-asc'; limit:number; showProgress:boolean;
}
export interface Portal {id:string; label:string; notePath:string}
export interface QuickAction {id:string; label:string; templatePath:string; folder:string|null; enabled:boolean}
export interface Connection {
 enabled:boolean; baseUrl:string; secretId:string; previewLimit:number;
}
export interface HomeSettings {
 schemaVersion:2; enabled:boolean; openOnStartup:boolean; recentLimit:number; scratchLines:number; scratchPath:string|null;
 collections:Collection[]; portals:Portal[]; defaultPortalId:string|null; quickActions:QuickAction[];
 schedule:{timezone:string;calendarUrlDesktop:string;calendarUrlMobile:string;mode:'timeline'|'compact';visibleCalendarIds:string[]|null};
 todo:Connection&{list:string;secondList:string;workspaceId:string;taskUrlPattern:string};
 read:Connection&{mode:'list'|'preview'|'reader';sourceId:string;folderId:string;itemUrlPattern:string};
}
export function collection(id:string,tag='',showProgress=false):Collection{
 return {id,label:'',tag,showProgress,limit:4,sort:'modified-desc',includeNestedTags:false,includeFolders:[],excludeFolders:[],createFolder:null};
}
export function collectionName(c:Collection):string{
 const defaults=new Map([['progress','In Progress'],['index','Index'],['collecting','Collecting'],['ideas',t('home.ideas')]]);
 return c.label||defaults.get(c.id)||c.tag||t('home.area');
}
export function portalName(p:Portal):string{
 return p.label.trim()||p.notePath.split('/').pop()?.replace(/\.md$/iu,'')||t('home.chooseNote');
}
export function actionName(a:QuickAction):string{
 return a.label.trim()||(a.id==='concept'?t('home.concept'):a.id==='work'?t('home.work'):a.templatePath.split('/').pop()?.replace(/\.md$/iu,'')||t('home.new'));
}
export function homeDefaults():HomeSettings{
 const connection={enabled:false,baseUrl:'',secretId:'',previewLimit:4};
 return {schemaVersion:2,enabled:false,openOnStartup:false,recentLimit:5,scratchLines:6,scratchPath:null,
  collections:[collection('progress','#in-progress',true),collection('index','#index'),collection('collecting','#collecting'),collection('ideas')],
  portals:[],defaultPortalId:null,quickActions:['concept','work'].map(id=>({id,label:'',templatePath:'',folder:null,enabled:true})),
  schedule:{timezone:'system',calendarUrlDesktop:'',calendarUrlMobile:'',mode:'timeline',visibleCalendarIds:null},
  todo:{...connection,list:'',secondList:'',workspaceId:'',taskUrlPattern:''},
  read:{...connection,mode:'preview',previewLimit:3,sourceId:'',folderId:'',itemUrlPattern:''}};
}
export function migrateHome(input?:Partial<Omit<HomeSettings,'schemaVersion'>>&{schemaVersion?:number}):HomeSettings{
 const d=homeDefaults();
 if(input?.schemaVersion!==undefined&&![1,2].includes(input.schemaVersion))throw new Error(t('home.invalid'));
 const s={...d,...input,schemaVersion:2 as const};
 s.collections=s.collections.map(c=>({...collection(c.id),...c,createFolder:c.createFolder??null}));
 s.schedule={...d.schedule,...input?.schedule};
 s.todo={...d.todo,...input?.todo};s.read={...d.read,...input?.read};
 s.schedule.calendarUrlDesktop??='';s.schedule.calendarUrlMobile??='';
 for(const c of [s.todo,s.read]){c.baseUrl??='';c.secretId??='';}
 const old=s.todo as typeof s.todo&{urgentViewId?:string;recentViewId?:string};
 const legacy=[old.urgentViewId,old.recentViewId].filter(Boolean).map(id=>'view:'+id);
 if(!s.todo.list&&legacy.length){s.todo.list=legacy[0]!;s.todo.secondList=legacy[1]??'';}
 delete old.urgentViewId;delete old.recentViewId;
 s.todo.workspaceId??='';s.todo.taskUrlPattern??='';
 s.read.sourceId??='';s.read.folderId??='';s.read.itemUrlPattern??='';
 return s;
}
export const validTag=(tag:string)=>/^#?[\p{L}\p{M}\p{N}_-]+(?:\/[\p{L}\p{M}\p{N}_-]+)*$/u.test(tag)&&!/^#?\d+$/u.test(tag);
const pathOk=(path:string)=>typeof path==='string'&&(!path||path.split('/').every(p=>!!p&&p!=='.'&&p!=='..'&&!/[\\:]/u.test(p)));
export function notePath(folder:string,title:string):string{
 const name=title.trim().replace(/(?:\.md)+$/iu,'').trim();
 if(!pathOk(folder)||!name||/^[.]|[.]$|[/\\:*?"<>|#^[\]]|\p{Cc}/u.test(name))throw new Error(t('home.invalidName'));
 return (folder?folder+'/':'')+name+'.md';
}
export function validHome(h:HomeSettings):boolean{
 const paths=(values:string[])=>Array.isArray(values)&&values.every(pathOk);
 const bool=(v:unknown)=>typeof v==='boolean';
 const limit=(v:number)=>Number.isInteger(v)&&v>0&&v<=50;
 const text=[h.todo.workspaceId,h.todo.list,h.todo.secondList,h.todo.taskUrlPattern,h.read.itemUrlPattern,h.read.sourceId,h.read.folderId,h.schedule.calendarUrlDesktop,h.schedule.calendarUrlMobile,h.todo.baseUrl,h.read.baseUrl];
 return text.every(v=>typeof v==='string'&&!/ot[rw]?_[\w-]{12,}/u.test(v))&&h.schemaVersion===2&&bool(h.enabled)&&bool(h.openOnStartup)&&limit(h.recentLimit)&&Number.isInteger(h.scratchLines)&&h.scratchLines>=3&&h.scratchLines<=30&&(!h.scratchPath||pathOk(h.scratchPath))&&
 [h.collections,h.portals,h.quickActions].every(list=>Array.isArray(list)&&new Set(list.map(item=>item.id)).size===list.length&&list.every(item=>typeof item.id==='string'&&!!item.id&&typeof item.label==='string'))&&
 h.collections.every(c=>typeof c.tag==='string'&&(!c.tag||validTag(c.tag))&&paths(c.includeFolders)&&paths(c.excludeFolders)&&
 (c.createFolder===null||pathOk(c.createFolder))&&limit(c.limit)&&bool(c.showProgress)&&bool(c.includeNestedTags)&&['modified-desc','created-desc','title-asc'].includes(c.sort))&&
 h.portals.every(p=>pathOk(p.notePath))&&h.quickActions.every(a=>pathOk(a.templatePath)&&(a.folder===null||pathOk(a.folder))&&bool(a.enabled))&&
 [h.todo,h.read].every(c=>bool(c.enabled)&&limit(c.previewLimit)&&typeof c.secretId==='string'&&(!c.secretId||/^[a-z0-9-]+$/u.test(c.secretId))&&(!c.enabled||!!c.secretId&&!!c.baseUrl))&&
 ['list','preview','reader'].includes(h.read.mode)&&[h.todo.list,h.todo.secondList].every(v=>!v||v==='inbox'||/^(project|view):[\w-]+$/u.test(v))&&
 validZone(h.schedule.timezone)&&['compact','timeline'].includes(h.schedule.mode)&&(h.schedule.visibleCalendarIds===null||Array.isArray(h.schedule.visibleCalendarIds)&&h.schedule.visibleCalendarIds.every(v=>typeof v==='string'));
}
export function movePaths(h:HomeSettings,old:string,next:string):boolean{
 let changed=false;
 function move(path:string){const result=renamedPath(path,old,next);if(result!==path)changed=true;return result;}
 if(h.scratchPath)h.scratchPath=move(h.scratchPath);
 for(const p of h.portals)p.notePath=move(p.notePath);
 for(const a of h.quickActions){a.templatePath=move(a.templatePath);if(a.folder)a.folder=move(a.folder);}
 for(const c of h.collections){if(c.createFolder)c.createFolder=move(c.createFolder);c.includeFolders=c.includeFolders.map(move);c.excludeFolders=c.excludeFolders.map(move);}
 return changed;
}
