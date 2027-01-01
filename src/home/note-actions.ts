import {Keymap,Notice} from 'obsidian';
import type EmergencePlugin from '../main';
import {t} from '../i18n';
import {includesFolder} from './collections';
import type {Collection,QuickAction} from './model';
import {createNote,openNote,template} from './navigation';
import {folders,NameModal,Picker} from './settings';

export function addToCollection(plugin:EmergencePlugin,collection:Collection){
 const {app}=plugin;
 const ask=(folder:string)=>new NameModal(app,folder,async name=>{
  const current=plugin.settings.home?.collections.find(c=>c.id===collection.id);
  if(!current||current.tag!==collection.tag||!includesFolder(current,folder))throw new Error(t('home.changed'));
  const note=await createNote(app,folder,name,current.tag);
  // Cancelling the name dialog must not change the default destination.
  if(current.createFolder!==folder){
   const previous=current.createFolder;
   current.createFolder=folder;
   void plugin.controller.run(async()=>{
    try{await plugin.saveSettings();}
    catch(error){current.createFolder=previous;throw error;}
   });
  }
  void plugin.controller.run(()=>openNote(app,note));
 }).open();
 const folder=collection.createFolder;
 if(folder!==null&&includesFolder(collection,folder)&&(!folder||app.vault.getFolderByPath(folder))){
  ask(folder);return;
 }
 const choices=folders(app).filter(path=>includesFolder(collection,path));
 if(!choices.length){new Notice(t('home.untaggedFolder'));return;}
 new Picker(app,choices,ask).open();
}

export function useTemplate(plugin:EmergencePlugin,action:QuickAction,control:HTMLButtonElement,event:MouseEvent){
 const create=(folder:string)=>{
  control.disabled=true;
  void plugin.controller.run(async()=>{
   try{await template(plugin.app,{...action,folder},Keymap.isModEvent(event));}
   finally{control.disabled=false;}
  });
 };
 if(action.folder===null)new Picker(plugin.app,folders(plugin.app),create).open();
 else create(action.folder);
}
