import {Menu,setIcon} from 'obsidian';
import {t} from '../i18n';
import {errorMessage} from '../util';
import type {PanelContext} from '../ui/panel';
import {agencyState} from './state';
import {changeMode,feedsFor} from './chat';
import {canResume,historyMode,sessionTurns} from './session';
import {isModel} from './cli/model';
import {contextOptions} from './cli/gemini-model';
import {listGeminiModels} from './cli/catalog';

/** Model and context are feed preferences. Fetch metadata only on an explicit click. */
export function chatPicker(host:HTMLElement,ctx:PanelContext,busy:boolean){
 const state=agencyState(ctx.state),feed=state.chat,api=state.executor==='gemini-api';
 if(state.task!=='ask'||!feed||(!isModel(state.executor)&&state.drafts.ask.runOnly))return;
 if(api||state.executor==='gemini-cli')modelButton(host,ctx,busy);
 const turns=feedsFor(ctx.controller.shortcutRuns?.items??[]).get(feed.id)??[];
 const options:Record<string,string>=contextOptions();
 if(canResume(state.executor)){

  const previous=sessionTurns(turns,state.executor);
  options.native=t(previous.length?'agency.sessionResume':'agency.sessionStart');
 }
 const context=host.createEl('select',{cls:'em-agency-chat-context',attr:{'aria-label':t('agency.contextMode')}});
 context.createEl('option',{value:'none',text:t('agency.freeChat')});
 const group=context.createEl('optgroup',{attr:{label:t('agency.withContext')}});
 for(const value of ['native','last','full'])if(options[value])group.createEl('option',{value,text:options[value]});
 context.value=historyMode(feed,state.executor,ctx.controller.settings());
 context.title=t(context.value==='native'?'agency.sessionHelp':'agency.feedHelp');
 context.disabled=busy;
 context.onchange=()=>{
  const mode=context.value;
  if(mode==='last'||mode==='none'||mode==='full'||mode==='native'&&canResume(state.executor)){
   changeMode(state,mode,turns);
   state.drafts.ask.includePrevious=false;state.drafts.ask.continueConversation=false;ctx.repaint();
  }
 };
}
function modelButton(host:HTMLElement,ctx:PanelContext,busy:boolean){
 const state=agencyState(ctx.state),feed=state.chat!,api=state.executor==='gemini-api';
 const settings=ctx.controller.settings(),config=api?settings.geminiApi:settings.gemini;
 if(!config?.enabled)return;
 const selected=(api?feed.apiModel:feed.cliModel)??config.model;
 const secret=config.secretId;
 const button=host.createEl('button',{cls:'em-agency-model em-agency-feed-model',attr:{
  type:'button','aria-haspopup':'menu','data-em-focus':'agency-feed-model',
  'aria-label':t('agency.modelPicker')+' · '+(selected||t('agency.cliDefault')),
  title:t(secret?'agency.modelPicker':'agency.cliListHelp')
 }});
 const label=button.createSpan({text:selected||t('agency.cliDefault'),cls:'em-agency-model-label'});
 if(secret)setIcon(button.createSpan({attr:{'aria-hidden':'true'}}),'chevron-down');
 button.disabled=busy||!secret;
 const show=async(event:MouseEvent)=>{
  if(!secret)return;
  const controller=new AbortController(),cancel=()=>controller.abort();
  ctx.signal?.addEventListener('abort',cancel,{once:true});
  button.disabled=true;label.setText(t('agency.loadingModels'));
  try{
   const models=await listGeminiModels(ctx.controller.app,secret,controller.signal);
   if(controller.signal.aborted||state.chat!==feed||!ctx.isCurrent())return;
   if(!models.length)throw Error(t('agency.noModels'));
   const menu=new Menu();
   const add=(id:string)=>menu.addItem(item=>item.setTitle(id||t('agency.cliDefault')).setChecked(id===selected).onClick(()=>{
    if(api)feed.apiModel=id;else feed.cliModel=id;
    state.error=undefined;ctx.repaint();
   }));
   if(!api)add('');
   for(const id of models)add(id);
   const hide=()=>menu.hide();
   ctx.signal?.addEventListener('abort',hide,{once:true});
   menu.onHide(()=>ctx.signal?.removeEventListener('abort',hide));
   menu.showAtMouseEvent(event);
  }catch(error){
   if(!controller.signal.aborted&&state.chat===feed&&ctx.isCurrent()){state.error=errorMessage(error);ctx.repaint();}
  }finally{
   ctx.signal?.removeEventListener('abort',cancel);
   label.setText(selected||t('agency.cliDefault'));button.disabled=busy;
  }
 };
 button.onclick=event=>{void show(event);};
}
