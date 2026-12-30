import {describe,expect,it} from 'vitest';
import {defaults,migrateSettings,validateSettings} from '../src/config';
import {addArea,placeSynopsis,removeArea,synopsisAt,synopsisLabel,synopsisPositions} from '../src/graph/synopsis-layout';
import {additionalLinks} from '../src/graph/property-links';
import {SynopsisGraph,synopsisDepths} from '../src/graph/synopsis';
import {previewGraph} from '../src/ui/settings/graph-preview';
import {edge,graph} from './fixtures';

const source='Quelle.md',field='Verknüpfte Personen';
function fixture(){
 const g=graph();
 g.propertyFields=[field];
 g.propertyLinks=additionalLinks(source,{frontmatterLinks:[
  {key:field+'.0',link:'Ziel#Heading'},{key:field+'.1',link:'Unterordner/Neu|Alias'},
  {key:field+'.2',link:'Ziel'},{key:field+'.3',link:'Foto.png'},
  {key:'emergence-main-document',link:'Ziel'},
 ]},[],path=>path==='Ziel'?'Ziel.md':undefined);
 g.edges=[edge(source,'Ziel.md',{layer:'obsidian',field:'',occurrences:[{kind:'frontmatter',property:field+'.0'}]})];
 g.unresolved=[{source,link:'Unterordner/Neu',count:1,occurrences:[{kind:'frontmatter',property:field+'.1'}]}];
 return g;
}

describe('Graph property sources and areas',()=>{
 it('groups resolved and missing property targets without promoting them to writable fields or free references',()=>{
  const g=fixture(),model=new SynopsisGraph(g,defaults());
  expect(g.fields).not.toContain(field);
  expect(model.extraFields(source)).toEqual([field]);
  expect(model.fieldNeighbors(source,field)).toMatchObject([{id:'Ziel.md'},{title:'Neu',sourcePath:source,linktext:'Unterordner/Neu',exists:false}]);
  expect(model.neighbors(source,'links')).toEqual([]);
  g.edges[0]!.occurrences.push({kind:'body',line:9});
  g.unresolved[0]!.occurrences!.push({kind:'body',line:10});
  expect(new SynopsisGraph(g,defaults()).neighbors(source,'links')).toHaveLength(2);
 });
 it('keeps all properties for a shared target and trusts explicit Breadcrumbs IDs for missing notes',()=>{
  const g=graph(),cache={frontmatterLinks:[{key:'Überbau.0',link:'Neu'},{key:field,link:'Neu'}]};
  g.edges=[edge(source,'Ordner/Neu.md'),edge(source,'Ordner/Neu.md',{field,explicit:false})];
  expect(additionalLinks(source,cache,g.edges,()=>undefined)).toEqual([{field,source,target:'Neu',resolved:false}]);
 });
 it('shows stored work properties even if the source lacks a work tag',()=>{
  const g=graph();g.nodes[0]!.properties=['Konzept'];g.fields.push('Konzept');
  g.edges=[edge(source,'Ziel.md',{field:'Konzept'})];
  expect(new SynopsisGraph(g,defaults()).extraFields(source)).toContain('Konzept');
 });
 it('persists independent ordered areas, renders their preview and restores automatic property display on removal',()=>{
  const s=defaults(),g=fixture(),first=addArea(s,'left'),second=addArea(s,'left');
  s.synopsis!.fields={[first]:[field],[second]:['Überbau']};
  s.synopsis!.depths={[first]:2};
  expect(synopsisAt(s,'left')).toEqual(['similar',first,second]);
  expect(synopsisLabel(s,first)).toBe(field);
  const saved=migrateSettings(JSON.parse(JSON.stringify(s)));
  for(const position of synopsisPositions){
   placeSynopsis(saved,first,position);
   expect(synopsisAt(saved,position)).toContain(first);
  }
  placeSynopsis(saved,first,'left',second);
  expect(synopsisAt(saved,'left')).toEqual(['similar',first,second]);
  expect(synopsisDepths(saved)[second]).toBe(1);
  const model=new SynopsisGraph(g,saved);
  expect(model.neighbors(source,first)).toHaveLength(2);
  expect(model.extraFields(source)).toEqual([]);
  const preview=previewGraph(g,saved);
  expect(synopsisLabel(preview.settings,first)).toBe(field);
  expect(new SynopsisGraph(preview.graph,preview.settings).entries('preview.md',first,2)[0]!.children).toHaveLength(1);
  removeArea(saved,first);
  validateSettings(saved);
  expect(JSON.stringify(saved)).not.toContain(first);
  expect(new SynopsisGraph(g,saved).extraFields(source)).toEqual([field]);
 });
 it('rejects unsafe, duplicate and undeclared IDs',()=>{
  for(const custom of [['custom-abc','custom-abc'],['custom-"]'],['similar']]){
   expect(()=>migrateSettings({...defaults(),synopsis:{custom}})).toThrow();
  }
  expect(()=>migrateSettings({...defaults(),synopsis:{labels:{'custom-other':'Unknown'}}})).toThrow();
 });
});
