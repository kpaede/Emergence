import {Modal,type App} from 'obsidian';
import type {EmergenceController} from '../controller';
import {t} from '../i18n';

/** Local diagnostics are shown only when requested from Obsidian's pane menu. */
export class OperationalStatusModal extends Modal {
 private unsubscribe?:()=>void;
 constructor(app:App,private controller:EmergenceController){super(app);}
 onOpen():void{
  this.setTitle(t('common.show_operational_status'));
  this.unsubscribe?.();this.render();this.unsubscribe=this.controller.subscribe(()=>this.render());
 }
 private render():void{
  const c=this.controller,g=c.graph.snapshot,a=c.review.analysis;
  const pending=(a?.source===c.activePath?a.suggestions.filter(s=>s.status==='pending').length:0)??0;
  this.contentEl.empty();this.contentEl.addClass('em-operational-status');
  this.contentEl.createEl('p',{text:c.abort?t('common.request_running'):pending?t('common.unreviewed_2',{value1:pending}):t('labels.local')});
  const list=this.contentEl.createEl('dl');
  for(const [name,value]of [['Breadcrumbs',g.breadcrumbsVersion],[t('labels.graph_index'),g.partial?t('common.still_incomplete'):t('labels.current')],['Ollama',c.ollamaStatus],[t('common.model'),c.settings().model],[t('labels.context_window'),String(c.settings().numCtx)],[t('common.activity'),c.status]]){
   list.createEl('dt',{text:name});list.createEl('dd',{text:value});
  }
 }
 onClose():void{this.unsubscribe?.();this.unsubscribe=undefined;this.contentEl.empty();}
}
