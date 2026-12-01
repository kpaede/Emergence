import {describe,expect,it,vi} from 'vitest';
import {closeTestLeaves} from '../scripts/obsidian-test-cleanup.mjs';

interface TestLeaf {view:{file:{path:string};save:()=>Promise<void>};setViewState:(state:{type:string})=>Promise<void>;detach:()=>void}

describe('native test file cleanup',()=>{
 it('waits for the last save and asynchronous view closure before detaching',async()=>{
  const steps:string[]=[];let finish!:()=>void;const closing=new Promise<void>(resolve=>{finish=resolve;});
  const leaf:TestLeaf={view:{file:{path:'Check/source.md'},save:async()=>{steps.push('save');}},setViewState:async()=>{steps.push('close');await closing;steps.push('closed');},detach:()=>{steps.push('detach');}};
  const cleanup=closeTestLeaves([leaf],'Check');await vi.waitFor(()=>expect(steps).toEqual(['save','close']));finish();await cleanup;expect(steps).toEqual(['save','close','closed','detach']);
 });
 it('leaves a user document alone when a temporary tab has been reused',async()=>{
  const leaf={view:{file:{path:'User note.md'},save:vi.fn(async()=>{})},setViewState:vi.fn(async()=>{}),detach:vi.fn()};await closeTestLeaves([leaf],'Check');expect(leaf.view.save).not.toHaveBeenCalled();expect(leaf.setViewState).not.toHaveBeenCalled();expect(leaf.detach).not.toHaveBeenCalled();
 });
 it('does not continue cleanup after a failed final save',async()=>{
  const leaf={view:{file:{path:'Check/source.md'},save:vi.fn(async()=>{throw Error('Save failed');})},setViewState:vi.fn(async()=>{}),detach:vi.fn()};await expect(closeTestLeaves([leaf],'Check')).rejects.toThrow('Save failed');expect(leaf.setViewState).not.toHaveBeenCalled();expect(leaf.detach).not.toHaveBeenCalled();
 });
});
