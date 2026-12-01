// @vitest-environment jsdom
import {beforeEach,describe,expect,it,vi} from 'vitest';
import {CompanionPanel} from '../src/companion/panel';
import type {CompanionDocument,PairState} from '../src/companion/model';
import {installDomHelpers} from './helpers/dom';

vi.mock('obsidian',async original=>{const {TestComponent,TestModal}=await import('./helpers/reader-host');return {...await original<Record<string,unknown>>(),Component:TestComponent,Modal:TestModal,FuzzySuggestModal:TestModal};});
beforeEach(()=>{installDomHelpers();document.body.empty();});

function fixture(){
 const currentFile=vi.fn(()=> 'Main.md'),root=document.body.createDiv(),documentA={id:'outline:Main.md',source:'Main.md',outlineOnly:true,sections:[],outline:[],preamble:'',newline:'\n',original:'',header:''} as CompanionDocument;
 const service={canonicalPath:(path:string)=>path,list:vi.fn<()=>PairState[]>(()=>[]),pair:vi.fn<(path:string)=>PairState|undefined>(()=>undefined),mainFor:vi.fn((path:string)=>path),forSource:vi.fn<()=>PairState[]>(()=>[]),outlineRevision:vi.fn(()=>0),standaloneSnapshot:vi.fn(()=>undefined),readStandaloneOutline:vi.fn(async()=>documentA),readOutline:vi.fn(),connect:vi.fn(),viewDocument:vi.fn()};
 interface State {path:string;sourcePath:string;document?:CompanionDocument;pinned:boolean;active:boolean;held:boolean;context():void;selectCompanion(path:string):Promise<void>;loadDocument(force:boolean):Promise<void>;refresh(force?:boolean):Promise<void>}
 const panel=Object.assign(Object.create(CompanionPanel.prototype) as State,{root,path:'',sourcePath:'',selected:'',pinned:false,documentChoices:new Map(),dragging:false,held:false,dialogs:new Set(),reader:{pending:false},native:{pending:false},active:false,enabled:true,generation:0,viewChange:0,navigationRequest:0,currentFile,service,status:root.createDiv(),message:root.createDiv(),empty:root.createDiv(),splitHost:root.createDiv(),readPath:'',updateControls:vi.fn(),refreshOutlineSizes:vi.fn(),closeThoughts:vi.fn(async()=>{}),selectPosition:vi.fn(),paint:vi.fn(),app:{vault:{getFileByPath:()=>({})}}});
 return {panel,service,root,documentA,currentFile};
}
describe('standalone outline panel',()=>{
 it('finishes a switch to another split even when the previous document is still loading',async()=>{
  const f=fixture();f.panel.context();f.panel.active=true;let release!:(doc:CompanionDocument)=>void;
  const other={...f.documentA,id:'outline:Other.md',source:'Other.md'};f.service.readStandaloneOutline.mockReturnValueOnce(new Promise(resolve=>{release=resolve;})).mockResolvedValueOnce(other);
  const first=f.panel.refresh();await vi.waitFor(()=>expect(f.service.readStandaloneOutline).toHaveBeenCalledOnce());f.currentFile.mockReturnValue('Other.md');f.panel.context();release(f.documentA);await first;
  await vi.waitFor(()=>expect(f.panel.document?.source).toBe('Other.md'));expect(f.service.readStandaloneOutline).toHaveBeenLastCalledWith('Other.md',false);
 });
 it('does not reload an unchanged outline on repeated context or cursor notifications',async()=>{
  const f=fixture();f.panel.context();f.panel.active=true;await f.panel.loadDocument(true);f.service.readStandaloneOutline.mockClear();await f.panel.loadDocument(false);f.panel.context();await f.panel.refresh();expect(f.service.readStandaloneOutline).not.toHaveBeenCalled();
 });
 it('opens the current main document directly when there is no companion',()=>{
  const f=fixture();f.panel.context();expect(f.panel.path).toBe('Main.md');expect(f.root.querySelector('select')).toBeNull();
 });
 it('continues selecting an existing companion automatically',()=>{
  const f=fixture(),pair={path:'Companion.md',source:'Main.md',revision:0};f.service.list.mockReturnValue([pair]);f.service.forSource.mockReturnValue([pair]);f.service.pair.mockImplementation(path=>path===pair.path?pair:undefined);f.panel.context();expect(f.panel.path).toBe(pair.path);expect(f.root.querySelector('select')).toBeNull();
 });
 it('opens the first matching companion when several exist and none is selected',()=>{
  const f=fixture(),pairs=[{path:'First.md',source:'Main.md',revision:0},{path:'Second.md',source:'Main.md',revision:0}];f.service.list.mockReturnValue(pairs);f.service.forSource.mockReturnValue(pairs);f.service.pair.mockImplementation(path=>pairs.find(pair=>pair.path===path));f.panel.context();expect(f.panel.path).toBe('First.md');expect(f.root.querySelector('select')).toBeNull();
 });
 it('does not repeat the already open document name or offer a document dropdown',()=>{const f=fixture();f.panel.context();expect(f.root.querySelector('select')).toBeNull();expect(f.root.textContent).not.toContain('Main');});
 it('keeps following after a manual selection and remembers it separately for each source',async()=>{
  const f=fixture(),pairs=[{path:'First.md',source:'Main.md',revision:0},{path:'Second.md',source:'Main.md',revision:0},{path:'Other notes.md',source:'Other.md',revision:0}];f.service.list.mockReturnValue(pairs);f.service.pair.mockImplementation(path=>pairs.find(pair=>pair.path===path));f.service.mainFor.mockImplementation(path=>pairs.find(pair=>pair.path===path)?.source??path);f.panel.context();await f.panel.selectCompanion('Second.md');expect(f.panel.pinned).toBe(false);expect(f.panel.path).toBe('Second.md');f.currentFile.mockReturnValue('Other.md');f.panel.context();expect(f.panel.path).toBe('Other notes.md');expect(f.root.querySelector('select')).toBeNull();f.currentFile.mockReturnValue('Main.md');f.panel.context();expect(f.panel.path).toBe('Second.md');f.panel.pinned=true;f.currentFile.mockReturnValue('Other.md');f.panel.context();expect(f.panel.path).toBe('Second.md');
 });
 it('loads ordinary headings without entering the companion reader or connection workflow',async()=>{
  const f=fixture();f.panel.context();f.panel.active=true;await f.panel.loadDocument(true);expect(f.panel.document).toEqual(f.documentA);expect(f.service.readStandaloneOutline).toHaveBeenCalledWith('Main.md',false);expect(f.service.readOutline).not.toHaveBeenCalled();expect(f.service.connect).not.toHaveBeenCalled();expect(f.service.viewDocument).not.toHaveBeenCalled();
 });
 it('holds a standalone read when an interaction starts before it completes',async()=>{
  const f=fixture();let release!:(doc:CompanionDocument)=>void;f.service.readStandaloneOutline.mockReturnValueOnce(new Promise(resolve=>{release=resolve;}));f.panel.context();f.panel.active=true;const loading=f.panel.loadDocument(true);f.panel.held=true;release(f.documentA);await loading;expect(f.panel.document).toBeUndefined();
 });
});
