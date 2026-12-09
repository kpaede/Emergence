import {dateTime,t} from '../i18n';
import type {PanelContext} from '../ui/panel';
import {button} from '../ui/helpers';
import type {ShortcutRun} from './runs';
import {errorMessage} from '../util';
import {saveShortcutImage,safeResultName,type ShortcutOutput} from './outputs';

export function renderShortcutResults(host:HTMLElement,ctx:PanelContext):void{
 const runs=ctx.controller.shortcutRuns;if(!runs?.items.length)return;
 const section=host.createDiv({cls:'em-shortcut-results'});section.createEl('h4',{text:t('shortcuts.results')});
 for(const run of runs.items){
  const card=section.createDiv({cls:'em-shortcut-result'}),header=card.createDiv({cls:'em-shortcut-result-header'});header.createEl('strong',{text:run.name});
  const pending=['preparing','running','partial'].includes(run.status);card.createDiv({text:t(`shortcuts.status.${run.status}`),cls:pending?'em-shortcut-running':'em-muted'});
  card.createDiv({text:dateTime(run.updatedAt),cls:'em-muted em-caption'});
  if(run.progress)card.createDiv({text:run.progress,cls:'em-muted'});
  if(run.error)card.createDiv({text:run.error,cls:'em-error',attr:{role:'alert'}});
  if(run.status==='complete'&&!run.outputs.length)card.createDiv({text:t('shortcuts.emptyResult'),cls:'em-message',attr:{role:'status'}});
  renderShortcutOutputs(card,ctx,run);
  const actions=card.createDiv({cls:'em-actions'});button(actions,t(pending?'shortcuts.dismissRun':'shortcuts.removeResult'),()=>{void ctx.run(()=>runs.remove(run.id));});
 }
}
function savedOutput(host:HTMLElement,output:ShortcutOutput,ctx:PanelContext):void{
 if(!output.savedPath)return;
 const path=output.savedPath;host.createDiv({text:t('shortcuts.resultSaved',{path}),cls:'em-muted em-caption'});
 button(host,t('shortcuts.openSaved'),()=>{void ctx.run(()=>ctx.controller.app.workspace.openLinkText(path,'',false));});
}

export function renderShortcutOutputs(host:HTMLElement,ctx:PanelContext,run:ShortcutRun):void {
 const runs=ctx.controller.shortcutRuns!;
  for(const output of run.outputs){
   const block=host.createDiv({cls:'em-shortcut-output'});
   if(output.kind==='text')block.createEl('pre',{text:output.text,cls:'em-shortcut-response-text'});
   else block.createEl('img',{attr:{src:output.dataUrl,alt:output.name}});
   const actions=block.createDiv({cls:'em-actions'}),feedback=block.createDiv({cls:'em-muted em-caption',attr:{role:'status','aria-live':'polite'}});
   if(output.kind==='text')button(actions,t('shortcuts.copyResult'),()=>{void navigator.clipboard.writeText(output.text).then(()=>feedback.setText(t('shortcuts.resultCopied'))).catch(error=>{feedback.setText(errorMessage(error));feedback.addClass('em-error');});});
   const save=button(actions,t(output.kind==='image'?'shortcuts.saveImage':'shortcuts.saveText'),()=>{
    save.disabled=true;
    void (async()=>{
     const app=ctx.controller.app;
     if(output.kind==='image')output.savedPath=await saveShortcutImage(app,output,run.sourcePath||undefined);
     else {const filename=safeResultName(run.name)+' - '+t('shortcuts.response')+'.md';const path=await app.fileManager.getAvailablePathForAttachment(filename,run.sourcePath||undefined);await app.vault.create(path,output.text);output.savedPath=path;}
     await runs.saved();
    })().catch(error=>{feedback.setText(errorMessage(error));feedback.addClass('em-error');save.disabled=false;});
   },!!output.savedPath);
   savedOutput(block,output,ctx);
  }
}
