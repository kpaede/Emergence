import {Setting} from 'obsidian';
import {t} from '../i18n';
import type {SettingsContext} from '../ui/settings/context';
import {collectionName} from './model';

export function rowLimit(ctx:SettingsContext,label:string,value:number,set:(n:number)=>void,min=1,max=50){
 const row=new Setting(ctx.host).setClass('em-home-field').setName(label);
 row.addSlider(slider=>{
  slider.setLimits(min,max,1).setValue(value).setInstant(true);
  slider.sliderEl.setAttribute('aria-label',label);
  const output=row.controlEl.createEl('output',{text:String(value),attr:{'aria-hidden':'true'}});
  slider.onChange(n=>{output.setText(String(n));set(n);ctx.changed();});
 });
 return row;
}
export function editorHeight(ctx:SettingsContext){
 const h=ctx.draft.home!;
 rowLimit(ctx,t('home.scratchLines'),h.scratchLines,v=>{h.scratchLines=v;},3,30);
}
export function sizeSettings(ctx:SettingsContext){
 const h=ctx.draft.home!;
 ctx.host.createEl('p',{text:t('home.sizeHint')});
 if(h.collections.length)new Setting(ctx.host).setHeading().setName(t('home.areas'));
 for(const c of h.collections)rowLimit(ctx,collectionName(c),c.limit,v=>{c.limit=v;});
 new Setting(ctx.host).setHeading().setName(t('home.scratch'));
 editorHeight(ctx);
 new Setting(ctx.host).setHeading().setName(t('home.previews'));
 rowLimit(ctx,t('home.todo'),h.todo.previewLimit,v=>{h.todo.previewLimit=v;});
 if(h.read.mode==='list')rowLimit(ctx,t('home.read'),h.read.previewLimit,v=>{h.read.previewLimit=v;});
 else new Setting(ctx.host).setName(t('home.read')).setDesc(t('home.readLimitHint'));
 rowLimit(ctx,t('home.recent'),h.recentLimit,v=>{h.recentLimit=v;}).setDesc(t('home.recentHint'));
}
