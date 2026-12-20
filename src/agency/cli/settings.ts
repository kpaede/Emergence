import {Platform,Setting,SecretComponent} from 'obsidian';
import type {SettingsContext} from '../../ui/settings/context';
import {disclosure} from '../../ui/panel';
import {t} from '../../i18n';
import {errorMessage} from '../../util';
import {providers,type CliId} from './model';
import {checkProgram} from './program';

export function cliSettings(ctx:SettingsContext,id:CliId){
 const {key,name,provider}=providers[id];
 const command=id==='antigravity-cli'&&Platform.isMacOS?'/opt/homebrew/bin/agy':providers[id].command;
 const host=disclosure(ctx.host,name,false,id);
 host.createDiv({cls:'em-muted',text:t('agency.cliDisclosure',{provider})});
 if(!Platform.isDesktopApp){host.createDiv({text:t('agency.cliDesktop'),cls:'em-muted'});return;}
 const current=():import('./model').CliSettings=>ctx.draft[key]??={enabled:false,model:'',executable:command};
 new Setting(host).setName(t('agency.cliEnable')).addToggle(toggle=>toggle.setValue(!!ctx.draft[key]?.enabled).onChange(value=>{current().enabled=value;ctx.changed();}));
 new Setting(host).setName(t('agency.cliPath')).setDesc(t('agency.cliPathHelp')).addText(input=>input.setPlaceholder(command).setValue(ctx.draft[key]?.executable??command).onChange(value=>{current().executable=value.trim();ctx.changed();}));
 new Setting(host).setName(t('common.model')).setDesc(t('agency.cliModel')).addText(input=>input.setValue(ctx.draft[key]?.model??'').onChange(value=>{current().model=value.trim();ctx.changed();}));
 if(id==='gemini-cli'){
  const secret=new Setting(host).setName(t('agency.apiKey')).setDesc(t('agency.geminiCliHelp')+' '+t('agency.cliListHelp'));
  new SecretComponent(ctx.controller.app,secret.controlEl).setValue(ctx.draft.gemini?.secretId??'').onChange(value=>{
   current().secretId=value??'';ctx.changed();
  });
 }
 const abort=new AbortController();ctx.register?.(()=>abort.abort());
 new Setting(host).setName(t('agency.cliCheck')).addButton(b=>b.setButtonText(t('settings.check_now')).onClick(()=>{
  b.setDisabled(true);
  void checkProgram(id,ctx.draft[key]??{enabled:false,model:'',executable:command},abort.signal).then(path=>{if(!abort.signal.aborted)ctx.report(t('agency.cliChecked',{name,path}));}).catch(error=>{
   if(!abort.signal.aborted)ctx.report(errorMessage(error),true);
  }).finally(()=>b.setDisabled(false));
 }));
}
