import { readFileSync } from 'node:fs';
import { describe,expect,it,vi } from 'vitest';
import { importArgdown } from '../src/experimental/argument-workshop/exchange/parse';
import { exportArgdown } from '../src/experimental/argument-workshop/exchange/print';
import { derivations,validateModel } from '../src/experimental/argument-workshop/exchange/model';
import { blankWorkshop,readWorkshop } from '../src/experimental/argument-workshop/codec';
import { workshopSnapshot } from '../src/experimental/argument-workshop/controller';
import { appendDebate,copyCards } from '../src/experimental/argument-workshop/card-clipboard';
import { editEntity,moveCard,reviewEntity } from '../src/experimental/argument-workshop/operations';
import { pasteExcerpt } from '../src/experimental/argument-workshop/excerpt-paste';
import { workshopChecks } from '../src/experimental/argument-workshop/checks';

vi.mock('obsidian',async original=>({...await original<Record<string,unknown>>(),Modal:class {},parseYaml:(await import('yaml')).parse}));

describe('RFC lexical and semantic rules',()=>{
  it('preserves directives, anchors and non-RFC hyperedges as text in pure mode',()=>{
    const {document}=importArgdown('[a]: Note ^r\n  @gloss: text\n\n[a] + [b] +> [c] ^r\n\n@comment([a]): text');
    expect(document.cards.map(c=>c.markdown)).toEqual(['Note ^r @gloss: text','[a] + [b] +> [c] ^r','@comment([a]): text']);
  });
  it('handles comments, includes, escapes, data on a child, continuation and headings',()=>{
    const text='===\ntitle: Debate\n===\n\n# First\n\n@include(p.ad)\n\n## Detail\n\n[a]\n  <- [c]: C {source: q}\n\n* Ignore @[note]';
    const files=new Map([['p.ad','[a]: A /* multi\nline */ https://example.org // end\n// comment\n\\- prose\n\n@include(p.ad)']]);
    const {document,warnings,source}=importArgdown(text,files);
    expect(document.definitions.get('a')?.markdown).toBe('A  https://example.org - prose');
    expect(warnings).toHaveLength(3);
    expect(source).not.toContain('eome-argdown-front');
    expect(()=>importArgdown(text)).toThrow(/p.ad/);
    expect(importArgdown(exportArgdown(source).text).document.cards.length).toBe(document.cards.length);
  });
  it('separates duplicate statements, namespaces, logical hyperedges and references',()=>{
    const {document}=importArgdown('[A]: first\n\n[A]: second\n\n<A>: argument\n\n[A] == [B] == [D]\n[A] ! [B] ! [C]\n[A] | [B]\n<A> +> [A] <- [C]');
    const {binary,logic}=validateModel(document);
    expect(binary.map(e=>e.target)).toEqual(['A','A']);
    expect(binary[0].source).not.toBe('A');
    expect(logic.map(l=>l.symbol)).toEqual(['==','==','!','|','==']);
    expect(logic[2].members).toEqual(['A','B','C']);
    expect(document.cards.filter(c=>c.markdown==='second')).toHaveLength(1);
  });
  it('uses the child indentation stack and reports uneven dedents',()=>{
    const {document,warnings}=importArgdown('[A]\n    <- [B]\n        <+ [C]\n      - [D]\n      <+ [E]');
    expect(warnings).toHaveLength(1);
    expect(validateModel(document).binary.map(e=>[e.source,e.target])).toEqual([['B','A'],['C','B'],['D','A'],['E','D']]);
    expect(()=>importArgdown('[A]\n  + [B]\n - [C]')).toThrow(/DEDENT/);
  });
  it('derives inheritance, anchoring and subdebate containment without asserting them',()=>{
    const source='# Debate\n\n[p] == [x]\n[x] +> [p]\n[c] -> [y]\n[c] >< [y]\n\n## Inner\n\n<A>\n\n(P1) [p]\n----\n  <_ <B>\n(C1) [c]';
    const result=importArgdown(source);
    const model=validateModel(result.document),query=derivations(result.document);
    expect(query.inherited('A','y','attack')).toBe(true);
    expect(query.inherited('x','A','support')).toBe(true);
    expect(query.anchored(model.binary.find(e=>e.kind==='attack')!)).toBe(true);
    const groups=[...model.groups.keys()];
    expect(query.nestedIn(groups[1],groups[0])).toBe(true);
    expect(result.source).not.toMatch(/inherited|anchored|nestedIn/);
    expect(model.binary.find(e=>e.kind==='undercut')?.target).toBe('A');
  });
  it('round-trips explicit multi-step premises, undercuts and reports omitted inference Data',()=>{
    const source='<A>: Gist\n\n(P1) [a]\n(P2) [b]\n----\n(C1) [c]\n(P3) [d]\n--\nby @P1 and @C1 {rule: X}\n--\n(C2) [e]\n  _ <objection>';
    const result=importArgdown(source);
    const steps=(s:string)=>[...readWorkshop(s).definitions.values()].filter(c=>c.properties.definition?.kind==='inference').map(c=>c.properties.definition?.premises);
    expect(steps(result.source)).toEqual([['a','b'],['a','c']]);
    for (const mode of ['rfc-0001'] as const) {
      const after=importArgdown(exportArgdown(result.source,mode).text);
      expect(steps(after.source)).toEqual(steps(result.source));
      expect(result.warnings.length).toBeGreaterThan(0);
    }
  });
  it.each([
    ['[a] -> [a]','noStatementSelfLoop'],['[a] _> [b]','relationTargets'],['<A> == [x]',''],
    ['[a] ! [b] ! [a]',''],['(1) A\n(1) X\n----\n(2) C','PcsLabel'],
    ['(1) A\n-- @2 --\n(2) C','PcsStatementRef'],
    ['(1) [a]\n----\n(2) [b]\n-- @1 --\n(3) [c]','oneFinalConclusion'],
    ['(1) [a]\n----\n(2) [b]\n(3) [c]\n-- @3 --\n(4) [b]','argumentsFeedConnected'],
  ])('rejects invalid model %s',(source,rule)=>expect(()=>importArgdown(source)).toThrow(new RegExp(rule)));
});


describe('Exchange boundaries',()=>{
  for (const name of ['freedom','denklandschaft']) it('reports unsupported objects in '+name,()=>{
    const source=readFileSync(new URL('../docs/argument-workshop/'+name+'.md',import.meta.url),'utf8');
    const result=exportArgdown(source);
    expect(result.omissions.join(' ')).toContain('j-201');
    expect(result.omissions.join(' ')).toContain('r-103');
    expect(result.text).not.toContain('[j-201]');
    expect(importArgdown(result.text).document.definitions.size).toBe(5);
  });
  it('rejects obsolete exchange profiles',()=>{
    expect(()=>importArgdown('===\neome-format: eome-argdown-1\n===\n[a]')).toThrow();
  });
});
