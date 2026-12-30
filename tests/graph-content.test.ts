import {describe,it,expect,vi} from 'vitest';
import type {Plugin} from 'obsidian';
import {defaults,migrateSettings,validateSettings} from '../src/config';
import {addArea,groupsAt,isVisible,placeSynopsis,removeArea,reorderSynopsis,resetPresentation,setVisible,synopsisLabel,synopsisPlacement} from '../src/graph/synopsis-layout';
import {SynopsisGraph,synopsisDepths,synopsisFields} from '../src/graph/synopsis';
import {sourceFor,type BaseSource} from '../src/graph/content';
import {SynopsisAssignmentIndex} from '../src/graph/synopsis-assignments';
import {baseMarkdown,baseDefinition,compactView,embedLink,registerGraphBases} from '../src/graph/bases';
import {previewGraph} from '../src/ui/settings/graph-preview';
import {edge,graph} from './fixtures';

const a='Quelle.md',b='Ziel.md',c='Alt.md',d='Ordner/Ziel.md',e='Isoliert.md';
function sample(separate:boolean){
 const g=graph(),s=defaults();
 g.fields=['A','B','down'];g.groups=[{label:'G',fields:['A','B']}];
 g.inferenceRules=[{chain:['down'],field:'A',rounds:1,reversed:true}];
 const link=(x:string,y:string,field:string)=>edge(x,y,{field});
 g.edges=[link(a,b,'A'),link(b,c,'B'),link(a,d,'B'),link(d,e,'B'),link(e,a,'B'),link(e,b,'down'),edge(a,c,{field:'B',explicit:false})];
 s.synopsis={sources:{broader:{kind:'breadcrumbs',group:'G',separate},similar:{kind:'breadcrumbs',group:'G',separate}},fields:{narrower:['down']}};
 return {s,g,m:new SynopsisGraph(g,s)};
}

