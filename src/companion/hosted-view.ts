import type {WorkspaceLeaf} from 'obsidian';
import type {NativeKind,NativePlugin,NativeView} from './native-types';

type Factory=(leaf:WorkspaceLeaf)=>NativeView;
type Constructor=new(leaf:WorkspaceLeaf,plugin:NativePlugin)=>NativeView;
const constructors=new WeakMap<Factory,Constructor>();
export interface HostedCallbacks {active():boolean;write(text:string):Promise<void>;error(error:unknown):void;saveLineage():Promise<void>}
/** Extend the original view at construction; never replace methods on a running instance. */
export function hostedNativeView(factory:Factory,leaf:WorkspaceLeaf,plugin:NativePlugin,kind:NativeKind,host:HostedCallbacks):NativeView{
 let Base=constructors.get(factory);
 if(!Base){const probe=factory(leaf);Base=probe.constructor as Constructor;constructors.set(factory,Base);probe.unload();probe.containerEl.remove();}
 return constructHostedView(Base,leaf,plugin,kind,host);
}
export function constructHostedView(Base:Constructor,leaf:WorkspaceLeaf,plugin:NativePlugin,kind:NativeKind,host:HostedCallbacks):NativeView{
 class HostedView extends Base {
  constructor(hostLeaf:WorkspaceLeaf,hostPlugin:NativePlugin){super(hostLeaf,hostPlugin);if(kind==='workshop')this.startPanelsCollapsed=true;if(kind==='eome'&&typeof this.supportsStructuralHeadings==='boolean')this.supportsStructuralHeadings=false;}
  override requestSave=():void=>{void this.save().catch(error=>host.error(error));};
  override save=():Promise<void>=>kind!=='workshop'&&host.active()?host.write(this.getViewData()):Promise.resolve();
 }
 if(kind==='lineage'){
  class HostedLineageView extends HostedView {override saveDocument=():Promise<void>=>host.active()?host.saveLineage():Promise.resolve();}
  return new HostedLineageView(leaf,plugin);
 }
 return new HostedView(leaf,plugin);
}
