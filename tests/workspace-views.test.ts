import {describe,expect,it,vi} from 'vitest';
import type {Plugin,WorkspaceLeaf} from 'obsidian';
import type {EmergenceController} from '../src/controller';
import type {MermaidLibrary} from '../src/mermaid/library';
import type {TetradStore} from '../src/tetrad/patterns';
import type {CompanionService} from '../src/companion/service';
import {defaults,migrateSettings,validateSettings} from '../src/config';
import {WorkspaceViews} from '../src/ui/workspace-views';
import {LEGACY_VIEW_TYPE,workspaceViewType,openingWorkspaceTabs,workspaceTabs} from '../src/ui/workspace-model';
import {EmergenceSettingsTab} from '../src/settings';

vi.mock('obsidian',async original=>{const {TestComponent,TestModal}=await import('./helpers/reader-host');return {...await original<Record<string,unknown>>(),getIcon:vi.fn(()=>({})),addIcon:vi.fn(),removeIcon:vi.fn(),PluginSettingTab:class{},Component:TestComponent,Modal:TestModal,FuzzySuggestModal:TestModal,SuggestModal:TestModal};});
vi.mock('../src/ui/view',()=>({EmergenceView:class {readonly constructionType:string;constructor(readonly leaf:WorkspaceLeaf,..._args:unknown[]){this.constructionType=this.getViewType();}getViewType(){return 'base';} }}));
function fixture(){
 const settings=defaults(),factories=new Map<string,(leaf:WorkspaceLeaf)=>unknown>(),leaves:{type:string;view?:unknown;root:string;setViewState:ReturnType<typeof vi.fn>;loadIfDeferred:ReturnType<typeof vi.fn>}[]=[];
 const add=(type='',root='right')=>{const leaf={type,root,view:undefined as unknown,setViewState:vi.fn(async(state:{type:string})=>{leaf.type=state.type;leaf.view=factories.get(state.type)!(leaf as unknown as WorkspaceLeaf);}),loadIfDeferred:vi.fn(async()=>{})};leaves.push(leaf);return leaf;};
 const workspace={getLeavesOfType:vi.fn((type:string)=>leaves.filter(leaf=>leaf.type===type)),getRightLeaf:vi.fn(()=>add()),revealLeaf:vi.fn(async()=>{})};
 const plugin={app:{workspace},register:vi.fn(),registerView:vi.fn((type:string,factory:(leaf:WorkspaceLeaf)=>unknown)=>factories.set(type,factory)),addCommand:vi.fn((command:{name:string})=>command)};
 const c={settings:()=>settings,captureActive:vi.fn(),run:vi.fn(async(fn:()=>unknown)=>fn())};
 const views=new WorkspaceViews(plugin as unknown as Plugin,c as unknown as EmergenceController,{} as MermaidLibrary,{} as MermaidLibrary,{} as TetradStore,{} as CompanionService);views.register();
 return {views,settings,workspace,leaves,add,plugin};
}
describe('independent native Obsidian views',()=>{
 it('opens the three selected views and reuses them on repeated command execution',async()=>{
  const f=fixture();await f.views.open();await f.views.open();
  expect(f.leaves.map(leaf=>leaf.type)).toEqual(['emergence-companion','emergence-graph','emergence-agency']);
  expect(f.leaves.every(leaf=>(leaf.view as {constructionType:string}).constructionType===leaf.type)).toBe(true);expect(f.workspace.getRightLeaf).toHaveBeenCalledTimes(3);expect(f.plugin.registerView).toHaveBeenCalledTimes(8);expect(f.views.views()).toHaveLength(3);
 });
 it('reports an unavailable native view instead of silently ignoring the command',async()=>{const f=fixture();f.plugin.registerView(workspaceViewType('search'),()=>({}));await expect(f.views.open('search')).rejects.toThrow('nicht geladen');});
 it('honors a custom subset, skips disabled features and preserves the configured choice',async()=>{
  const f=fixture();f.settings.workspaceViews=['mermaid','graph','analysis'];f.settings.features={mermaid:false};await f.views.open();
  expect(f.leaves.map(leaf=>leaf.type)).toEqual(['emergence-graph','emergence-agency']);expect(f.settings.workspaceViews).toEqual(['mermaid','graph','analysis']);
  await expect(f.views.open('mermaid')).rejects.toThrow('deaktiviert');
 });
 it('opens a single requested view, keeps a moved leaf in place and prevents concurrent duplicates',async()=>{
  const f=fixture();await Promise.all([f.views.open('argdown'),f.views.open('argdown'),f.views.open('argdown')]);
  expect(f.leaves).toHaveLength(1);f.leaves[0]!.root='main';await f.views.open('argdown');expect(f.leaves).toHaveLength(1);expect(f.leaves[0]!.root).toBe('main');
 });
 it('migrates only the old Emergence leaf while preserving other plugin tabs',async()=>{
  const f=fixture(),old=f.add(LEGACY_VIEW_TYPE),other=f.add('other-plugin');await f.views.migrate();expect(old.type).toBe(workspaceViewType('graph'));expect(other.type).toBe('other-plugin');expect(f.leaves).toHaveLength(2);
 });
 it('keeps unsent drafts in independent in-memory sessions and handles an empty bundle explicitly',async()=>{
  const f=fixture(),session=f.views.session('analysis');session.panel.analysis.agency={task:'ask',executor:'local',drafts:{ask:{text:'Ungesendet',context:'prompt',runOnly:false},ideas:{text:'',context:'note',runOnly:false}}};
  expect(f.views.session('analysis')).toBe(session);expect(f.views.session('graph')).not.toBe(session);
  f.settings.workspaceViews=[];await expect(f.views.open()).rejects.toThrow('mindestens eine');expect(f.leaves).toHaveLength(0);
 });
});
describe('opening preferences',()=>{
 it('migrates old settings to the selected defaults and rejects unknown or duplicate view IDs',()=>{
  const old=defaults();delete old.workspaceViews;expect(migrateSettings(old).workspaceViews).toEqual(['companion','graph','analysis']);
  for(const workspaceViews of [['graph','graph'],['missing'],'graph',null])expect(()=>validateSettings({...defaults(),workspaceViews} as unknown as ReturnType<typeof defaults>)).toThrow('Auswahl');
  expect(openingWorkspaceTabs({...defaults(),workspaceViews:[]})).toEqual([]);
 });
 it('saves per-view toggles immediately, updates an open draft and rolls back a failed save',async()=>{
  const settings=defaults(),draft=defaults(),saveSettings=vi.fn(async()=>{}),tab=Object.assign(Object.create(EmergenceSettingsTab.prototype) as Pick<EmergenceSettingsTab,'getControlValue'|'setControlValue'>,{plugin:{settings,saveSettings},draft,saving:false,updateSave:vi.fn(),refreshDomState:vi.fn()});
  expect(tab.getControlValue('openView_analysis')).toBe(true);await tab.setControlValue('openView_argdown',true);expect(settings.workspaceViews).toContain('argdown');expect(draft.workspaceViews).toEqual(settings.workspaceViews);
  const before=[...settings.workspaceViews!];saveSettings.mockRejectedValueOnce(Error('Disk full'));await expect(tab.setControlValue('openView_graph',false)).rejects.toThrow('Disk full');expect(settings.workspaceViews).toEqual(before);expect(draft.workspaceViews).toEqual(before);
  expect(new Set(workspaceTabs.map(workspaceViewType)).size).toBe(7);
 });
});
