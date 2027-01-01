import {CharacterCountCache} from '../companion/character-count';
import {validCharacterTarget} from '../companion/character-target';
import {readNote} from '../companion/repository';
import type EmergencePlugin from '../main';
import {setTooltip} from 'obsidian';
import {number,t} from '../i18n';

export async function progress(plugin:EmergencePlugin,path:string,row:HTMLElement){
 const service=plugin.companionService;
 const goal=service.writingGoal(path);
 if(!goal||!validCharacterTarget(goal.target))return;
 const {key,target}=goal;
 let current=goal.current;
 if(current===undefined){
  const text=await readNote(plugin.app,path,true);
  const latest=service.writingGoal(path);
  if(latest?.key!==key||latest.target!==target)return;
  current=latest.current??new CharacterCountCache().get(text,service.outlineCountOptions()).count(0,text.length);
 }
 const pct=Math.round(current*100/target),label=t('home.count',{current:number(current),target:number(target)});
 const host=row.createSpan({cls:'em-home-progress'});
 row.querySelector('.em-home-context')?.before(host);
 setTooltip(host,label);
 const meter=host.createSpan({cls:'em-home-progress-track',attr:{role:'progressbar','aria-label':label,'aria-valuetext':label,'aria-valuenow':String(Math.min(pct,100))}});
 meter.createSpan().setCssProps({'--eh-progress':Math.min(pct,100)+'%'});
 host.createSpan({text:pct+'%',cls:'em-home-muted'});
}
