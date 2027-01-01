import {normalizePath,type App} from 'obsidian';
import {t} from '../i18n';
import {notePath} from './model';
import {createNote} from './navigation';

/** Respect Obsidian's new-note location, including "same folder". */
export function createScratch(app:App,source:string,custom?:{folder:string;name:string}){
 if(custom)return createNote(app,custom.folder,custom.name);
 const base=t('home.scratch');
 const parent=app.fileManager.getNewFileParent(source,base+'.md');
 const folder=parent.isRoot()?'':parent.path;
 let name=base,index=1;
 while(app.vault.getAbstractFileByPath(normalizePath(notePath(folder,name))))name=base+' '+index++;
 return createNote(app,folder,name);
}
