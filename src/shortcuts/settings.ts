import {t} from '../i18n';
import {button,input} from '../ui/helpers';
import {clone,errorMessage} from '../util';
import {shortcutLabel,validateShortcuts,type ShortcutAction} from './model';

export interface ShortcutSettingsContext {
 host:HTMLElement;
 actions():readonly ShortcutAction[];
 save(actions:ShortcutAction[]):Promise<void>;
}
/** Each completed form saves immediately; incomplete forms never enter shared settings. */
export function shortcutSettings(ctx:ShortcutSettingsContext):()=>void{
 let editing:ShortcutAction|undefined,busy=false,disposed=false,message='',failed=false;
 const root=ctx.host.createDiv({cls:'em-shortcut-settings'});
 const save=async(actions:ShortcutAction[],success:string)=>{
  if(busy||disposed)return;
  try{
   validateShortcuts(actions);busy=true;
   for(const control of root.querySelectorAll<HTMLInputElement|HTMLButtonElement|HTMLSelectElement>('input,button,select'))control.disabled=true;
   root.querySelector('[role=status]')?.setText(t('shortcuts.saving'));
   await ctx.save(actions);editing=undefined;message=success;failed=false;
  }catch(error){message=errorMessage(error);failed=true;}
  finally{busy=false;if(!disposed)render();}
 };
 const form=(host:HTMLElement,action:ShortcutAction,isNew:boolean)=>{
  const editor=host.createEl('form',{cls:'em-shortcut-form'});
  editor.createEl('h4',{text:t(isNew?'shortcuts.new':'shortcuts.edit')});
  const name=input(editor,t('shortcuts.name'),action.name,value=>{action.name=value;update();});
  name.setAttribute('maxlength','300');name.setAttribute('required','');
  editor.createDiv({text:t('shortcuts.nameHelp'),cls:'em-muted em-caption'});
  const label=input(editor,t('shortcuts.label'),action.label,value=>{action.label=value;update();});label.setAttribute('maxlength','120');
  editor.createDiv({text:t('shortcuts.labelHelp'),cls:'em-muted em-caption'});
  const preview=editor.createDiv({cls:'em-shortcut-button-preview'});preview.createSpan({text:t('shortcuts.buttonPreview'),cls:'em-muted em-caption'});
  const sample=preview.createEl('button',{attr:{type:'button',tabindex:'-1','aria-disabled':'true'}});sample.onclick=event=>event.preventDefault();
  const actions=editor.createDiv({cls:'em-actions'}),submit=actions.createEl('button',{text:t(isNew?'shortcuts.addSave':'shortcuts.save'),cls:'mod-cta',attr:{type:'submit'}});
  button(actions,t('common.cancel'),()=>{editing=undefined;message='';failed=false;render();});
  const update=()=>{label.setAttribute('placeholder',action.name.trim()||t('shortcuts.namePlaceholder'));sample.setText(shortcutLabel(action)||t('shortcuts.namePlaceholder'));submit.disabled=!action.name.trim();};update();
  editor.onsubmit=event=>{event.preventDefault();if(!action.name.trim())return;const next={...action,name:action.name.trim(),label:action.label.trim()},saved=ctx.actions();void save(isNew?[...saved,next]:saved.map(item=>item.id===next.id?next:clone(item)),t('shortcuts.saved'));};
  name.focus();
 };
 const render=()=>{
  root.empty();root.createEl('p',{text:t('shortcuts.settingsHelp'),cls:'em-muted'});
  const actions=ctx.actions();
  if(!actions.length&&!editing)root.createDiv({text:t('shortcuts.empty'),cls:'em-muted em-shortcut-empty'});
  for(const action of actions){
   const card=root.createDiv({cls:'em-shortcut-card'});card.dataset.emShortcutSetting=action.id;
   if(editing?.id===action.id){form(card,editing,false);continue;}
   const header=card.createDiv({cls:'em-shortcut-card-header'}),summary=header.createDiv({cls:'em-shortcut-card-summary'});
   summary.createEl('strong',{text:shortcutLabel(action)});
   if(action.label.trim()&&action.label.trim()!==action.name.trim())summary.createDiv({text:action.name,cls:'em-muted em-caption'});
   const tools=header.createDiv({cls:'em-actions'});
   button(tools,t('shortcuts.edit'),()=>{editing=clone(action);message='';render();},!!editing);
   button(tools,t('shortcuts.remove'),()=>{void save(ctx.actions().filter(item=>item.id!==action.id).map(item=>clone(item)),t('shortcuts.removed'));},!!editing);
  }
  if(editing&&!actions.some(action=>action.id===editing!.id))form(root.createDiv({cls:'em-shortcut-card'}),editing,true);
  if(!editing){const add=button(root.createDiv({cls:'em-actions'}),t('shortcuts.add'),()=>{editing={id:crypto.randomUUID(),name:'',label:''};message='';render();},actions.length>=50);add.dataset.emShortcutAdd='';}
  root.createDiv({text:message,cls:failed?'em-error':'em-muted',attr:{role:'status','aria-live':'polite'}});
 };
 render();return ()=>{disposed=true;root.remove();};
}
