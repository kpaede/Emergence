import {FuzzySuggestModal,type App} from 'obsidian';
import {t} from '../i18n';
import type {AssignmentTarget} from './workbench';

export class ReaderAssignmentModal extends FuzzySuggestModal<AssignmentTarget>{
 constructor(app:App,private targets:AssignmentTarget[],private choose:(target:AssignmentTarget)=>void){super(app);this.setPlaceholder(t('companion.assignHeading'));}
 getItems():AssignmentTarget[]{return this.targets;}
 getItemText(target:AssignmentTarget):string{return target.title;}
 onChooseItem(target:AssignmentTarget):void{this.choose(target);}
}
