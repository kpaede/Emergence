import {Menu} from 'obsidian';
import {answerText} from './answer-text';
import {dateTime,t} from '../i18n';
import type {AnalysisResult,GraphSnapshot} from '../types';
import {button} from '../ui/helpers';
import {iconButton,type PanelContext} from '../ui/panel';
import {renderFieldIdeas,renderIdeaUndo} from '../ui/panels/field-ideas';
import {renderIdeaFields} from '../ui/panels/idea-fields';
import {renderReview} from '../ui/panels/review';
import {saveShortcutImage,type ShortcutOutput} from '../shortcuts/outputs';
import type {ShortcutRun} from '../shortcuts/runs';
import {agencyState,type AgencyTask} from './state';
import {errorMessage} from '../util';

export function taskForRun(run:ShortcutRun):AgencyTask {return run.agency?.task??(run.input==='fieldIdeas'?'ideas':'ask');}
export function visibleIdeaIds(analysis:AnalysisResult,graph:GraphSnapshot,hideConnected:boolean):Set<string>{
 return new Set(analysis.suggestions.filter(s=>s.status==='pending'&&(!hideConnected||!graph.edges.some(edge=>edge.layer==='breadcrumbs'&&
  (edge.source===analysis.source&&edge.target===s.target||edge.target===analysis.source&&edge.source===s.target)))).map(s=>s.id));
}
/** A single answer with previous/next navigation, shared by both task modes. */
export function renderAgencyResults(host:HTMLElement,ctx:PanelContext):void {
 const c=ctx.controller,state=agencyState(ctx.state),store=c.shortcutRuns;
 const runs=(store?.items??[]).filter(run=>taskForRun(run)===state.task).slice().reverse();
 const section=host.createDiv({cls:'em-agency-results',attr:{'aria-label':t('agency.results')}});
 const id=state.displayed?.[state.task]??state.selectedRun;
 const run=runs.find(run=>run.id===id)??runs.at(-1);
 if(!run){
  ctx.answers?.clear();
  if(state.task==='ideas'&&c.review.analysis){
   const targets=section.createDiv({cls:'em-agency-idea-targets'});targets.hidden=true;
   renderIdeas(section.createDiv({cls:'em-agency-result-body'}),ctx,targets);return;
  }
  section.createDiv({text:t(state.task==='ask'?'agency.emptyAsk':'agency.emptyIdeas'),cls:'em-agency-empty em-muted'});return;
 }
 state.selectedRun=run.id;(state.displayed??={})[state.task]=run.id;c.agencySelectedRun=run.id;
 const index=runs.indexOf(run),header=section.createDiv({cls:'em-agency-result-nav'});
 const busy=!!c.abort||!!state.busy||c.applyingIdea||!!ctx.state.analysis.ideaEdit;
 const navigate=(offset:number)=>{const target=runs[index+offset];if(!target)return;void ctx.run(()=>{
  (state.displayed??={})[state.task]=target.id;state.selectedRun=target.id;c.selectAgencyRun(target);ctx.state.analysis.selectedIdea=undefined;ctx.state.analysis.targetChoice=undefined;
 });};
 const older=iconButton(header,'arrow-left',t('agency.olderAnswer'),()=>navigate(-1));older.disabled=busy||index===0;older.dataset.emFocus='agency-older';
 const heading=header.createDiv({cls:'em-agency-result-heading'});heading.createSpan({text:`${index+1} / ${runs.length} · ${run.name}`,attr:{title:dateTime(run.startedAt)}});
 const hasText=run.outputs.some(output=>output.kind==='text')||run.answerEdit!==undefined;
 if(!hasText||run.agency?.review?.analysis.status==='complete')ctx.answers?.clear();
 if(hasText&&(!run.agency?.review||run.agency.review.analysis.status!=='complete'))answerModes(heading,ctx);
 const newer=iconButton(header,'arrow-right',t('agency.newerAnswer'),()=>navigate(1));newer.disabled=busy||index===runs.length-1;newer.dataset.emFocus='agency-newer';
 const targets=section.createDiv({cls:'em-agency-idea-targets'});targets.hidden=true;
 const content=section.createDiv({cls:'em-agency-result-body',attr:{'data-em-run-id':run.id}});
 content.onscroll=()=>{(state.resultScroll??={})[run.id]=content.scrollTop;};
 if(run.agency?.prompt&&!run.agency.runOnly)content.createDiv({text:run.agency.prompt,cls:'em-agency-question'});
 if(run.status!=='complete')content.createDiv({text:run.agency?.executor==='local'&&run.status==='running'?t('agency.localRunning'):t(`shortcuts.status.${run.status}`),cls:'em-muted em-caption',attr:{role:'status','aria-live':'polite'}});
 if(run.progress)content.createDiv({text:run.progress,cls:'em-muted'});
 if(run.error)content.createDiv({text:run.error,cls:'em-error',attr:{role:'alert'}});
 const review=run.agency?.review;
 if(review){
  if(run.agency?.reviewInvalidated)content.createDiv({text:t('agency.configurationChanged'),cls:'em-muted'});
  if(c.review.analysis?.id!==review.analysis.id&&!c.abort&&!c.applyingIdea){c.syncAgencyReview();c.review.restore(review);}
  if(c.review.analysis?.id===review.analysis.id){
   if(review.analysis.source===c.activePath)renderIdeas(content,ctx,targets);
   else {content.createDiv({text:t('agency.openSource',{path:review.analysis.source}),cls:'em-muted'});button(content,t('agency.openSourceAction'),()=>{void ctx.run(()=>c.app.workspace.openLinkText(review.analysis.source,'',false));});}
  }
 }
 if(!review||review.analysis.status!=='complete'){
  if(hasText){if(ctx.answers)ctx.answers.render(content,run,state.answerMode??'live',ctx);else content.createDiv({text:answerText(run),cls:'em-agency-answer'});}
  for(const output of run.outputs)if(output.kind==='image')renderOutput(content,output,run,ctx);
 }
 if(run.status==='complete'&&!review&&!run.outputs.length)content.createDiv({text:t('shortcuts.emptyResult'),cls:'em-muted',attr:{role:'status'}});
 const research=review?.analysis??run.agency;
 for(const source of research?.webSearch?.sources??[])content.createEl('a',{text:source.title,cls:'external-link em-agency-citation',attr:{href:source.url,target:'_blank',rel:'noopener noreferrer',title:source.snippet}});
 for(const source of research?.wikipedia?.sources??[])content.createEl('a',{text:source.title,cls:'external-link em-agency-citation',attr:{href:source.url,target:'_blank',rel:'noopener noreferrer',title:source.excerpt}});
 content.scrollTop=state.resultScroll?.[run.id]??0;
}
function renderOutput(host:HTMLElement,output:ShortcutOutput,run:ShortcutRun,ctx:PanelContext):void {
 const block=host.createDiv({cls:'em-shortcut-output'});
 if(output.kind==='text'){block.createDiv({text:output.text,cls:'em-agency-answer'});return;}
 block.createEl('img',{attr:{src:output.dataUrl,alt:output.name}});
 const save=iconButton(block,'download',t('shortcuts.saveImage'),()=>{save.disabled=true;void ctx.run(async()=>{
  try{output.savedPath=await saveShortcutImage(ctx.controller.app,output,run.sourcePath||undefined);await ctx.controller.shortcutRuns?.saved();}catch(error){save.disabled=false;throw error;}
 });});save.disabled=!!output.savedPath;
}
function renderIdeas(host:HTMLElement,ctx:PanelContext,targets:HTMLElement):void {
 const c=ctx.controller,analysis=c.review.analysis;if(!analysis||analysis.source!==c.activePath)return;
 const state=agencyState(ctx.state),row=host.createEl('label',{cls:'em-check-row em-agency-connected'}),box=row.createEl('input',{type:'checkbox'});box.checked=state.hideConnected??true;row.appendText(t('agency.hideConnected'));box.dataset.emFocus='agency-hide-connected';box.onchange=()=>{state.hideConnected=box.checked;ctx.repaint();};
 const visible=visibleIdeaIds(analysis,c.graph.snapshot,box.checked);
 if(analysis.associative||analysis.perField){renderFieldIdeas(host,ctx,visible);targets.hidden=false;renderIdeaFields(targets,ctx,visible);}
 else {void renderReview({...ctx,host}).catch(error=>{if(ctx.isCurrent())host.createDiv({text:errorMessage(error),cls:'em-error'});});renderIdeaUndo(host,ctx);}
}

function answerModes(host:HTMLElement,ctx:PanelContext):void {
 const state=agencyState(ctx.state),mode=state.answerMode??'live';
 const toggle=iconButton(host,mode==='read'?'pencil':'book-open',t(mode==='read'?'agency.editAnswer':'agency.readAnswer'),()=>{state.answerMode=mode==='read'?'live':'read';ctx.repaint();});toggle.dataset.emFocus='agency-answer-reading';
 const options=iconButton(host,'more-vertical',t('agency.answerView'),()=>{});options.dataset.emFocus='agency-answer-view';options.setAttribute('aria-haspopup','menu');
 options.onclick=event=>{
  const menu=new Menu();for(const [value,title,icon]of [['read','agency.readAnswer','book-open'],['live','agency.liveAnswer','pencil'],['source','agency.answerSource','code']] as const)
   menu.addItem(item=>item.setTitle(t(title)).setIcon(icon).setChecked(mode===value).onClick(()=>{state.answerMode=value;ctx.repaint();}));
  const close=()=>menu.hide();ctx.signal?.addEventListener('abort',close,{once:true});menu.onHide(()=>ctx.signal?.removeEventListener('abort',close));menu.showAtMouseEvent(event);
 };
}
