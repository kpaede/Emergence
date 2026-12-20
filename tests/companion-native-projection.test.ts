import {describe,it,expect} from 'vitest';
import {editorPlacements,mergeNativeOutline,projectionText,withoutThoughtIds,nativeBodiesEqual,splitProjection,validateNativeProjection} from '../src/companion/native-projection';
import {thoughts,applyThought} from '../src/companion/thoughts';
import type {CompanionSection,CompanionDocument} from '../src/companion/model';
const section=():CompanionSection=>({id:'section',title:'Chapter',level:1,state:'linked',raw:'\n- Root <!-- em-note:root -->\n\t- Child <!-- em-note:child -->\n\t\t- Deep <!-- em-note:deep -->\n- Other <!-- em-note:other -->\n'});
describe('Original-plugin outline projection',()=>{
 it('accepts native version 2 and ordinary view options without requiring a header',()=>{
  for(const header of ['', 'zoom: 0.8', 'eome-outline-format: 2', '"eome-outline-format": "2"'])expect(()=>validateNativeProjection(header?'---\n'+header+'\n---\n- Root':'- Root')).not.toThrow();
 });
 it('rejects an unsupported native format even when its thought body is unchanged',()=>{
  const before=section(),text='---\neome-outline-format: 3\n---\n'+withoutThoughtIds(before.raw);expect(nativeBodiesEqual(before.raw,text)).toBe(true);expect(()=>validateNativeProjection(text)).toThrow('Listenformat');expect(()=>mergeNativeOutline(before,text)).toThrow('Listenformat');
 });
 it('rejects invalid or duplicate native format metadata before merging thoughts',()=>{
  for(const header of ['eome-outline-format: 2\neome-outline-format: 3','options: [','eome-outline-format: null'])expect(()=>mergeNativeOutline(section(),'---\n'+header+'\n---\n- Root')).toThrow('Metadaten');
 });
 it('exposes only the selected thought tree, with no companion identities',()=>{const text=projectionText(section().raw,'excerpt-outline-mindmap: nodeWidth:300\n');expect(text).not.toContain('em-note:');expect(splitProjection(text).body).toBe('- Root\n\t- Child\n\t\t- Deep\n- Other\n');});
 it('keeps identities while native plugins move and reindent complete branches',()=>{const before=section(),raw=mergeNativeOutline(before,'- Other\n\t- Root\n\t\t- Child\n\t\t\t- Deep\n'),nodes=thoughts({...before,raw});expect(nodes.map(n=>[n.id,n.parent])).toEqual([['other',undefined],['root','other'],['child','root'],['deep','child']]);});
 it('keeps an edited thought identity while indexing genuinely new thoughts',()=>{const before=section(),raw=mergeNativeOutline(before,'- Renamed Root\n\t- Child\n\t\t- Deep\n- Other\n'),nodes=thoughts({...before,raw});expect(nodes[0]!.id).toBe('root');expect(nodes[0]!.text).toBe('Renamed Root');const added=thoughts({...before,raw:mergeNativeOutline(before,withoutThoughtIds(before.raw)+'\t- Added\n')});expect(added[4]!.id).not.toBe('other');expect(added[4]!.parent).toBe('other');});
 it('invalidates ambiguous duplicate references so a stale editor cannot overwrite another entry',()=>{
  const before:CompanionSection={...section(),format:2,plain:false,raw:'- Duplicate <!-- em-note:first -->\n- Duplicate <!-- em-note:second -->\n'},next={...before,raw:mergeNativeOutline(before,'- Edited first\n- Duplicate\n')},nodes=thoughts(next);
  expect(nodes.map(node=>node.text)).toEqual(['Edited first','Duplicate']);expect(nodes.map(node=>node.id)).not.toContain('first');expect(nodes.map(node=>node.id)).not.toContain('second');
  const doc:CompanionDocument={id:'doc',source:'Source.md',sections:[next],header:'',preamble:'',newline:'\n',original:''};expect(()=>applyThought(doc,{kind:'edit',id:'first',expected:'Duplicate',text:'Stale edit'})).toThrow();expect(thoughts(next).map(node=>node.text)).toEqual(['Edited first','Duplicate']);
 });
 it('uses fresh references when duplicate entries are removed or newly introduced',()=>{
  const duplicate:CompanionSection={...section(),format:2,raw:'- Duplicate <!-- em-note:first -->\n- Duplicate <!-- em-note:second -->\n'};expect(thoughts({...duplicate,raw:mergeNativeOutline(duplicate,'- Duplicate\n')})[0]!.id).not.toMatch(/^(first|second)$/u);
  const unique:CompanionSection={...section(),format:2,raw:'- Unique <!-- em-note:old -->\n'},nodes=thoughts({...unique,raw:mergeNativeOutline(unique,'- Unique\n- Unique\n')});expect(nodes.map(node=>node.id)).not.toContain('old');
 });
 it('does not infer identities from depth or order when equal texts or multiple changed entries are ambiguous',()=>{
  const before:CompanionSection={...section(),format:2,raw:'- Duplicate <!-- em-note:first -->\n\t- Duplicate <!-- em-note:second -->\n'},nodes=thoughts({...before,raw:mergeNativeOutline(before,'- Edited parent\n\t- Duplicate\n')});expect(nodes.map(node=>node.id)).not.toContain('first');expect(nodes.map(node=>node.id)).not.toContain('second');
  const unique:CompanionSection={...section(),format:2,raw:'- One <!-- em-note:one -->\n- Two <!-- em-note:two -->\n'},edited=thoughts({...unique,raw:mergeNativeOutline(unique,'- Edited Two\n- Edited One\n')});expect(edited.map(node=>node.id)).not.toContain('one');expect(edited.map(node=>node.id)).not.toContain('two');
 });
 it('retains an unambiguous renamed entry even when unrelated duplicates need fresh references',()=>{
  const before:CompanionSection={...section(),format:2,raw:'- Duplicate <!-- em-note:first -->\n- Duplicate <!-- em-note:second -->\n- Unique <!-- em-note:unique -->\n'},nodes=thoughts({...before,raw:mergeNativeOutline(before,'- Duplicate\n- Duplicate\n- Renamed unique\n')});expect(nodes[2]!.id).toBe('unique');expect(nodes.slice(0,2).map(node=>node.id)).not.toContain('first');expect(nodes.slice(0,2).map(node=>node.id)).not.toContain('second');
 });
 it('does not treat a plugin layout header or line-ending normalization as a thought edit',()=>{expect(nativeBodiesEqual(section().raw,'---\nzoom: 0.8\n---\n'+withoutThoughtIds(section().raw).replace(/\n/gu,'\r\n').trim())).toBe(true);});
 it('protects unrepresented content and refuses truncated history or main-document headings',()=>{const before=section();for(const text of ['# New chapter\n- Root','- Root...[truncated]','<!-- section:1 -->\nRoot','<div>Root</div>'])expect(()=>mergeNativeOutline(before,text)).toThrow();expect(()=>mergeNativeOutline({...before,raw:'Protected paragraph\n'+before.raw},withoutThoughtIds(before.raw))).toThrow();});
 it('round-trips large outlines without truncating thought content',()=>{const text='Long thought '.repeat(6000),before={...section(),raw:'- '+text+' <!-- em-note:large -->\n'};const raw=mergeNativeOutline(before,'- '+text+' changed\n');expect(thoughts({...before,raw})[0]!.id).toBe('large');expect(raw).toContain(text+' changed');});
 it('retains companion identities across simultaneous argument card edits and reordering',()=>{
  const before:CompanionSection={...section(),format:2,raw:'- One <!-- em-note:first -->\n- Two <!-- em-note:second -->\n'};
  const raw=mergeNativeOutline(before,'- Changed two\n- Changed one\n- New card\n',{before:['one','two'],after:['two','one','new']});
  const nodes=thoughts({...before,raw});
  expect(nodes.map(node=>node.text)).toEqual(['Changed two','Changed one','New card']);
  expect(nodes.slice(0,2).map(node=>node.id)).toEqual(['second','first']);
  expect(nodes[2]!.id).not.toMatch(/^(first|second)$/u);
 });
 it('keeps linked identities and unaddressed text after a classic rename and automatic link update',()=>{
  const before:CompanionSection={...section(),format:2,raw:'- ID: a <!-- em-note:alpha -->\n  Name\n- ID: b <!-- em-note:beta -->\n  Verbindung r: [Name](#^a)\n- Plain <!-- em-note:plain -->\n'};
  const body=withoutThoughtIds(before.raw),next=body.replaceAll('Name','Renamed');
  const placements=editorPlacements(body,next,s=>['a','b',s===body?'old':'new'],false);
  expect(thoughts({...before,raw:mergeNativeOutline(before,next,placements)}).map(n=>n.id)).toEqual(['alpha','beta','plain']);
 });
 it('leaves ordinary Markdown editable but refuses invalid workshop projections',()=>{
  const text='- [x](#^target)',read=()=>{throw Error('not a card');};
  expect(editorPlacements(text,text,read,false)).toBeUndefined();
  expect(()=>editorPlacements(text,text,read,true)).toThrow('not a card');
 });
 it('rejects an incomplete argument projection before assigning companion identities',()=>{
  expect(()=>mergeNativeOutline(section(),'- One\n',{before:['one'],after:['one']})).toThrow('geändert');
 });
 it('keeps CRLF sections compatible with the workshop parser',()=>{
  const text=projectionText('- First <!-- em-note:first -->\r\n\t- Child <!-- em-note:child -->\r\n','excerpt-outline-mindmap: nodeWidth:300\n',2);
  expect(text).toContain('eome-outline-format: 2\r\n');
  expect(text).not.toMatch(/(?<!\r)\n/u);
  expect(splitProjection(text).body).toBe('- First\r\n\t- Child\r\n');
 });
});
