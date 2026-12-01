// @vitest-environment jsdom
import {afterEach,beforeEach,describe,expect,it,vi} from 'vitest';
import {NativeCompanionView} from '../src/companion/native-view';
import {COMPANION_DRAG} from '../src/companion/drag';
import {lineageDocument} from '../src/companion/lineage-adapter';
import type {CompanionSection} from '../src/companion/model';
import {thoughts} from '../src/companion/thoughts';
import {installDomHelpers} from './helpers/dom';
import {TestComponent} from './helpers/reader-host';

vi.mock('obsidian',async original=>({...await original<Record<string,unknown>>(),Component:(await import('./helpers/reader-host')).TestComponent}));
beforeEach(()=>{installDomHelpers();document.body.empty();});
afterEach(()=>{vi.restoreAllMocks();});
const section:CompanionSection={id:'pool',title:'Free thoughts',level:1,state:'general',format:2,raw:'- Root\n\t- Child\n- Other root\n'};
function fixture(kind:'lineage'|'eome'){
 const host=document.body.createDiv(),grip=host.createDiv(),documentData=lineageDocument('- Root\n\t- Child\n- Other root\n');
 const view={documentStore:{getValue:()=>({document:documentData})},getFlatNodes:()=>[{line:2},{line:3},{line:4}],selectedNodeLines:new Set([4])};
 const native=Object.assign(new TestComponent(),{host,kind,view,sectionData:section,base:section.raw,path:'Companion.md',session:1,writeCount:0});Object.setPrototypeOf(native,NativeCompanionView.prototype);
 const bridge=native as unknown as NativeCompanionView;(native as unknown as {watchDrag():void}).watchDrag();
 const data=new Map<string,string>(),transfer={getData:(type:string)=>data.get(type)??'',setData:(type:string,value:string)=>data.set(type,value)},start=(element:HTMLElement=grip)=>{const event=new Event('dragstart',{bubbles:true});Object.defineProperty(event,'dataTransfer',{value:transfer});element.dispatchEvent(event);};
 return {host,grip,documentData,view,native,bridge,data,transfer,start};
}
describe('embedded editor drags onto the common outline',()=>{
 it('adds a common move payload for the actual dragged Lineage branch while preserving its original drag data',()=>{
  const f=fixture('lineage');try{const id=f.documentData.columns[1]!.groups[0]!.nodes[0]!;f.data.set('text/plain',id);f.start();expect(f.data.get('text/plain')).toBe(id);expect(JSON.parse(f.data.get(COMPANION_DRAG)!)).toEqual({path:'Companion.md',id:thoughts(section)[1]!.id,section:section.id,parent:thoughts(section)[0]!.id});}finally{f.native.unload();}
 });
 it('does not turn a foreign drag, rule drag or incomplete Lineage projection into a move',()=>{
  const f=fixture('lineage');try{const id=f.documentData.columns[0]!.groups[0]!.nodes[0]!;f.data.set('text/plain',id);f.start(document.body.createDiv());expect(f.data.has(COMPANION_DRAG)).toBe(false);f.data.set('text/plain','{"id":"style-rule"}');f.start();expect(JSON.parse(f.data.get(COMPANION_DRAG)!)).toBeNull();f.view.documentStore.getValue=()=>({document:lineageDocument('- Only one node\n')});f.data.set('text/plain',id);f.start();expect(JSON.parse(f.data.get(COMPANION_DRAG)!)).toBeNull();}finally{f.native.unload();}
 });
 it('retains the existing EOME session and native-node checks',()=>{
  const f=fixture('eome');try{f.data.set('text/mindmap-line','3');f.data.set('text/mindmap-node-id','native-child');f.start();expect(f.bridge.takeDrag({dataTransfer:f.transfer} as unknown as DragEvent)?.id).toBe(thoughts(section)[1]!.id);expect(f.bridge.takeDrag({dataTransfer:f.transfer} as unknown as DragEvent)).toBeUndefined();f.start();f.data.set('text/mindmap-node-id','foreign-node');expect(f.bridge.takeDrag({dataTransfer:f.transfer} as unknown as DragEvent)).toBeUndefined();}finally{f.native.unload();}
 });
});
