import {Component} from 'obsidian';
import {t} from '../i18n';
import type {CompanionDocument} from './model';

interface NoteActions {create():void}
/** Creation belongs to the companion document; free thoughts are included in it. */
export class CompanionNoteActions extends Component{
 readonly root:HTMLElement;private primary:HTMLButtonElement;
 constructor(host:HTMLElement,actions:NoteActions){
  super();this.root=host.createDiv({cls:'em-companion-note-actions'});this.root.hidden=true;
  this.primary=this.root.createEl('button');this.primary.onclick=()=>actions.create();this.register(()=>this.root.remove());
 }
 render(document:CompanionDocument|undefined):void{
  this.root.hidden=!document?.outlineOnly;if(!document?.outlineOnly)return;
  this.primary.setText(t('companion.create'));this.primary.dataset.companionAction='create-companion';
 }
}
