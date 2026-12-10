import {describe,expect,it,vi} from 'vitest';
import type {EmergenceController} from '../src/controller';
import type {PanelContext} from '../src/ui/panel';
import {executeCodex} from '../src/codex/execution';
import {codexTurn} from '../src/codex/session';
import {ShortcutRuns} from '../src/shortcuts/runs';
import {defaults} from '../src/config';

vi.mock('obsidian',async original=>{const {TestComponent,TestModal}=await import('./helpers/reader-host');return {...await original<Record<string,unknown>>(),Component:TestComponent,Modal:TestModal,FuzzySuggestModal:TestModal,SuggestModal:TestModal};});
vi.mock('../src/codex/desktop',()=>({connectCodex:vi.fn(async()=>({rpc:{},work:'/test',close:vi.fn(),readImage:vi.fn()})),codexAvailable:()=>true}));
vi.mock('../src/codex/session',()=>({codexTurn:vi.fn()}));
vi.mock('../src/agency/execution',()=>({receiveAgencyResult:vi.fn(async()=>{})}));
describe('Agency jobs survive closing their native view',()=>{
 it('continues a Codex job after view shutdown and records its final answer',async()=>{
  let finish!:(value:Awaited<ReturnType<typeof codexTurn>>)=>void;vi.mocked(codexTurn).mockImplementationOnce(()=>new Promise(resolve=>{finish=resolve;}));
  const settings=defaults();settings.codex={enabled:true,executable:'codex',model:''};const runs=new ShortcutRuns(undefined,async()=>{},()=>{}),run=await runs.begin({id:'codex-cli',name:'Codex',label:''},'');
  run.agency={task:'ask',executor:'codex-cli',prompt:'Question',context:'prompt',runOnly:false};
  const c={activePath:'',settings:()=>settings,shortcutRuns:runs,notify:vi.fn(),app:{},abort:undefined as AbortController|undefined};
  const view=new AbortController(),ctx={controller:c as unknown as EmergenceController,signal:view.signal} as PanelContext;
  const operation=executeCodex(ctx,run,{text:'Question',context:'prompt',runOnly:false});await vi.waitFor(()=>expect(codexTurn).toHaveBeenCalledOnce());
  view.abort();expect(c.abort?.signal.aborted).toBe(false);finish({outputs:[{kind:'text',text:'Answer'}],conversation:{threadId:'thread',turnId:'turn'}});await operation;
  expect(run.status).toBe('complete');expect(run.outputs).toEqual([{kind:'text',text:'Answer'}]);expect(c.abort).toBeUndefined();
 });
});
