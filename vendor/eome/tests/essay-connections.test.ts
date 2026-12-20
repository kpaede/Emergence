import {describe,it,expect,vi} from 'vitest';
import {workshopSnapshot} from '../src/experimental/argument-workshop/controller';
import {essayConnections} from '../src/experimental/argument-workshop/essay-connections';

vi.mock('obsidian',async original=>({...await original<Record<string,unknown>>(),Modal:class {}}));

const header='---\neome-view: workshop\neome-outline-format: 2\n---\n';
describe('essay relation cues',()=>{
 it('preserves the named target and map caption independently of the essay order',()=>{
  const snapshot=workshopSnapshot(header+'- ID: reason\n  Verbindung supports: [Meine These](#^thesis)\n  Beziehungstyp: Stützung\n  Linienbeschriftung: Eigene Stützung\n  Grund\n- ID: other\n  Andere Karte\n- ID: thesis\n  Meine These\n');
  expect(essayConnections(snapshot,'reason')).toEqual([{id:'supports',label:'Eigene Stützung',arrow:'→',target:'Meine These',placement:'thesis',family:'support'}]);
  expect(essayConnections(snapshot,'other')).toEqual([]);
 });
 it('uses the name, later text or a numbered type instead of opaque target IDs',()=>{
  const text=header+'- ID: a\n  Verbindung r: [x](#^e-123456)\n  Grund\n- Kartentyp: Frage\n  ID: e-123456\n';
  const name=(tail:string)=>essayConnections(workshopSnapshot(text+tail),'a')[0].target;
  expect(name('')).toMatch(/^(Frage|Question) · 2$/);
  expect(name('  \n  Späterer Text\n')).toBe('Späterer Text');
  expect(name('  Bezeichnung: Eigener Name\n  Text\n')).toBe('Eigener Name');
 });
 it('shows shared participants, reverse arrows and relation targets',()=>{
  const snapshot=workshopSnapshot(header+'- ID: a\n  Verbindung joint: [These](#^thesis)\n  Ausgehend von: [Zweiter Grund](#^b)\n  Beziehungstyp: Stützung\n  Richtung: Vom Ziel\n  Erster Grund\n- ID: b\n  Zweiter Grund\n- ID: thesis\n  These\n- ID: criticism\n  Verbindung attack: [Stützung](#^a "joint")\n  Beziehungstyp: Kritik\n  Kritik\n');
  expect(essayConnections(snapshot,'b')[0]).toMatchObject({id:'joint',arrow:'←',target:'These',placement:'thesis'});
  expect(essayConnections(snapshot,'criticism')[0]).toMatchObject({id:'attack',placement:'a',family:'critique'});
 });
 it('includes inferential links while leaving essay attachments out of the map cues',()=>{
  const snapshot=workshopSnapshot(header+'- ID: a\n  Verknüpfung supports: Stützung [These](#^b)\n  Grund\n- ID: b\n  These\n- Kartentyp: Essay\n  ID: text\n  Verknüpfung essay: Essay zu [These](#^b)\n  Absatz\n');
  expect(essayConnections(snapshot,'a')[0]).toMatchObject({arrow:'→',target:'These',placement:'b'});
  expect(essayConnections(snapshot,'text')).toEqual([]);
 });
});
