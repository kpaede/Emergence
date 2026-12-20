import {planTool} from '../src/experimental/argument-workshop/tool-drop';
import {insertContent} from '../src/experimental/argument-workshop/landscape';
import {describe,it,expect,vi} from 'vitest';
import {blankWorkshop} from '../src/experimental/argument-workshop/codec';
import {workshopSnapshot} from '../src/experimental/argument-workshop/controller';
import {branchOf,planBranch,applyBranch} from '../src/experimental/argument-workshop/card-motion';
import {deleteCards} from '../src/experimental/argument-workshop/delete-cards';
import type {ToolChoice} from '../src/experimental/argument-workshop/vocabulary';
vi.mock('obsidian',async original=>({...await original<Record<string,unknown>>(),Modal:class {},Notice:class {},parseYaml:(await import('yaml')).parse}));

const source=blankWorkshop()+'- ID: a\n  Old\n\t- ID: c\n\t  Verbindung r: [Old](#^a)\n\t  Beziehungstyp: Stützung\n\t  Reason\n- ID: b\n  New\n- ID: d\n  Third\n';
const tool:ToolChoice={content:'statement',overrideRelation:true,predicate:{family:'critique',direction:'forward',sketch:false,pattern:'dotted'}};
function move(text=source,choice=tool,ids=['c'],target='b',sibling=false){
  const before=workshopSnapshot(text);
  const {plan}=planBranch(before,branchOf(before,ids),ids[0],target,sibling?
    {kind:'sibling',siblingInsertPosition:'after'}:{kind:'child',childInsertPosition:'last'},choice);
  return workshopSnapshot(applyBranch(text,before,plan!));
}
describe('moving cards on the workshop map',()=>{
  it('retargets an existing line with the chosen type and pattern',()=>{
    expect(move().relations).toMatchObject([{id:'r',source:'c',target:'b',family:'critique',pattern:'dotted'}]);
  });
  it('keeps the existing family until the user picks a different one',()=>{
    expect(move(source,{...tool,overrideRelation:false}).relations).toMatchObject([{id:'r',target:'b',family:'support'}]);
  });
  it('can reconnect the same child after deletion',()=>{
    const after=deleteCards(move().source,new Set(),'r');
    expect(workshopSnapshot(after).relations).toHaveLength(0);
    expect(move(after).relations).toMatchObject([{target:'b',family:'critique'}]);
  });
  it('adds a line for each root without replacing cross-links',()=>{
    const text=source.replace('  Third','  Verbindung other: [Old](#^a)\n  Beziehungstyp: Spannung\n  Third');
    const after=move(text,tool,['c','d']);
    expect(after.relations.filter(r=>r.target==='b')).toHaveLength(2);
    expect(after.relations.find(r=>r.id==='other')).toMatchObject({source:'d',target:'a',family:'tension'});
  });
  it('keeps subordinate connections intact',()=>{
    const text=source.replace('- ID: b','\t\t- ID: e\n\t\t  Verbindung sub: [Reason](#^c)\n\t\t  Beziehungstyp: Spannung\n\t\t  Detail\n- ID: b');
    expect(move(text).relations.find(r=>r.id==='sub')).toMatchObject({target:'c',family:'tension'});
  });
  it('does not drop a line when moving to the top level',()=>{
    expect(move(source,tool,['c'],'d',true).relations).toMatchObject([{id:'r',target:'a'}]);
  });
  it('leaves semantic links intact for purely structural moves',()=>{
    const after=move(source,{content:'statement'});
    expect(after.bindings.parent.get('c')).toBe('b');
    expect(after.relations).toMatchObject([{id:'r',target:'a'}]);
  });
  it('retargets a junction output without adding a parallel line',()=>{
    const text=source.replace('- ID: c\n\t  Verbindung r:', '- Kartentyp: Verbindungsknoten\n\t  ID: c\n\t  Ziel:');
    const after=move(text);
    expect(after.document.definitions.get('c')?.properties.definition?.junction?.target).toBe('b');
    expect(after.relations).toHaveLength(0);
  });
  it('replaces an untyped line even with the default tool',()=>{
    const text=source.replace('Stützung','Keine');
    expect(move(text,{...tool,overrideRelation:false}).relations).toMatchObject([{id:'r',target:'b',family:'critique'}]);
  });
  it('does not draw a second connection when the destination is already linked',()=>{
    const text=source.replace('\t  Reason','\t  Verbindung other: [New](#^b)\n\t  Beziehungstyp: Spannung\n\t  Reason');
    expect(move(text).relations.filter(r=>r.target==='b')).toHaveLength(1);
  });
});

describe('creating cards with the connection handle',()=>{
  const base=workshopSnapshot(source);
  const preset:ToolChoice={content:'concept',subtype:'Grundbegriff',predicate:{
    family:'critique',subtype:'Bestreitet',direction:'both',pattern:'dotted',weight:'thick',sketch:false,
  }};
  it('creates the same connected child as a sample drop, including both subtypes',()=>{
    const {plan}=planTool(base,{type:'tool',from:'a',fromPlacement:'a',tool:preset},{kind:'free'});
    expect(plan?.from).toBeUndefined();
    const after=insertContent(source,plan!,'new');
    const sample=insertContent(source,{tool:preset,destination:{kind:'card',id:'a'}},'new');
    const withoutGeneratedId=(text:string)=>text.replace(/Verbindung e-[a-f0-9]{24}:/,'Verbindung generated:');
    expect(withoutGeneratedId(after)).toEqual(withoutGeneratedId(sample));
    const snapshot=workshopSnapshot(after);
    expect(snapshot.bindings.parent.get('new')).toBe('a');
    expect(snapshot.document.definitions.get('new')?.properties.definition).toMatchObject({content:'concept',subtype:'Grundbegriff'});
    expect(snapshot.relations.find(r=>r.source==='new')).toMatchObject({...preset.predicate,target:'a'});
  });
  it('preserves an outline-only child and never assigns a free position to a ring',()=>{
    const tool:ToolChoice={content:'junction'};
    const {plan}=planTool(base,{type:'tool',from:'c',tool},{kind:'free'});
    const child=workshopSnapshot(insertContent(source,plan!,'ring'));
    expect(child.bindings.parent.get('ring')).toBe('c');
    expect(child.bindings.primary.has('ring')).toBe(false);
    const root=planTool(base,{type:'tool',tool},{kind:'free'}).plan!;
    const out=workshopSnapshot(insertContent(source,root,'ring'));
    expect(out.bindings.parent.has('ring')).toBe(false);
    expect(out.document.definitions.get('ring')?.properties.position).toBeUndefined();
  });
  it('continues to connect existing cards without inserting children',()=>{
    const {plan}=planTool(base,{type:'tool',from:'c',tool:preset},{kind:'card',id:'d'});
    expect(plan).toMatchObject({from:'c',destination:{kind:'card',id:'d'}});
    expect(planTool(base,{type:'tool',from:'c',tool:preset},{kind:'card',id:'c'}).plan).toBeUndefined();
  });
});
