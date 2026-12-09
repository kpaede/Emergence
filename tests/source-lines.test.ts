import {describe,expect,it} from 'vitest';
import {linesWithEndings} from '../src/source-lines';
import {sourceLines} from '../src/tetrad/source-context';
describe('portable source line parsing',()=>{
 it.each([
  ['', ['']],['one',['one']],['one\n',['one\n']],['\n',['\n']],
  ['one\n\ntwo',['one\n','\n','two']],['one\r\ntwo\r\n',['one\r\n','two\r\n']],
  ['🧠\r\n\nend\r',['🧠\r\n','\n','end\r']],
 ])('preserves line endings and all original bytes in %j',(source,expected)=>{
  const lines=linesWithEndings(source);expect(lines).toEqual(expected);expect(lines.join('')).toBe(source);
 });
 it('keeps UTF-16 offsets into CRLF Markdown for tetrad edits',()=>{
  expect(sourceLines('> 🧠\r\n> text\n')).toEqual([{from:0,to:6,text:'> 🧠'},{from:6,to:13,text:'> text'}]);
 });
});
