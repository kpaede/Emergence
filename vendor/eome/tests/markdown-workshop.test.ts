import {duplicateJunction} from '../src/experimental/argument-workshop/card-clipboard';
import {paragraphActions} from '../src/experimental/argument-workshop/paragraphs';
import {layoutWorkshop} from '../src/experimental/argument-workshop/map-layout';
import {changePlacement} from '../src/experimental/argument-workshop/operations';
import {describe,it,expect,vi} from 'vitest';
import {readFileSync} from 'node:fs';
import {blankWorkshop,changeNotation,readWorkshop,refreshLabels,standardOutline} from '../src/experimental/argument-workshop/codec';
import {decodeArgumentCard,encodeArgumentCard} from '../src/experimental/argument-workshop/outline-syntax';
import {workshopSnapshot,WorkshopController} from '../src/experimental/argument-workshop/controller';
import {editEntity,moveCard,reviseDefinition,reuseEntity} from '../src/experimental/argument-workshop/operations';
import {insertContent,attach,changeContent,leaveRelation,reviseRelation} from '../src/experimental/argument-workshop/landscape';
import {cardSubtypes} from '../src/experimental/argument-workshop/card-subtypes';
import {subtypes,contentKeys,creationDefinition,familyKeys} from '../src/experimental/argument-workshop/vocabulary';
import {appendDebate,copyCards} from '../src/experimental/argument-workshop/card-clipboard';
import {deleteCards} from '../src/experimental/argument-workshop/delete-cards';
import {essayPlan} from '../src/experimental/argument-workshop/essay-plan';
import {workshopChecks} from '../src/experimental/argument-workshop/checks';
import {pasteExcerpt} from '../src/experimental/argument-workshop/excerpt-paste';
vi.mock('obsidian',async original=>({...await original<Record<string,unknown>>(),Modal:class {},Notice:class {},parseYaml:(await import('yaml')).parse}));

