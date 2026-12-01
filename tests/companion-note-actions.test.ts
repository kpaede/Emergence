// @vitest-environment jsdom
import {beforeEach,describe,expect,it,vi} from 'vitest';
import {CompanionNoteActions} from '../src/companion/note-actions';
import {emptyCompanion} from '../src/companion/codec';
import {withWorkbench} from '../src/companion/workbench';
import {installDomHelpers} from './helpers/dom';

vi.mock('obsidian',async original=>({...await original<Record<string,unknown>>(),Component:(await import('./helpers/reader-host')).TestComponent}));
beforeEach(()=>{installDomHelpers();document.body.empty();});
function fixture(){const actions={create:vi.fn(),choose:vi.fn()},entry=new CompanionNoteActions(document.body,actions);return {entry,actions};}
describe('visible entry to companion notes',()=>{
 it('offers only companion creation in outline-only mode without treating free thoughts as a separate document',()=>{
  const f=fixture(),doc={...emptyCompanion('Main.md'),outlineOnly:true};try{f.entry.render(doc);expect(f.entry.root.hidden).toBe(false);const create=f.entry.root.querySelector<HTMLButtonElement>('[data-companion-action=create-companion]')!;expect(create.textContent).toBe('Begleitdokument anlegen');expect(f.entry.root.querySelectorAll('button')).toHaveLength(1);expect(f.entry.root.textContent).not.toContain('Freie Gedanken anlegen');expect(f.actions.create).not.toHaveBeenCalled();create.click();expect(f.actions.create).toHaveBeenCalledOnce();expect(f.actions.choose).not.toHaveBeenCalled();}finally{f.entry.unload();}
 });
 it('shows no open or add buttons for an existing companion, including a hidden free area',()=>{
  const f=fixture();try{for(const doc of [emptyCompanion('Main.md'),withWorkbench(emptyCompanion('Main.md')),{...withWorkbench(emptyCompanion('Main.md')),freeThoughtsHidden:true}]){f.entry.render(doc);expect(f.entry.root.hidden).toBe(true);expect(f.entry.root.querySelector('[data-companion-action=open-free-thoughts],[data-companion-action=add-free-thoughts]')).toBeNull();}}finally{f.entry.unload();}
 });
 it('does not show actions for a missing or loading document and cleans up its own DOM',()=>{
  const f=fixture();f.entry.render(undefined);expect(f.entry.root.hidden).toBe(true);f.entry.unload();expect(document.body.childElementCount).toBe(0);
 });
});
