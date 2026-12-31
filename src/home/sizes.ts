import {Setting} from 'obsidian';
import {t} from '../i18n';
import type {SettingsContext} from '../ui/settings/context';
import {collectionName} from './model';

export function rowLimit(ctx:SettingsContext,label:string,value:number,set:(n:number)=>void){
 const row=new Setting(ctx.host).setName(label);
 row.addSlider(slider=>{
  slider.setLimits(1,50,1).setValue(value).setInstant(true).onChange(n=>{
   set(n);ctx.changed();
  });
  slider.sliderEl.setAttribute('aria-label',label);
 });
 return row;
}
export function sizeSettings(ctx:SettingsContext){
 const h=ctx.draft.home!;
 ctx.host.createEl('p',{text:t('home.sizeHint')});
 new Setting(ctx.host).setHeading().setName(t('home.areas'));
 for(const c of h.collections)rowLimit(ctx,collectionName(c),c.limit,v=>{c.limit=v;});
 new Setting(ctx.host).setHeading().setName(t('home.previews'));
 rowLimit(ctx,t('home.todo'),h.todo.previewLimit,v=>{h.todo.previewLimit=v;});
 rowLimit(ctx,t('home.read'),h.read.previewLimit,v=>{h.read.previewLimit=v;});
 rowLimit(ctx,t('home.recent'),h.recentLimit,v=>{h.recentLimit=v;}).setDesc(t('home.recentHint'));
}