describe('typed graph groups',()=>{
 it('traverses merged and independent fields without promoting transitive edges',()=>{
  const joint=sample(false).m,split=sample(true).m;
  for(const model of [joint,split]){
   expect(model.neighbors(a,'broader')).toEqual([b,d]);
   expect(model.entries(a,'similar',1).map(entry=>entry.note.id)).toEqual([b,d]);
   expect(model.neighbors(b,'broader')).toContain(e);
   expect(model.neighbors(e,'narrower')).toContain(b);
   expect([...model.ancestorPaths(a,'all')].length).toBeLessThan(5);
  }
  expect(joint.entries(a,'similar',2)[0]!.children.map(x=>x.note.id)).toEqual([c,e]);
  expect(split.entries(a,'similar',2)[0]!.children.map(x=>x.note.id)).toEqual([e]);
  expect([...joint.ancestorPaths(a,3)].map(p=>p.notes.map(n=>n.id))).toEqual([[c,b],[e,b],[e,d]]);
  expect([...split.ancestorPaths(a,3)].map(p=>p.notes.map(n=>n.id))).toEqual([[e,b],[e,d]]);
 });
 it('resolves current field group members and preserves missing group references and original inverse records',()=>{
  const {s,g}=sample(true),before=JSON.stringify(s);
  expect(new SynopsisAssignmentIndex(g,s).get(b,e,['A'])).toEqual([{field:'down',source:e,target:b}]);
  g.groups[0]!.fields=['B','Gone'];
  expect(synopsisFields(g,s).broader).toEqual(['B']);
  g.groups=[];
  expect(synopsisFields(g,s).broader).toEqual([]);
  expect(JSON.stringify(s)).toEqual(before);
 });
 it('keeps old mixed sources, direct property links, legacy depth and custom names through pure reads',()=>{
  const s=defaults(),g=graph(),id=addArea(s,'left');
  g.propertyFields=['People'];g.propertyLinks=[{source:a,target:b,field:'People',resolved:true},{source:b,target:c,field:'People',resolved:true}];
  g.edges=[edge(a,d)];s.synopsis={...s.synopsis,fields:{[id]:['Überbau','People','Missing']},labels:{[id]:'References'},depths:{[id]:'all'}};
  const before=JSON.stringify(s),saved=migrateSettings(s);
  expect(sourceFor(saved,g,id).kind).toBe('legacy');
  expect(synopsisLabel(saved,id)).toBe('References');
  expect(synopsisDepths(saved)[id]).toBe('all');
  expect(new SynopsisGraph(g,saved).neighbors(a,id)).toEqual([d,b]);
  previewGraph(g,saved);
  expect(JSON.stringify(s)).toBe(before);
  const props=addArea(saved,'list','properties');
  saved.synopsis!.fields![props]=['People','Überbau'];
  const model=new SynopsisGraph(g,saved);
  expect(synopsisDepths(saved)[props]).toBe(1);
  expect(model.neighbors(a,props)).toEqual([b]);
  expect(model.neighbors(b,props)).toEqual([c]);
  expect(model.entries(a,props,2)[0]!.children[0]!.note.id).toBe(c);
  expect(model.neighbors(c,props)).toEqual([]);
 });
 it('orders fixed list items, preserves hidden settings and safely removes only custom groups',()=>{
  const s=defaults(),md=addArea(s,'right','markdown'),base=addArea(s,'list','base');
  expect(synopsisPlacement(s,md).position).toBe('list');
  setVisible(s,'tags',true);placeSynopsis(s,'tags','list','examples');
  expect(groupsAt(s,'list')[0]).toBe('tags');
  reorderSynopsis(s,'tags',1);expect(groupsAt(s,'list')[1]).toBe('tags');
  const before=groupsAt(s,'list');setVisible(s,'backlinks',false);expect(isVisible(s,'backlinks')).toBe(false);
  setVisible(s,'backlinks',true);expect(groupsAt(s,'list')).toEqual(before);
  placeSynopsis(s,base,'top');expect(synopsisPlacement(s,base).position).toBe('list');
  setVisible(s,md,false);resetPresentation(s);
  expect(s.synopsis!.sources![md]?.kind).toBe('markdown');
  removeArea(s,md);expect(JSON.stringify(s)).not.toContain(md);validateSettings(s);
 });
 it('rejects invalid source and placement combinations',()=>{
  const s=defaults(),id=addArea(s,'list','base');
  s.synopsis!.placements![id]={position:'top',order:0};
  expect(()=>validateSettings(s)).toThrow();
  expect(()=>migrateSettings({...defaults(),synopsis:{sources:{broader:{kind:'markdown'}}}})).toThrow();
 });
});

describe('native Bases adapter',()=>{
 const yaml='filters: file.ext == "md"\nformulas:\n  name: file.name\nviews:\n  - name: A\n    type: list\n  - name: B\n    type: table\n    limit: 3\n    sort: [{property: file.name, direction: DESC}]\n    groupBy: {property: file.folder, direction: ASC}';
 const source:BaseSource={kind:'base',path:'Files.base',mode:'file',view:'B',compact:false,yaml};
 it('keeps native embeds, filters, formulas, sorting, grouping and limit in the selected compact view',()=>{
  expect(baseMarkdown(source,yaml)).toBe('![[Files.base#B]]');
  const block=baseMarkdown({...source,compact:true},yaml);
  const query=baseDefinition(block.split('\n').slice(1,-1).join('\n'));
  expect(query).toEqual({...baseDefinition(yaml),views:[{...baseDefinition(yaml).views[1],type:compactView}]});
  expect(baseMarkdown({...source,mode:'inline'},yaml)).toContain('type: table');
  expect(baseDefinition(yaml).views[1]!.type).toBe('table');
  expect(()=>baseMarkdown({...source,view:'missing'},yaml)).toThrow();
  expect(()=>baseDefinition('views: []')).toThrow();
  expect(embedLink('File.md','^block')).toBe('![[File.md#^block]]');
  expect(()=>embedLink('File.md','a]]\n![[other')).toThrow();
 });
 it('degrades gracefully without the core plugin or registration API',()=>{
  expect(registerGraphBases({} as Plugin)).toBe(false);
  expect(registerGraphBases({registerBasesView:vi.fn(()=>false)} as unknown as Plugin)).toBe(false);
 });
});
