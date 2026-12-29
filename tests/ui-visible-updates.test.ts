// @vitest-environment jsdom
import {beforeEach,describe,expect,it,vi} from 'vitest';
import {EmergenceView} from '../src/ui/view';
import {GraphHistory} from '../src/ui/graph-history';
import {GraphPanel} from '../src/ui/graph-panel';
import {SearchPanel} from '../src/ui/search-panel';
import {defaults} from '../src/config';
import {installDomHelpers} from './helpers/dom';
vi.mock('obsidian',async original=>{const {TestComponent,TestModal}=await import('./helpers/reader-host');return {...await original<Record<string,unknown>>(),Component:TestComponent,ItemView:TestComponent,Modal:TestModal,FuzzySuggestModal:TestModal,SuggestModal:TestModal};});
beforeEach(()=>{installDomHelpers();document.body.empty();});
interface ViewState{tab:string;update(force?:boolean):void;updatePending:boolean;forcePending:boolean}
function fixture(tab:string){
 const graph={update:vi.fn()},search={update:vi.fn()},companion={draggingEntries:false,context:vi.fn()},view=Object.assign(Object.create(EmergenceView.prototype) as ViewState,{tab,interactionHeld:false,updatePending:false,forcePending:false,graphPanel:graph,searchPanel:search,companionPanel:companion,controller:{activePath:'Main.md',graph:{snapshot:{version:1}},review:{},settings:defaults}});return {view,graph,search,companion};
}
describe('updates belong to the visible editor',()=>{
 it('does not rebuild the hidden graph or search when the companion receives a model update',()=>{const f=fixture('companion');f.view.update();expect(f.graph.update).not.toHaveBeenCalled();expect(f.search.update).not.toHaveBeenCalled();expect(f.companion.context).toHaveBeenCalledOnce();});
 it.each(['graph','search'])('refreshes only %s when returning to that tab',tab=>{const f=fixture(tab);f.view.update();expect(tab==='graph'?f.graph.update:f.search.update).toHaveBeenCalledOnce();expect(tab==='graph'?f.search.update:f.graph.update).not.toHaveBeenCalled();});
 it('retains an update received during an external drag and applies it afterwards',()=>{const f=fixture('companion');f.companion.draggingEntries=true;f.view.update(true);expect(f.view.updatePending).toBe(true);expect(f.view.forcePending).toBe(true);expect(f.companion.context).not.toHaveBeenCalled();f.companion.draggingEntries=false;f.view.update(true);expect(f.companion.context).toHaveBeenCalledOnce();});
 it('does not measure or render a hidden graph through resize or direct callbacks',()=>{const host=document.body.createDiv();host.hidden=true;const semantic={refresh:vi.fn()},nativeViews={resize:vi.fn()},panel=Object.assign(Object.create(GraphPanel.prototype) as {update():void;resize():void},{host,enabled:true,semantic,nativeViews});panel.update();panel.resize();expect(semantic.refresh).not.toHaveBeenCalled();expect(nativeViews.resize).not.toHaveBeenCalled();const search=Object.assign(Object.create(SearchPanel.prototype) as {update():void},{host,enabled:true,state:vi.fn(()=>{throw Error('Hidden search must not draw');})});expect(()=>search.update()).not.toThrow();});
});

describe('graph while the editor is opening a file',()=>{
 function panelFixture(){
  const controller={activePath:'Current.md',graph:{snapshot:{}},app:{workspace:{getActiveFile:vi.fn<()=>{path:string}|null>(()=>null)},vault:{getFileByPath:()=>({basename:'Current'})}}};
  const render=vi.fn();
  const panel=Object.assign(Object.create(GraphPanel.prototype) as {previewOpening(file:{path:string;basename:string},opening:Promise<void>):Promise<void>},{
   history:new GraphHistory(),back:document.body.createEl('button'),forward:document.body.createEl('button'),controller,enabled:true,follow:true,selectedView:'synopsis',host:document.body.createDiv(),details:document.body.createDiv(),semantic:{render},
  });
  const start=(basename:string)=>{
   let resolve!:()=>void,reject!:()=>void;
   const pending=new Promise<void>((ok,fail)=>{resolve=ok;reject=fail;});
   const file={path:basename+'.md',basename},result=panel.previewOpening(file,pending);
   return {file,resolve,reject,result};
  };
  return {start,panel,controller,render};
 }
 it('previews immediately without changing the source used by other tools, and restores after failure',async()=>{
  const {start,controller,render}=panelFixture(),opened=start('New');
  expect(render).toHaveBeenLastCalledWith(controller.graph.snapshot,'New.md','New');
  expect(controller.activePath).toBe('Current.md');
  opened.reject();await opened.result;
  expect(render).toHaveBeenLastCalledWith(controller.graph.snapshot,'Current.md','Current');
 });
 it('ignores a superseded read and keeps the latest successful preview',async()=>{
  const {start,controller,render}=panelFixture(),first=start('First'),second=start('Second');
  first.reject();await first.result;
  expect(render).toHaveBeenCalledTimes(2);
  controller.activePath='Second.md';second.resolve();await second.result;
  expect(render).toHaveBeenLastCalledWith(controller.graph.snapshot,'Second.md','Second');
  expect(render).toHaveBeenCalledTimes(2);
 });
 it('keeps the preview when the editor has loaded but file-open has not fired yet',async()=>{
  const {start,controller,render}=panelFixture(),opened=start('Loading');
  controller.app.workspace.getActiveFile.mockReturnValue(opened.file);
  opened.resolve();await opened.result;
  expect(controller.activePath).toBe('Current.md');
  expect(render).toHaveBeenCalledOnce();
 });
 it('leaves exploration and hidden panels alone',async()=>{
  const {start,panel,render}=panelFixture();
  panel.follow=false;await start('Ignored').result;
  panel.follow=true;panel.host.hidden=true;await start('Hidden').result;
  expect(render).not.toHaveBeenCalled();
 });
});
