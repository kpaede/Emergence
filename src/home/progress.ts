import {CharacterCountCache} from '../companion/character-count';
import {CHARACTER_TARGET,validCharacterTarget} from '../companion/character-target';
import {readNote} from '../companion/repository';
import type EmergencePlugin from '../main';
import {setTooltip} from 'obsidian';
import {number,t} from '../i18n';

export async function progress(plugin:EmergencePlugin,path:string,host:HTMLElement){
 const service=plugin.companionService;
 if(!service.enabled())return;
 const pairs=service.forSource(path);
 if(pairs.length>1)return;
 const key=pairs[0]?.path??path,file=plugin.app.vault.getFileByPath(key);
 const target=service.writingTarget(key)??(pairs.length&&file?plugin.app.metadataCache.getFileCache(file)?.frontmatter?.[CHARACTER_TARGET] as unknown:undefined);
 if(!validCharacterTarget(target))return;
 let current=service.sourceCharacters(key);
 if(current===undefined){
  const text=await readNote(plugin.app,path,true);
  current=new CharacterCountCache().get(text,service.outlineCountOptions()).count(0,text.length);
 }
 const pct=Math.round(current*100/target),label=t('home.count',{current:number(current),target:number(target)});
 setTooltip(host,label);
 const meter=host.createSpan({cls:'em-home-progress-track',attr:{role:'progressbar','aria-label':label,'aria-valuetext':label,'aria-valuenow':String(Math.min(pct,100))}});
 meter.createSpan().setCssProps({'--eh-progress':Math.min(pct,100)+'%'});
 host.createSpan({text:pct+'%',cls:'em-home-muted'});
}
