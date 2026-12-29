import {describe,expect,it} from 'vitest';
import {GraphHistory} from '../src/ui/graph-history';

const available=()=>true;
describe('graph navigation history',()=>{
 it('starts empty and does not create entries on refresh',()=>{
  const history=new GraphHistory();
  expect(history.move(-1,available)).toBeUndefined();
  history.visit('');history.visit('a.md');history.visit('a.md');
  expect(history.canMove(-1,available)).toBe(false);
  expect(history.canMove(1,available)).toBe(false);
 });
 it('keeps forward navigation after a repaint and replaces it on a new branch',()=>{
  const history=new GraphHistory();
  for(const path of ['a.md','b.md','c.md'])history.visit(path);
  expect(history.move(-1,available)).toBe('b.md');
  history.visit('b.md');
  expect(history.move(-1,available)).toBe('a.md');
  expect(history.move(1,available)).toBe('b.md');
  history.visit('d.md');
  expect(history.canMove(1,available)).toBe(false);
  expect(history.move(-1,available)).toBe('b.md');
  expect(history.move(1,available)).toBe('d.md');
 });
 it('preserves deliberate returns and keeps panel histories independent',()=>{
  const history=new GraphHistory(),other=new GraphHistory();
  for(const path of ['a.md','b.md','a.md'])history.visit(path);
  expect(history.move(-1,available)).toBe('b.md');
  expect(history.move(-1,available)).toBe('a.md');
  expect(other.canMove(1,available)).toBe(false);
  expect(other.canMove(-1,available)).toBe(false);
 });
 it('follows renamed files and folders and skips unavailable notes in both directions',()=>{
  const history=new GraphHistory(),exists=(path:string)=>path!=='b.md';
  for(const path of ['old/a.md','b.md','c.md'])history.visit(path);
  history.rename('old','new');history.rename('c.md','d.md');
  history.visit('d.md');
  expect(history.move(-1,exists)).toBe('new/a.md');
  expect(history.move(1,exists)).toBe('d.md');
  expect(history.move(1,exists)).toBeUndefined();
 });
});