const header=blankWorkshop();
const example=readFileSync(new URL('../docs/argument-workshop/denklandschaft.md',import.meta.url),'utf8');
const body='Kartentyp: Aussage\nZiel: Kommentar\n\n- text\n  - sublist\n\n[@abc, p. 22] [x](#^a "r") [[A]]\n> Text\n~~~ts\nID: x\n~~~\n\n[^1]: note  \n';
const doc=header+'- ID: a\n  A\n- ID: b\n  B\n- ID: c\n  C\n';
const cyclic=doc+'- ID: d\n  Verbindung r1: [two](#^e "r2")\n  Beziehungstyp: Kritik/one\n  D\n- ID: e\n  Verbindung r2: [one](#^d "r1")\n  Beziehungstyp: Keine/two\n  E\n';
const controllerFor=(initial:string)=>{
  let disk=initial;
  const controller=new WorkshopController({workspace:{getLeavesOfType:()=>[]},vault:{read:async()=>disk,process:async(_:unknown,fn:(x:string)=>string)=>{disk=fn(disk);}}} as never,{path:'test.md',basename:'test'} as never,async()=>true);
  controller.load(initial);
  return {controller,read:()=>disk,external:(s:string)=>{disk=s;}};
};
describe('Markdown workshop grammar v1',()=>{
  it('scopes parsing to the opening header and preserves literal Markdown and line endings',()=>{
    for(const text of [body,'Ziel: Literal','Kommentar: Literal','Kartentyp\\: Literal','ID: x\n\n\nFoo','\n\nSecond paragraph','@ref: Body','[x]: link','---\nID: 1','Verbindung invalid!: text','\n','  spaces  ']) {
      const updated=editEntity(doc.replace(/\n/g,'\r\n'),'a',text);
      expect(readWorkshop(updated).cards[0].markdown).toBe(text);
      expect(updated.replace(/\r\n/g,'')).not.toContain('\n');
    }
    const card=decodeArgumentCard('Kartentyp: Begriff\nUnbekannt: 1\nID: ignored');
    expect(card.warning).toBe('Unbekannt: 1');
    expect(card.markdown).toBe('Unbekannt: 1\nID: ignored');
    expect(decodeArgumentCard('Kartentyp: Aussage\nKartentyp\\: Wort').markdown).toBe('Kartentyp: Wort');
    for(const raw of ['@a: Text','[a]: Text','Quelle [b]: Q','@include(a)']) expect(decodeArgumentCard(raw).transient).toBe(true);
  });
  it.each(['Kartentyp: Falsch','ID: 9','ID: a\nID: b','Kartentyp: Aussage/','Kartentyp: Aussage /nein','ID: a\nAkzeptanz: Hmm','ID: a\nVerbindung r: [x](URL)','ID: a\nBeziehungstyp: Kritik','ID: a\nVerbindung r: [x](#^b)\nRichtung: Vom Ziel\nRichtung: Zum Ziel','ID: a\nKommentar: |2\n  x'])('rejects malformed or contradictory fields %s',s=>expect(()=>decodeArgumentCard(s)).toThrow());
  it('keeps reference-only cards unaddressed and refreshes labels after stripping temporary IDs',async()=>{
    const {controller,read}=controllerFor(doc+'- Kartentyp: Aussage\n  Bezug: [A](#^a)\n  See also [A](#^a)\n');
    await controller.mutate(s=>editEntity(s,'a','**Mein** foo_bar'));
    expect(read()).toContain('- Kartentyp: Aussage\n  Bezug: [Mein foo\\_bar](#^a)\n  See also [A](#^a)');
  });
  it('validates duplicate ids, missing targets and contradictory references',()=>{
    expect(()=>readWorkshop(doc+'- ID: a\n')).toThrow();
    expect(()=>readWorkshop(doc+'- ID: x\n  Verbindung a: [b](#^b)\n')).toThrow();
    const snapshot=workshopSnapshot(doc+'- ID: x\n  Bezug: [A](#^a)\n  Verbindung r: [missing](#^absent)\n');
    expect(snapshot.graph.diagnostics.length).toBeGreaterThanOrEqual(2);
  });
  for(const lang of ['de','en'] as const) it('round-trips every type, suggestion and free label in '+lang,()=>{
    const check=(definition:ReturnType<typeof creationDefinition>)=>{
      const text=encodeArgumentCard(body,{placement:'x',entity:'x',definition,position:{x:-0.7,y:2}},lang);
      const decoded=decodeArgumentCard(text);
      expect(decoded.markdown).toBe(body);
      expect(encodeArgumentCard(decoded.markdown,decoded.properties,lang)).toEqual(text);
      return decoded.properties.definition!;
    };
    for(const key of contentKeys) for(const name of [...cardSubtypes[key],'A/B: Überlegung']) expect(check(creationDefinition(key,name)).subtype).toBe(name);
    for(const family of familyKeys) for(const subtype of [...subtypes[family],'Freier Typ: A/B']) {
      const r={id:'r',target:'t',family,subtype,caption:'foo\n\nKommentar: value',explanation:'x\n  y',direction:'both' as const,participants:['a','b'],sketch:false};
      expect(check({...creationDefinition('argument'),relations:[r]}).relations![0]).toMatchObject(r);
    }
    const d=check({kind:'source',sourceType:'publication',citation:body,context:'|1',label:'Text',assessment:{reliability:'solid'},comments:[{text:body,id:'id1',done:true,verdict:'needs-work'}]});
    expect(d.citation).toBe(body);
    expect(d.comments![0].text).toBe(body);
  });
  it('changes controlled language without translating arbitrary text',()=>{
    const en=changeNotation(example,'en');
    expect(en).toContain('Card type: Statement/Arbeitsthese');
    expect(en).toContain('Relation type: Support/Begründet');
    expect(en).toContain('Line label: Unzureichendes Freiheitskriterium');
    expect(en).toContain('Inferential strength: Strong');
    expect(changeNotation(en,'de')).toBe(standardOutline(readWorkshop(example)));
    expect(readWorkshop(en).cards.map(c=>c.markdown)).toEqual(readWorkshop(example).cards.map(c=>c.markdown));
  });
  it('leaves plain cards unaddressed until needed and protects saves from races',async()=>{
    const {controller,read,external}=controllerFor(header+'- One\n- Two\n- Untouched\n');
    const [a,b]=controller.snapshot!.document.cards.map(c=>c.properties.entity);
    await controller.mutate(s=>editEntity(s,a,'Edited'));
    expect(read()).toBe(header+'- Edited\n- Two\n- Untouched\n');
    await controller.mutate(s=>attach(s,a,{content:'statement',predicate:{family:'none',direction:'symmetric',sketch:false}},{kind:'card',id:b}));
    expect(read()).toContain('[Two](#^'+b+')');
    expect(read()).toContain('- Untouched\n');
    const relation=controller.snapshot!.relations[0];
    await controller.mutate(s=>reviseRelation(s,relation.id,()=>undefined));
    expect(read()).toContain('ID: '+b);
    external(read()+'- Concurrent edit\n');
    await expect(controller.mutate(s=>editEntity(s,b,'Overwrite'))).rejects.toThrow();
    expect(read()).toContain('Concurrent edit');
  });
  it('keeps backlinks to a shared relation when deleting its original owner',()=>{
    const s=doc.replace('  A','  Verbindung r: [B](#^b)\n  Ausgehend von: [C](#^c)\n  Beziehungstyp: Stützung/Grund\n  A')
      .replace('  B\n','  Bezug: [Grund](#^a "r")\n  B\n');
    const changed=deleteCards(s,new Set(['a']));
    expect(changed).toContain('Bezug: [Grund](#^c "r")');
    expect(workshopSnapshot(changed).graph.diagnostics).toEqual([]);
    expect(deleteCards(changed,new Set(['c']))).not.toContain('Bezug:');
  });
  it('promotes a reused occurrence without moving it to the deleted coordinates or changing its draft state',()=>{
    const source=header+'- ID: original\n  Position: 10, 20\n  Original\n- Wiederverwendung: [Original](#^original)\n  Vorkommen: copy\n  Position: 210, 220\n  Entwurf: Ja\n';
    const retained=readWorkshop(deleteCards(source,new Set(['original']))).definitions.get('original')!;
    expect(retained.properties).toMatchObject({placement:'copy',draft:true,position:{x:210,y:220}});
    expect(retained.markdown).toBe('Original');
  });
  it('updates titles, escaped labels and owner hints without touching body links',()=>{
    let s=doc.replace('  A','  Verbindung r: [B](#^b)\n  Ausgehend von: [C](#^c)\n  Beziehungstyp: Stützung/Grund\n  A');
    s+='- ID: d\n  Verbindung m: [Grund](#^a "r")\n  Beziehungstyp: Kritik\n  [Grund](#^a "r")\n';
    s=leaveRelation(s,'r','a');
    expect(s).toContain('[Grund](#^c "r")');
    s=reviseRelation(s,'r',r=>({...r,caption:'[Title]'}));
    expect(s).toContain('[\\[Title\\]](#^c "r")');
    expect(s).toContain('  [Grund](#^a "r")');
    expect(refreshLabels(s)).toBe(s);
    expect(pasteExcerpt(s,'b','Thought').first).toMatch(/^e-[a-f0-9]{24}$/);
  });
  it('retains junction identity and independent labels after participant removal and keeps it out of essays',()=>{
    const s=deleteCards(example,new Set(['c-102','c-103']));
    const snapshot=workshopSnapshot(s);
    expect(snapshot.document.definitions.get('j-201')?.properties.definition?.junction?.participants).toEqual([]);
    expect(snapshot.relations.some(r=>r.target==='j-201')).toBe(true);
    expect(workshopChecks(snapshot).hints.some(h=>h.rule==='incomplete-junction')).toBe(true);
    expect(essayPlan(snapshot).sections.some(section=>section.fields.some(f=>f.row.card.entity==='j-201'))).toBe(false);
  });
  it('rekeys both sides of a meta-cycle and reused placements when copying',()=>{
    const snapshot=workshopSnapshot(reuseEntity(cyclic,'d','again'));
    const clip=readWorkshop(copyCards(snapshot,new Set(snapshot.document.cards.map(c=>c.properties.placement))));
    const after=workshopSnapshot(appendDebate(cyclic,clip));
    expect(after.relations).toHaveLength(4);
    expect(new Set(after.relations.map(r=>r.id)).size).toBe(4);
    expect(after.graph.diagnostics).toEqual([]);
  });
  it('splits and rejoins paragraphs while retaining the original identity',async()=>{
    const s=editEntity(doc,'a','One\n\nTwo');
    const {controller,read}=controllerFor(s);
    await controller.mutate(paragraphActions(controller.snapshot!,'a').split!);
    expect(read()).toContain('- Two\n');
    await controller.mutate(paragraphActions(controller.snapshot!,'a').merge!);
    expect(read()).toBe(s);
    expect(paragraphActions(controller.snapshot!,'a').merge).toBeUndefined();
  });
  it('drops a junction as a child and connects an independent wire to its dot',()=>{
    const tool={content:'junction',predicate:{family:'support',direction:'forward',sketch:false}} as const;
    const child=insertContent(doc,{tool,destination:{kind:'card',id:'a'}},'hub');
    const connected=attach(child,'b',tool,{kind:'card',id:'hub'});
    const view=workshopSnapshot(connected);
    expect(view.bindings.parent.get('hub')).toBe('a');
    expect(view.relations.map(r=>[r.source,r.target])).toEqual([['hub','a'],['b','hub']]);
    expect(layoutWorkshop(view).cards.get('hub')).toMatchObject({width:32,height:32});
    expect(workshopChecks(view).hints.some(h=>h.rule==='incomplete-junction')).toBe(false);
  });
  it('duplicates a junction with original endpoints and ignores stored coordinates in tree layout',()=>{
    const s=duplicateJunction(example,'j-201');
    const hubs=readWorkshop(s).cards.filter(c=>c.properties.definition?.kind==='junction');
    expect(hubs).toHaveLength(2);
    expect(hubs[1].properties.definition?.junction).toEqual(hubs[0].properties.definition?.junction);
    const snapshot=workshopSnapshot(changePlacement(s,'j-201',{position:{x:120,y:37}}));
    const layout=layoutWorkshop(snapshot);
    const original=layoutWorkshop(workshopSnapshot(s)).cards.get('j-201')!;
    expect(layout.cards.get('j-201')).toMatchObject({x:original.x,y:original.y});
    expect(snapshot.document.definitions.get('j-201')?.properties.position).toEqual({x:120,y:37});
    expect(layout.relations.length-snapshot.relations.length).toBe(6);
  });
  it('checks a reproducible stateful sequence including undo and redo after each operation',async()=>{
    let seed=412;
    const random=(n:number)=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed%n;};
    const {controller,read}=controllerFor(cyclic+ '- Kartentyp: Verbindungsknoten\n  ID: j\n  Ziel: [B](#^b)\n  Beziehungstyp: Keine\n');
    for(let i=0;i<180;i++){
      const before=read();
      const f=familyKeys[random(familyKeys.length)],type=contentKeys.filter(x=>x!=='junction')[random(6)];
      const op=random(7);
      await controller.mutate(s=>{
        if(op===0)return editEntity(s,'b','Body '+i+'\n'+body);
        if(op===1)return changeContent(s,'b',type,'Subtype/'+i);
        if(op===2)return reviseRelation(s,'r1',r=>({...r,caption:'Line '+i,family:f}));
        if(op===3)return reviseDefinition(s,'j',{label:'Name '+i,junction:{participants:i%2?['a','b']:[],family:f,target:'b',sketch:false,direction:'both'}});
        if(op===4)return moveCard(s,'c',i%2?'a':'b',true);
        if(op===5)return changeNotation(s,i%2?'en':'de');
        return s.includes('Placement: other')||s.includes('Vorkommen: other') ? deleteCards(s,new Set(['other'])):reuseEntity(s,'a','other');
      });
      const after=read();
      expect(refreshLabels(after)).toBe(after);
      const doc=readWorkshop(after);
      expect(doc.definitions.size).toBe(6);
      expect(standardOutline(readWorkshop(standardOutline(doc)))).toBe(standardOutline(doc));
      expect(controller.snapshot!.graph.diagnostics).toEqual([]);
      if(before===after) continue;
      expect(await controller.restore(false)).toBe(true);
      expect(read()).toBe(before);
      expect(await controller.restore(true)).toBe(true);
      expect(read()).toBe(after);
    }
  });
});
