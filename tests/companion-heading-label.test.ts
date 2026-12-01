import {describe,expect,it} from 'vitest';
import {headingLabel} from '../src/companion/heading-label';

describe('plain outline labels',()=>{
 it.each([
  ['Before [[Target|Visible label]] after','Before Visible label after'],
  ['[[Target]] and [[Other|Alias]]','Target and Alias'],
  ['[[Folder/Note#Section]]','Folder/Note > Section'],
  ['[[#Section]]','Section'],
  ['[[Folder/Note#Section|Alias]]','Alias'],
  ['[Visible label](target.md)','Visible label'],
  ['[A label](https://example.com/a_(b) "Title")','A label'],
  ['[A **bold** label](target.md) and [[Another|Second]]','A bold label and Second'],
  ['[A [nested] label](target.md)','A [nested] label'],
  ['`[[literal|code]]` and [[Target|Visible]]','[[literal|code]] and Visible'],
  ['\\[[literal]] and [broken](target','[[literal]] and [broken](target'],
  ['[label]: text','[label]: text'],
  ['Ordinary heading','Ordinary heading'],
 ])('displays %s as %s',(source,expected)=>{expect(headingLabel(source)).toBe(expected);});
});
