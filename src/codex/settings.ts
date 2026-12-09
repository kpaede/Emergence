import {Setting} from 'obsidian';
import {t} from '../i18n';
import {errorMessage} from '../util';
import type {SettingsContext} from '../ui/settings/context';
import {codexAvailable} from './desktop';

export function codexSettings(ctx:SettingsContext):void {
 const {host,draft}=ctx;
 new Setting(host).setName('Codex CLI').setHeading();
 host.createDiv({text:t('codex.disclosure'),cls:'em-muted'});
 if(!codexAvailable()){host.createDiv({text:t('codex.desktopOnly'),cls:'em-muted'});return;}
 const current=()=>draft.codex??={enabled:false,executable:'codex',model:''};
 new Setting(host).setName(t('codex.enable')).setDesc(t('codex.enableHelp')).addToggle(toggle=>toggle.setValue(draft.codex?.enabled??false).onChange(value=>{current().enabled=value;ctx.changed();}));
 new Setting(host).setName(t('codex.executable')).setDesc(t('codex.executableHelp')).addText(text=>text.setPlaceholder('codex').setValue(draft.codex?.executable??'codex').onChange(value=>{current().executable=value.trim();ctx.changed();}));
 const modelRow=new Setting(host).setName(t('common.model')).setDesc(t('codex.modelHelp'));
 modelRow.addText(text=>text.setValue(draft.codex?.model??'').onChange(value=>{current().model=value.trim();ctx.changed();}));
 const abort=new AbortController();ctx.register?.(()=>abort.abort());
 new Setting(host).setName(t('codex.check')).setDesc(t('codex.checkHelp')).addButton(button=>button.setButtonText(t('settings.check_now')).onClick(()=>{
  button.setDisabled(true);
  void (async()=>{
   const models=await ctx.controller.checkCodex(current(),abort.signal);
   if(abort.signal.aborted)return;
   modelRow.controlEl.empty();modelRow.addDropdown(dropdown=>{
    dropdown.addOption('',t('codex.defaultModel'));for(const model of models)dropdown.addOption(model.model,model.name);
    const selected=current().model;if(selected&&!models.some(model=>model.model===selected))dropdown.addOption(selected,selected);
    dropdown.setValue(selected).onChange(value=>{current().model=value;ctx.changed();});
   });ctx.report(t('codex.connected',{count:models.length}));
  })().catch(error=>{if(!abort.signal.aborted)ctx.report(errorMessage(error),true);}).finally(()=>{button.setDisabled(false);});
 }));
}
