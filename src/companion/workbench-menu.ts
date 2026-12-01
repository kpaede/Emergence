import type {Menu} from 'obsidian';
import {t} from '../i18n';
import type {CompanionDocument} from './model';
import {freeThoughts} from './workbench';

export function addFreeThoughtsVisibilityItem(menu:Menu,document:CompanionDocument,apply:(visible:boolean)=>void):void{
 if(document.outlineOnly||!freeThoughts(document))return;
 const show=!!document.freeThoughtsHidden;
 menu.addItem(item=>item.setTitle(t(show?'companion.showFreeThoughts':'companion.hideFreeThoughts')).setIcon(show?'eye':'eye-off').onClick(()=>apply(show)));
}
