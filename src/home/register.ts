import {registerFolderTemplates} from './folder-templates';
import type EmergencePlugin from '../main';
import {localizedCommand} from '../i18n/commands';
import {HOME,HomeActivation} from './activation';
import {HomeView} from './view';
import {movePaths} from './model';

export class Home {
 readonly activation:HomeActivation;
 constructor(private plugin:EmergencePlugin){
  this.activation=new HomeActivation(plugin.app.workspace,()=>plugin.settings.home,leaf=>leaf.view instanceof HomeView);
  plugin.register(()=>this.activation.dispose());
  registerFolderTemplates(plugin);
  plugin.registerView(HOME,leaf=>new HomeView(leaf,plugin));
  localizedCommand(plugin,'home.open',{id:'open-home',checkCallback:checking=>{
   if(!plugin.settings.home?.enabled)return false;
   if(!checking)void plugin.controller.run(()=>this.activation.open());
   return true;
  }});
  plugin.registerEvent(plugin.app.vault.on('rename',(file,old)=>{
   const h=plugin.settings.home;
   if(h&&movePaths(h,old,file.path)){this.refresh();void plugin.controller.run(()=>plugin.saveSettings());}
  }));
 }
 refresh(){
  for(const leaf of this.plugin.app.workspace.getLeavesOfType(HOME)){
   const view=leaf.view;
   if(view instanceof HomeView)void this.plugin.controller.run(()=>view.refresh());
  }
 }
}
