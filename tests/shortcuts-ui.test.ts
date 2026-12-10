// @vitest-environment jsdom
import {beforeEach,describe,expect,it,vi} from 'vitest';
import {installDomHelpers} from './helpers/dom';
import type {PanelContext} from '../src/ui/panel';
import {initialPanelState} from '../src/ui/panel';
import {renderShortcutLaunchers} from '../src/shortcuts/launcher';
import {shortcutInput} from '../src/shortcuts/context';
import {Platform} from 'obsidian';
import {shortcutSettings} from '../src/shortcuts/settings';
import type {ShortcutAction,ShortcutInput} from '../src/shortcuts/model';
import {ShortcutRuns} from '../src/shortcuts/runs';
import {renderShortcutResults} from '../src/shortcuts/results-view';
vi.mock('../src/shortcuts/context',()=>({shortcutInput:vi.fn(async()=> 'Übergabe')}));
vi.mock('obsidian',async original=>{const {TestComponent,TestModal}=await import('./helpers/reader-host');return {...await original<Record<string,unknown>>(),Platform:{isMacOS:true,isIosApp:false},Component:TestComponent,Modal:TestModal};});
beforeEach(()=>{installDomHelpers();document.body.empty();vi.clearAllMocks();Object.assign(Platform,{isMacOS:true,isIosApp:false});});
function context(input:ShortcutInput='none'){
 const shortcuts=[{id:'one',name:'Eigener Dialog',label:'Meine Aktion'}];
 const host=document.body.createDiv(),ctx={host,state:initialPanelState(),controller:{app:{},settings:()=>({shortcuts}),activePath:'',captureActive:vi.fn()},repaint:vi.fn(),run:vi.fn(),navigate:vi.fn(),isCurrent:()=>true} as unknown as PanelContext;
 ctx.state.analysis.shortcutPrompt={input,text:''};
 return {host,ctx};
}
function choose(host:HTMLElement,value:ShortcutInput){const runOnly=host.querySelector<HTMLInputElement>('[data-em-shortcut-run-only]')!;if(value==='none'){if(!runOnly.checked)runOnly.click();return;}if(runOnly.checked)runOnly.click();host.querySelector<HTMLInputElement>(`[data-em-shortcut-input="${value}"]`)!.click();}
function receivedPrompt(url:unknown):string {const text=new URL(url as string).searchParams.get('text')!;const payload=JSON.parse(text) as {requests:{prompt:string}[]};return payload.requests[0]!.prompt;}
function start(host:HTMLElement){host.querySelector<HTMLButtonElement>('[data-em-shortcut]')!.click();}
describe('Agency shortcut buttons',()=>{
 it('keeps the previous context and prompt when toggling Just run shortcut',()=>{const {host,ctx}=context('selection');ctx.state.analysis.shortcutPrompt!.text='Erkläre die Auswahl.';renderShortcutLaunchers(host,ctx);choose(host,'none');expect(host.querySelector('fieldset')?.hidden).toBe(true);expect(host.textContent).toContain('weder dein Prompt noch Notizinhalt');host.querySelector<HTMLInputElement>('[data-em-shortcut-run-only]')!.click();expect(ctx.state.analysis.shortcutPrompt!.input).toBe('selection');expect(host.querySelector('fieldset')?.hidden).toBe(false);expect(host.querySelector<HTMLTextAreaElement>('[data-em-shortcut-prompt]')?.value).toBe('Erkläre die Auswahl.');});
 it('drops the former link-only context without silently sending the entire note',()=>{const {host,ctx}=context('noteLink');ctx.state.analysis.shortcutPrompt!.text='Mein Prompt';renderShortcutLaunchers(host,ctx);expect(ctx.state.analysis.shortcutPrompt!.input).toBe('prompt');expect(shortcutInput).not.toHaveBeenCalled();expect(host.querySelector('[data-em-shortcut-input="noteLink"]')).toBeNull();});
 it('places the prompt and exclusive context options above the launch buttons and sends with one click',async()=>{
  const {host,ctx}=context();delete ctx.state.analysis.shortcutPrompt;const open=vi.spyOn(window,'open').mockImplementation(()=>null);renderShortcutLaunchers(host,ctx);
  const button=host.querySelector<HTMLButtonElement>('[data-em-shortcut]')!,prompt=host.querySelector<HTMLTextAreaElement>('[data-em-shortcut-prompt]')!;
  expect(host.querySelector('select')).toBeNull();expect(host.querySelector('[data-em-shortcut-input="noteLink"]')).toBeNull();expect(host.querySelectorAll('input[type=radio]')).toHaveLength(4);expect(host.querySelectorAll('input[type=radio]:checked')).toHaveLength(1);expect(host.querySelector<HTMLInputElement>('input:checked')?.value).toBe('prompt');expect(button.disabled).toBe(true);
  expect([...host.querySelector('.em-shortcut-launchers')!.children].indexOf(button.parentElement!)).toBeGreaterThan([...host.querySelector('.em-shortcut-launchers')!.children].indexOf(prompt.closest('.em-shortcut-composer')!));
  prompt.value='Erfinde eine Gegenposition.';prompt.dispatchEvent(new Event('input',{bubbles:true}));start(host);await vi.waitFor(()=>expect(open).toHaveBeenCalledOnce());expect(receivedPrompt(open.mock.calls[0]![0])).toBe(prompt.value);expect(shortcutInput).not.toHaveBeenCalled();expect(document.querySelector('.modal')).toBeNull();
 });
 it('combines a typed prompt with selected text and retains it across redraws',async()=>{const {host,ctx}=context('selection'),open=vi.spyOn(window,'open').mockImplementation(()=>null);ctx.state.analysis.shortcutPrompt!.text='Erkläre die Aussage.';renderShortcutLaunchers(host,ctx);start(host);await vi.waitFor(()=>expect(open).toHaveBeenCalledOnce());expect(receivedPrompt(open.mock.calls[0]![0])).toBe('Erkläre die Aussage.\n\nKontext:\nÜbergabe');host.empty();renderShortcutLaunchers(host,ctx);expect(host.querySelector<HTMLTextAreaElement>('[data-em-shortcut-prompt]')?.value).toBe('Erkläre die Aussage.');});
 it('selects exactly one context and can send no input without discarding the prompt',async()=>{const {host,ctx}=context('prompt'),open=vi.spyOn(window,'open').mockImplementation(()=>null);ctx.state.analysis.shortcutPrompt!.text='Bleibt lokal';renderShortcutLaunchers(host,ctx);choose(host,'selection');choose(host,'note');choose(host,'none');expect(host.querySelectorAll('input[type=radio]:checked')).toHaveLength(1);expect(host.querySelector('[data-em-shortcut-prompt]')?.closest('label')?.hidden).toBe(true);start(host);expect(new URL(open.mock.calls[0]![0] as string).searchParams.has('input')).toBe(false);expect(shortcutInput).not.toHaveBeenCalled();await vi.waitFor(()=>expect(host.querySelector<HTMLButtonElement>('[data-em-shortcut]')!.disabled).toBe(false));choose(host,'prompt');expect(host.querySelector<HTMLTextAreaElement>('[data-em-shortcut-prompt]')?.value).toBe('Bleibt lokal');});
 it('highlights only the selected context without a relational CSS selector',()=>{const {host,ctx}=context('selection');renderShortcutLaunchers(host,ctx);expect(host.querySelectorAll('.em-shortcut-context-option.is-selected')).toHaveLength(1);expect(host.querySelector('.is-selected input')?.getAttribute('value')).toBe('selection');choose(host,'note');expect(host.querySelectorAll('.em-shortcut-context-option.is-selected')).toHaveLength(1);expect(host.querySelector('.is-selected input')?.getAttribute('value')).toBe('note');});
 it('uses the shortcut name when the optional label is empty',()=>{const {host,ctx}=context();ctx.controller.settings().shortcuts![0]!.label=' ';renderShortcutLaunchers(host,ctx);expect(host.querySelector('[data-em-shortcut]')?.textContent).toBe('Eigener Dialog');});
 it('launches a no-input shortcut immediately without preparing a model request or reading a note',()=>{const {host,ctx}=context(),open=vi.spyOn(window,'open').mockImplementation(()=>null);renderShortcutLaunchers(host,ctx);start(host);const url=new URL(open.mock.calls[0]![0] as string);expect(url.searchParams.get('name')).toBe('Eigener Dialog');expect(url.searchParams.has('input')).toBe(false);expect(shortcutInput).not.toHaveBeenCalled();});
 it('reports clipboard failures inline and does not launch',async()=>{vi.mocked(shortcutInput).mockResolvedValueOnce('Große Übergabe '.repeat(10000));const {host,ctx}=context('selection'),open=vi.spyOn(window,'open').mockImplementation(()=>null),write=vi.fn(async()=>{throw Error('Clipboard denied');});Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:write}});renderShortcutLaunchers(host,ctx);start(host);await vi.waitFor(()=>expect(host.querySelector('[role=status]')?.textContent).toContain('nicht gestartet'));expect(write).toHaveBeenCalledOnce();expect(open).not.toHaveBeenCalled();});
 it('copies a large input and launches on iOS with the same button press',async()=>{Object.assign(Platform,{isMacOS:false,isIosApp:true});const text='Große Übergabe '.repeat(10000);vi.mocked(shortcutInput).mockResolvedValueOnce(text);const {host,ctx}=context('selection'),open=vi.spyOn(window,'open').mockImplementation(()=>null),write=vi.fn(async(_text:string)=>{});Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:write}});renderShortcutLaunchers(host,ctx);start(host);await vi.waitFor(()=>expect(open).toHaveBeenCalledOnce());const payload=JSON.parse(write.mock.calls[0]![0]) as {requests:{prompt:string}[]};expect(payload.requests[0]!.prompt).toBe(text);expect(new URL(open.mock.calls[0]![0] as string).searchParams.get('input')).toBe('clipboard');});
 it('prevents duplicate starts and ignores a late result after the workspace closes',async()=>{let complete!:(value:string)=>void;vi.mocked(shortcutInput).mockImplementationOnce(()=>new Promise(resolve=>{complete=resolve;}));const {host,ctx}=context('selection'),open=vi.spyOn(window,'open').mockImplementation(()=>null),abort=new AbortController();ctx.signal=abort.signal;renderShortcutLaunchers(host,ctx);start(host);start(host);expect(shortcutInput).toHaveBeenCalledOnce();abort.abort();complete('Late result');await Promise.resolve();await Promise.resolve();expect(open).not.toHaveBeenCalled();});
});

