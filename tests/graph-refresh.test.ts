// @vitest-environment jsdom
import {afterEach,describe,expect,it,vi} from 'vitest';
import {GraphRefresh} from '../src/graph/refresh';
afterEach(()=>vi.useRealTimers());
function fixture(){vi.useFakeTimers();const state={visible:false,interacting:false,enabled:true},actions={visible:()=>state.visible,interacting:()=>state.interacting,enabled:()=>state.enabled,rebuild:vi.fn(),refresh:vi.fn(async()=>{}),changed:vi.fn(),error:vi.fn()},refresh=new GraphRefresh(actions);return {state,actions,refresh};}
describe('graph invalidations while using a different editor',()=>{
 it('does no background graph or Breadcrumbs work while companion, diagram or closed views are active',async()=>{const f=fixture();for(let n=0;n<20;n++)f.refresh.invalidate(true);await vi.advanceTimersByTimeAsync(60000);expect(f.actions.refresh).not.toHaveBeenCalled();expect(f.actions.rebuild).not.toHaveBeenCalled();f.refresh.dispose();});
 it('keeps the pending changes and refreshes once when graph, search or field ideas become visible',async()=>{const f=fixture();f.refresh.invalidate(true);f.state.visible=true;f.refresh.show();await vi.advanceTimersByTimeAsync(0);expect(f.actions.refresh).toHaveBeenCalledOnce();expect(f.actions.changed).toHaveBeenCalledOnce();expect(f.actions.rebuild).not.toHaveBeenCalled();f.refresh.dispose();});
 it('checks visibility again if the user leaves before the scheduled update',async()=>{const f=fixture();f.state.visible=true;f.refresh.invalidate(true);f.state.visible=false;await vi.advanceTimersByTimeAsync(1000);expect(f.actions.refresh).not.toHaveBeenCalled();f.state.visible=true;f.refresh.show();await vi.advanceTimersByTimeAsync(0);expect(f.actions.refresh).toHaveBeenCalledOnce();f.refresh.dispose();});
 it('still updates a visible graph after ordinary file changes',async()=>{const f=fixture();f.state.visible=true;f.refresh.invalidate();await vi.advanceTimersByTimeAsync(600);expect(f.actions.rebuild).toHaveBeenCalledOnce();expect(f.actions.changed).toHaveBeenCalledOnce();f.refresh.dispose();});
 it('defers work while a native drag is active and resumes afterwards',async()=>{const f=fixture();f.state.visible=true;f.state.interacting=true;f.refresh.invalidate(true);await vi.advanceTimersByTimeAsync(1200);expect(f.actions.refresh).not.toHaveBeenCalled();f.state.interacting=false;await vi.advanceTimersByTimeAsync(600);expect(f.actions.refresh).toHaveBeenCalledOnce();f.refresh.dispose();});
 it('flushes pending data for an explicit analysis even while its view is hidden',async()=>{const f=fixture();f.refresh.invalidate(true);await f.refresh.flush();expect(f.actions.refresh).toHaveBeenCalledOnce();f.refresh.dispose();});
 it('coalesces concurrent flush requests and retains invalidations arriving during a refresh',async()=>{const f=fixture();let release!:()=>void;f.actions.refresh.mockImplementationOnce(()=>new Promise<void>(resolve=>{release=resolve;}));f.refresh.invalidate(true);const first=f.refresh.flush(),second=f.refresh.flush();await Promise.resolve();f.refresh.invalidate();release();await Promise.all([first,second]);expect(f.actions.refresh).toHaveBeenCalledOnce();expect(f.actions.rebuild).toHaveBeenCalledOnce();f.refresh.dispose();});
 it('does not retry failed work in a loop, but permits a new explicit attempt',async()=>{const f=fixture();f.state.visible=true;f.actions.refresh.mockRejectedValueOnce(Error('Temporary API failure'));f.refresh.invalidate(true);await vi.advanceTimersByTimeAsync(5000);expect(f.actions.refresh).toHaveBeenCalledOnce();expect(f.actions.error).toHaveBeenCalledOnce();await f.refresh.flush();expect(f.actions.refresh).toHaveBeenCalledTimes(2);f.refresh.dispose();});
 it('waits across import batches, then checks visibility only once for the queued work',async()=>{
  vi.useFakeTimers();
  let indexing=true;
  const actions={visible:vi.fn(()=>true),enabled:()=>true,indexing:()=>indexing,interacting:()=>false,rebuild:vi.fn(),refresh:vi.fn(),changed:vi.fn(),error:vi.fn()};
  const refresh=new GraphRefresh(actions);
  for(let i=0;i<1000;i++){
   refresh.metadataStarted();refresh.invalidate(false,'changed',i+'.md');refresh.metadataResolved();
  }
  expect(actions.visible).not.toHaveBeenCalled();
  await vi.advanceTimersByTimeAsync(500);expect(actions.rebuild).not.toHaveBeenCalled();
  indexing=false;refresh.metadataResolved();await vi.advanceTimersByTimeAsync(60000);
  expect(actions.rebuild).toHaveBeenCalledOnce();expect(refresh.last?.counts.coalesced).toBe(999);
  refresh.dispose();
 });
 it('cancels pending work on unload',async()=>{const f=fixture();f.state.visible=true;f.refresh.invalidate(true);f.refresh.dispose();await vi.advanceTimersByTimeAsync(600);expect(f.actions.refresh).not.toHaveBeenCalled();});
});
