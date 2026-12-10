import {Platform} from 'obsidian';
import {t} from '../i18n';
import type {PanelContext,PanelState} from '../ui/panel';
import {input} from '../ui/helpers';
import {hasPromptDraft,savePromptDraft} from '../ui/panels/analysis-profile';
import {webSearchRequest} from '../ui/web-search';
import {wikipediaRequest} from '../ui/wikipedia';
import {shortcutContextInputs,shortcutLabel,type ShortcutPrompt} from './model';
import {prepareShortcutPrompt} from './prompt';
import {launchShortcut} from './launch';
import {assert,errorMessage} from '../util';
import type {ShortcutRun} from './runs';
import {shortcutPayload} from './payload';

export function appleShortcutsAvailable():boolean{return Platform.isMacOS||Platform.isIosApp;}
export function openShortcut(url:string):void{window.open(url);}
interface LaunchState {busy:boolean;message:string;error:boolean}
const launches=new WeakMap<PanelState,LaunchState>();

/** Prompt, exclusive context choices, then the buttons that send the current composition. */
export function renderShortcutLaunchers(host:HTMLElement,ctx:PanelContext):void{
 const configured=ctx.controller.settings().shortcuts??[];if(!configured.length)return;
 const group=host.createDiv({cls:'em-shortcut-launchers'});group.createEl('h4',{text:t('shortcuts.title')});
 if(!appleShortcutsAvailable()){group.createDiv({text:t('shortcuts.appleOnly'),cls:'em-muted'});return;}
 const draft=ctx.state.analysis.shortcutPrompt??={input:'prompt',text:''};
 if(draft.input==='noteLink')draft.input='prompt';
 let state=launches.get(ctx.state);if(!state){state={busy:false,message:'',error:false};launches.set(ctx.state,state);}const launch=state;
 const signal=ctx.signal??new AbortController().signal;
 const composer=group.createDiv({cls:'em-shortcut-composer'});
 const text=input(composer,t('shortcuts.prompt'),draft.text,value=>{draft.text=value;sync();},true) as HTMLTextAreaElement;text.rows=3;text.placeholder=t('shortcuts.promptPlaceholder');text.dataset.emFocus='shortcut-prompt';text.dataset.emShortcutPrompt='';
 const choices=composer.createEl('fieldset',{cls:'em-shortcut-context'});choices.createEl('legend',{text:t('shortcuts.context')});
 const name='em-shortcut-context-'+crypto.randomUUID(),radios:HTMLInputElement[]=[];
 for(const mode of shortcutContextInputs){
  const label=choices.createEl('label',{cls:'em-shortcut-context-option'}),radio=label.createEl('input',{attr:{type:'radio',name,value:mode}});label.createSpan({text:t(`shortcuts.choice.${mode}`)});radio.dataset.emShortcutInput=mode;radio.dataset.emFocus='shortcut-context-'+mode;radios.push(radio);
  radio.onchange=()=>{if(radio.checked){draft.input=mode;draft.context=mode;launch.message='';launch.error=false;sync();}};
 }
 const runOnlyLabel=composer.createEl('label',{cls:'em-shortcut-run-only'}),runOnly=runOnlyLabel.createEl('input',{attr:{type:'checkbox'}});runOnly.dataset.emShortcutRunOnly='';runOnly.dataset.emFocus='shortcut-run-only';runOnlyLabel.createSpan({text:t('shortcuts.choice.none')});
 runOnly.onchange=()=>{if(runOnly.checked){if(draft.input!=='none'&&draft.input!=='noteLink')draft.context=draft.input;draft.input='none';}else draft.input=draft.context??'prompt';launch.message='';launch.error=false;sync();};
 const hint=composer.createDiv({cls:'em-muted em-caption'});
 const actions=group.createDiv({cls:'em-actions'}),buttons:HTMLButtonElement[]=[];
 const status=group.createDiv({cls:'em-muted em-caption',attr:{role:'status','aria-live':'polite'}});
 for(const action of configured){
  const button=actions.createEl('button',{text:shortcutLabel(action),attr:{type:'button'}});button.dataset.emShortcut=action.id;buttons.push(button);
  button.onclick=()=>{
   if(launch.busy||signal.aborted)return;
   const prompt:ShortcutPrompt={...draft};launch.busy=true;launch.error=false;launch.message=t('shortcuts.preparing');sync();
   const runs=ctx.controller.shortcutRuns;let run:ShortcutRun|undefined;
   void (async()=>{
    if(prompt.input!=='none'&&prompt.input!=='prompt')ctx.controller.captureActive();
    const path=ctx.controller.activePath;
    if(runs)run=await runs.begin(action,path,prompt.input,'shortcut');
    let content:string|undefined;
    if(prompt.input!=='none'){
     const research={wikipedia:wikipediaRequest(ctx.state.analysis,path),web:webSearchRequest(ctx.state.analysis,path)};
     if(prompt.input==='fieldIdeas'&&hasPromptDraft(ctx))await savePromptDraft(ctx);
     if(prompt.input!=='prompt')assert(ctx.controller.activePath===path,t('shortcuts.sourceChanged'));
     content=await prepareShortcutPrompt(ctx.controller,prompt,research,signal);
    }
    const callbacks=runs&&run?runs.callbacks(run,ctx.controller.app.vault.getName()):undefined;
    if(content!==undefined)content=shortcutPayload(prompt,content,callbacks);
    if(signal.aborted){if(runs&&run)await runs.fail(run,'',true);return;}
    if(runs&&run)await runs.running(run);
    const started=await launchShortcut(action,content,signal,openShortcut,callbacks);
    if(!started&&runs&&run){await runs.fail(run,'',true);return;}
    if(!signal.aborted)launch.message=t('shortcuts.started',{name:shortcutLabel(action)});
   })().catch(async(error:unknown)=>{if(runs&&run)try{await runs.fail(run,error,signal.aborted);}catch{/* Keep the original error visible when local persistence also fails. */}if(!signal.aborted){launch.message=errorMessage(error);launch.error=true;}}).finally(()=>{launch.busy=false;if(!signal.aborted){sync();ctx.repaint();}});
  };
 }
 const sync=()=>{
  const none=draft.input==='none',empty=draft.input==='prompt'&&!draft.text.trim();
  text.closest<HTMLElement>('label')!.hidden=none;text.disabled=launch.busy;
  choices.hidden=none;runOnly.checked=none;runOnly.disabled=launch.busy;
  text.previousElementSibling?.setText(t(draft.input==='prompt'?'shortcuts.prompt':'shortcuts.additionalPrompt'));
  for(const radio of radios){radio.checked=radio.value===(none?draft.context??'prompt':draft.input);radio.disabled=launch.busy;radio.closest('label')?.classList.toggle('is-selected',radio.checked);}
  hint.setText(t(`shortcuts.inputHelp.${draft.input}`));
  for(const button of buttons){button.disabled=empty||launch.busy;button.title=t(empty?'shortcuts.enterPrompt':`shortcuts.input.${draft.input}`);}
  status.setText(launch.message);status.classList.toggle('em-error',launch.error);
 };sync();
}
