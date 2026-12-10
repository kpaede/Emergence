import {Notice,type App,type TFile} from 'obsidian';
import {t} from '../i18n';
import type {HistorySnapshot} from '../mermaid/history';

/** In-memory editor state; never put unsent drafts into Obsidian's layout JSON. */
export interface DiagramSession {source:string;history:HistorySnapshot;binding?:{path:string;index:number};selected?:string[];focus?:string;showSource?:boolean}
interface Editor {app:App;source:string;openBlock(file:TFile,index:number):Promise<void>;newDraft(source:string):Promise<void>}
export async function restoreDiagram(editor:Editor,snapshot:DiagramSession):Promise<void>{
 const file=snapshot.binding&&editor.app.vault.getFileByPath(snapshot.binding.path);
 if(file&&snapshot.binding){
  try{await editor.openBlock(file,snapshot.binding.index);if(editor.source===snapshot.source)return;}catch{/* Recover the draft without overwriting a changed or removed original. */}
 }
 if(snapshot.binding)new Notice(t('settings.diagramRecovered'));
 await editor.newDraft(snapshot.source);
}
