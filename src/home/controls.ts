import {setIcon,setTooltip} from 'obsidian';
import {t} from '../i18n';

export function iconAction(host:HTMLElement,icon:string,label:string,action:(event:MouseEvent)=>void){
 const control=host.createEl('button',{type:'button'});
 control.onclick=action;
 control.addClass('clickable-icon','em-home-icon');
 control.setAttribute('aria-label',label);
 setIcon(control,icon);setTooltip(control,label);
 return control;
}
export function settingsAction(host:HTMLElement,title:string,action:()=>void){
 return iconAction(host,'settings',title+' · '+t('home.configure'),action);
}
export function emptyState(host:HTMLElement,message:string){
 return host.createDiv({cls:'em-home-muted em-home-empty',text:message});
}

export function sectionHeader(host:HTMLElement,title:string){
 const header=host.createDiv({cls:'em-home-line em-home-header'});
 header.createEl('h3',{text:title});
 return header;
}

export function externalAction(host:HTMLElement,label:string,action:()=>void,link=false){
 const control=host.createEl('button',{text:label,type:'button'});
 if(link)control.addClass('em-home-link');
 control.onclick=action;
 setIcon(control.createSpan({attr:{'aria-hidden':'true'}}),'arrow-up-right');
 return control;
}