function settingsFixture(initial:ShortcutAction[]=[]){
 const host=document.body.createDiv();let saved=structuredClone(initial);
 const save=vi.fn(async(actions:ShortcutAction[])=>{saved=structuredClone(actions);});
 const dispose=shortcutSettings({host,actions:()=>saved,save});
 const click=(text:string)=>{const target=[...host.querySelectorAll<HTMLButtonElement>('button')].find(button=>button.textContent===text);expect(target).toBeDefined();target!.click();};
 const type=(index:number,text:string)=>{const input=host.querySelectorAll<HTMLInputElement>('input')[index]!;input.value=text;input.dispatchEvent(new Event('input',{bubbles:true}));};
 return {host,save,dispose,click,type,saved:()=>saved};
}
describe('Agency returned results',()=>{
 it('renders waiting, partial, completed and failed jobs as received, with copy and explicit save actions',async()=>{
  const {host,ctx}=context(),runs=new ShortcutRuns(undefined,async()=>{},()=>{});ctx.controller.shortcutRuns=runs;
  const run=await runs.begin({id:'job',name:'Antwort',label:''},'');await runs.running(run);renderShortcutResults(host,ctx);expect(host.textContent).toContain('Antwort ausstehend');
  await runs.receive({id:run.id,token:run.token,event:'partial',result:'Erstes Ergebnis'});host.empty();renderShortcutResults(host,ctx);expect(host.textContent).toContain('Teilantwort');expect(host.querySelector('pre')?.textContent).toBe('Erstes Ergebnis');
  const write=vi.fn(async(_text:string)=>{});Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:write}});[...host.querySelectorAll('button')].find(button=>button.textContent==='Antwort kopieren')!.click();await vi.waitFor(()=>expect(write).toHaveBeenCalledWith('Erstes Ergebnis'));
  await runs.receive({id:run.id,token:run.token,event:'success',result:'Letztes Ergebnis'});host.empty();renderShortcutResults(host,ctx);expect(host.textContent).toContain('Abgeschlossen');expect(host.querySelectorAll('pre')).toHaveLength(2);expect([...host.querySelectorAll('button')].filter(button=>button.textContent==='Als Notiz speichern')).toHaveLength(2);
  const error=await runs.begin({id:'error',name:'Fehlversuch',label:''},'');await runs.receive({id:error.id,token:error.token,event:'error',errorMessage:'Kein Modell verfügbar'});host.empty();renderShortcutResults(host,ctx);expect(host.querySelector('[role=alert]')?.textContent).toBe('Kein Modell verfügbar');
 });
 it('shows returned image previews without saving files until Save image is selected',async()=>{
  const {host,ctx}=context(),runs=new ShortcutRuns(undefined,async()=>{},()=>{});ctx.controller.shortcutRuns=runs;
  const create=vi.fn(async()=>({})),get=vi.fn(async()=> 'Attachments/image.png');Object.assign(ctx.controller.app,{fileManager:{getAvailablePathForAttachment:get},vault:{createBinary:create}});
  const run=await runs.begin({id:'image',name:'Bild',label:''},'');await runs.receive({id:run.id,token:run.token,event:'success',result:'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Y9ZlW8AAAAASUVORK5CYII='});renderShortcutResults(host,ctx);expect(host.querySelector('img')?.src).toContain('data:image/png;base64,');expect(create).not.toHaveBeenCalled();[...host.querySelectorAll('button')].find(button=>button.textContent==='Bild speichern')!.click();await vi.waitFor(()=>expect(create).toHaveBeenCalledOnce());expect(run.outputs[0]!.savedPath).toBe('Attachments/image.png');
 });
});
describe('shortcut settings forms',()=>{
 const drawing:ShortcutAction={id:'drawing',name:'Zeichnen',label:''};
 it('keeps new forms outside persisted settings, cancels cleanly and saves a complete entry immediately',async()=>{
  const f=settingsFixture();expect(f.host.querySelectorAll('[data-em-shortcut-add]')).toHaveLength(1);
  f.click('Kurzbefehl hinzufügen');expect(f.saved()).toEqual([]);expect(f.save).not.toHaveBeenCalled();expect(f.host.querySelector<HTMLButtonElement>('button[type=submit]')?.disabled).toBe(true);
  expect(f.host.querySelector('select')).toBeNull();
  f.click('Abbrechen');expect(f.host.querySelector('form')).toBeNull();expect(f.save).not.toHaveBeenCalled();
  f.click('Kurzbefehl hinzufügen');f.type(0,'Zeichnen');expect(f.host.querySelectorAll('input')[1]!.placeholder).toBe('Zeichnen');expect(f.host.querySelector('.em-shortcut-button-preview button')?.textContent).toBe('Zeichnen');f.click('Hinzufügen');
  await vi.waitFor(()=>expect(f.host.querySelector('[data-em-shortcut-setting] strong')?.textContent).toBe('Zeichnen'));expect(f.saved()).toHaveLength(1);expect(f.saved()[0]).toMatchObject({name:'Zeichnen',label:''});expect(f.save).toHaveBeenCalledOnce();expect(f.host.textContent).toContain('jetzt in der Agentur');expect(f.host.querySelector('form')).toBeNull();
 });
 it('previews optional labels, saves edits and restores the name when the label is cleared',async()=>{
  const f=settingsFixture([drawing]);f.click('Bearbeiten');f.type(1,'Skizze');expect(f.host.querySelector('.em-shortcut-button-preview button')?.textContent).toBe('Skizze');f.click('Speichern');await vi.waitFor(()=>expect(f.saved()[0]!.label).toBe('Skizze'));
  f.click('Bearbeiten');f.type(1,'');expect(f.host.querySelector('.em-shortcut-button-preview button')?.textContent).toBe('Zeichnen');f.click('Speichern');await vi.waitFor(()=>expect(f.saved()[0]!.label).toBe(''));expect(f.host.querySelector('strong')?.textContent).toBe('Zeichnen');
 });
 it('cancels edits without mutating saved actions and removes a card with one action',async()=>{
  const f=settingsFixture([drawing]);f.click('Bearbeiten');f.type(0,'Andere Aktion');f.click('Abbrechen');expect(f.saved()).toEqual([drawing]);expect(f.host.querySelector('strong')?.textContent).toBe('Zeichnen');
  expect([...f.host.querySelectorAll('button')].filter(button=>button.textContent==='Entfernen')).toHaveLength(1);f.click('Entfernen');await vi.waitFor(()=>expect(f.saved()).toEqual([]));expect(f.host.querySelector('[data-em-shortcut-setting]')).toBeNull();
 });
 it('keeps the form after save failure and prevents duplicate writes while saving',async()=>{
  const f=settingsFixture();let reject!:(error:Error)=>void;f.save.mockImplementationOnce(()=>new Promise((_,no)=>{reject=no;}));f.click('Kurzbefehl hinzufügen');f.type(0,'Zeichnen');f.click('Hinzufügen');
  const form=f.host.querySelector('form')!;form.dispatchEvent(new Event('submit',{bubbles:true,cancelable:true}));expect(f.save).toHaveBeenCalledOnce();reject(Error('Speicherfehler'));
  await vi.waitFor(()=>expect(f.host.textContent).toContain('Speicherfehler'));expect(f.saved()).toEqual([]);expect(f.host.querySelector('input')?.value).toBe('Zeichnen');expect(f.host.querySelector<HTMLButtonElement>('button[type=submit]')?.disabled).toBe(false);
 });
 it('does not remount a settings editor after closing it during a pending save',async()=>{
  const f=settingsFixture();let complete!:()=>void;f.save.mockImplementationOnce(()=>new Promise(resolve=>{complete=resolve;}));f.click('Kurzbefehl hinzufügen');f.type(0,'Zeichnen');f.click('Hinzufügen');f.dispose();complete();await Promise.resolve();expect(f.host.children).toHaveLength(0);
 });
});
