import {describe,expect,it,vi} from 'vitest';
import type {Workspace,WorkspaceLeaf} from 'obsidian';
import {HOME,HomeActivation} from '../src/home/activation';

function fixture(){
 const rootSplit={},dock={},leaves:ReturnType<typeof leaf>[]=[],options={enabled:true,openOnStartup:true};
 const handlers=new Map<string,(value:unknown)=>void>();
 function leaf(root=rootSplit,type=HOME,shown=false){
  const entry={
   type,isDeferred:false,getRoot:()=>root,view:{containerEl:{isShown:()=>shown}},
   setViewState:vi.fn(async(state:{type:string})=>{entry.type=state.type;await Promise.resolve();}),
   loadIfDeferred:vi.fn(()=>{entry.isDeferred=false;return Promise.resolve();}),
  };
  return entry;
 }
 function add(root=rootSplit,type=HOME,shown=false){const item=leaf(root,type,shown);leaves.push(item);return item;}
 const original=add(rootSplit,'markdown',true);
 const workspace={
  rootSplit,
  getLeavesOfType:(type:string)=>leaves.filter(l=>l.type===type),
  getMostRecentLeaf:vi.fn(()=>original),
  iterateRootLeaves:(fn:(item:ReturnType<typeof leaf>)=>void)=>leaves.filter(l=>l.getRoot()===rootSplit).forEach(fn),
  getLeaf:vi.fn(()=>add(rootSplit,'empty')),
  revealLeaf:vi.fn(()=>Promise.resolve()),setActiveLeaf:vi.fn(),
  on:(name:string,handler:(value:unknown)=>void)=>{handlers.set(name,handler);return name;},
  offref:(name:string)=>handlers.delete(name),
 };
 const mounted=vi.fn((_leaf:WorkspaceLeaf)=>true);
 const service=new HomeActivation(workspace as unknown as Workspace,()=>options,mounted);
 return {service,workspace,original,options,add,leaves,handlers,mounted,dock,rootSplit};
}
describe('Home startup',()=>{
 it('runs once and creates a new central tab without replacing the active editor',async()=>{
  const {service,workspace:w,original,leaves,handlers}=fixture();
  await service.startup(true);await service.startup(true);
  expect(w.getLeaf).toHaveBeenCalledExactlyOnceWith('tab');
  expect(original.setViewState).not.toHaveBeenCalled();
  expect(leaves[1]?.setViewState).toHaveBeenCalledWith({type:HOME,active:false});
  expect(w.revealLeaf).toHaveBeenCalledExactlyOnceWith(leaves[1]);
  expect(w.setActiveLeaf).toHaveBeenCalledWith(leaves[1],{focus:true});
  expect(handlers.size).toBe(0);
 });
 it('does not open on hot reload or when toggled later, including a second ready notification',async()=>{
  for(const mode of ['reload','off','disabled']){
   const {service,workspace:w,options}=fixture();
   options.enabled=mode!=='disabled';options.openOnStartup=mode!=='off';
   await service.startup(mode!=='reload');
   options.enabled=options.openOnStartup=true;
   await service.startup(true);
   expect(w.getLeaf).not.toHaveBeenCalled();expect(w.revealLeaf).not.toHaveBeenCalled();
  }
 });
 it('ignores a restored sidebar or floating Home and preserves every existing tab',async()=>{
  const {service,workspace:w,dock,leaves,add}=fixture();add(dock);add({});
  await service.startup(true);expect(w.getLeaf).toHaveBeenCalledOnce();expect(leaves).toHaveLength(4);
 });
 it('prefers the most recent central Home, then visible duplicates',async()=>{
  const {service,workspace:w,rootSplit,add,original}=fixture();
  const first=add(),visible=add(rootSplit,HOME,true);
  w.getMostRecentLeaf.mockReturnValueOnce(first).mockReturnValueOnce(original);
  await service.startup(true);await service.open();
  expect(w.revealLeaf.mock.calls).toEqual([[first],[visible]]);
  expect(w.getLeaf).not.toHaveBeenCalled();
 });
 it('materializes only the chosen deferred tab before focusing',async()=>{
  const {service,workspace:w,mounted,add}=fixture();
  const restored=add(),other=add();restored.isDeferred=other.isDeferred=true;
  await service.startup(true);
  expect(restored.loadIfDeferred).toHaveBeenCalledOnce();expect(other.loadIfDeferred).not.toHaveBeenCalled();
  expect(mounted).toHaveBeenCalledAfter(w.revealLeaf);
 });
 it('shares an operation across concurrent opens, then permits reopening after close',async()=>{
  const {service,workspace:w,leaves}=fixture();
  const opening=service.startup(true);
  expect(service.open()).toBe(opening);expect(service.open()).toBe(opening);
  await opening;expect(w.getLeaf).toHaveBeenCalledOnce();
  leaves.pop();await service.open();expect(w.getLeaf).toHaveBeenCalledTimes(2);
 });
 it.each(['active-leaf-change','file-open'])('respects %s during delayed startup',async event=>{
  const {service,workspace:w,handlers,original}=fixture();
  const start=service.startup(true);await Promise.resolve();
  handlers.get(event)?.(original);await start;
  expect(w.revealLeaf).not.toHaveBeenCalled();expect(handlers.size).toBe(0);
  await service.open();expect(w.revealLeaf).toHaveBeenCalledOnce();
 });
 it('gives an explicit file event priority even before the initial microtask',async()=>{
  const {service,workspace:w,handlers}=fixture();
  const start=service.startup(true);handlers.get('file-open')?.({});await start;
  expect(w.getLeaf).not.toHaveBeenCalled();
 });
 it('does not refocus after navigation while a restored Home is being revealed',async()=>{
  const {service,workspace:w,handlers,add,original}=fixture();add();
  w.revealLeaf.mockImplementationOnce(()=>{handlers.get('active-leaf-change')?.(original);return Promise.resolve();});
  await service.startup(true);expect(w.setActiveLeaf).not.toHaveBeenCalled();
 });
 it('does not treat its own activation or a null file as navigation',async()=>{
  const {service,workspace:w,handlers,add}=fixture();const restored=add();
  w.revealLeaf.mockImplementationOnce(()=>{handlers.get('active-leaf-change')?.(restored);handlers.get('file-open')?.(null);return Promise.resolve();});
  await service.startup(true);expect(w.setActiveLeaf).toHaveBeenCalledOnce();
 });
 it('stops before or during activation on disposal, disablement or closing the tab',async()=>{
  for(const when of ['before','pending','disabled','closed']){
   const {service,workspace:w,options,leaves,handlers}=fixture();
   if(when==='before')service.dispose();
   const pending=service.startup(true);await Promise.resolve();
   if(when==='pending')service.dispose();
   if(when==='disabled')options.enabled=false;
   if(when==='closed')leaves.pop();
   await pending;expect(handlers.size).toBe(0);expect(w.revealLeaf).not.toHaveBeenCalled();
  }
 });
 it('releases listeners and the promise after a failure, without an automatic retry',async()=>{
  const {service,workspace:w,mounted,handlers}=fixture();
  mounted.mockReturnValueOnce(false);
  await expect(service.startup(true)).rejects.toThrow();
  expect(handlers.size).toBe(0);await service.startup(true);expect(w.revealLeaf).toHaveBeenCalledOnce();
  await service.open();expect(w.setActiveLeaf).toHaveBeenCalledOnce();
 });
});
