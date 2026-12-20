// @vitest-environment jsdom
import {beforeEach,describe,expect,it,vi} from 'vitest';
import {t} from '../src/i18n';
import {Platform,type App} from 'obsidian';
import {installDomHelpers} from './helpers/dom';
import {initialPanelState,type PanelContext} from '../src/ui/panel';
import {renderAgency} from '../src/agency/view';
import {agencyState} from '../src/agency/state';
import {startAgency,receiveAgencyResult} from '../src/agency/execution';
import {launchShortcut} from '../src/shortcuts/launch';
import {ShortcutRuns,type ShortcutRun} from '../src/shortcuts/runs';
import {ReviewManager} from '../src/review/manager';
import {EmergenceController} from '../src/controller';
import {defaults} from '../src/config';
import {graph,profile,content,result} from './fixtures';
import {prepareShortcutIdeas} from '../src/shortcuts/context';
import {visibleIdeaIds} from '../src/agency/results';
import {edge} from './fixtures';
const menu=vi.hoisted(()=>({items:[] as {title:string;checked:boolean;disabled:boolean;click?:()=>void}[]}));
vi.mock('obsidian',async original=>{
 class Item {title='';checked=false;disabled=false;click?:()=>void;setTitle(value:string){this.title=value;return this;}setIcon(){return this;}setChecked(value:boolean){this.checked=value;return this;}setDisabled(value:boolean){this.disabled=value;return this;}onClick(action:()=>void){this.click=action;return this;}}
 class Popup {constructor(){menu.items=[];}addItem(add:(item:Item)=>void){const item=new Item();add(item);menu.items.push(item);return this;}addSeparator(){return this;}showAtMouseEvent(){return this;}hide(){return this;}onHide(){}}
const {TestComponent,TestModal}=await import('./helpers/reader-host');return {...await original<Record<string,unknown>>(),Menu:Popup,Platform:{isMacOS:true,isIosApp:false},Component:TestComponent,Modal:TestModal};});
vi.mock('../src/shortcuts/launch',()=>({launchShortcut:vi.fn(async()=>true)}));
beforeEach(()=>{
 installDomHelpers();document.body.empty();vi.clearAllMocks();Object.assign(Platform,{isMacOS:true,isIosApp:false});
 Object.defineProperty(HTMLElement.prototype,'toggleClass',{configurable:true,value:function(this:HTMLElement,name:string,on:boolean){this.classList.toggle(name,on);}});
});
function fixture(){
 const host=document.body.createDiv(),settings=defaults(),p=profile(),snapshot=graph(),review=new ReviewManager();
 settings.shortcuts=[{id:'one',name:'Eigener Kurzbefehl',label:''}];
 const persist=vi.fn(async()=>{}),runs=new ShortcutRuns(undefined,persist,()=>{});
 const controller={agencySelectedRun:undefined as string|undefined,settings:()=>settings,profile:p,activePath:'Quelle.md',status:'Bereit',review,graph:{snapshot},analysisFields:['Überbau'],
  assignmentBlockers:vi.fn(()=>[] as {kind:'fields';message:string}[]),assignmentOptions:()=>({fields:['Überbau'],folders:[],allowNew:true,maxSuggestions:4,outputId:'relations',associative:true}),
  syncAgencyReview:vi.fn(),selectAgencyRun:vi.fn((run:ShortcutRun):void=>{controller.agencySelectedRun=run.id;if(run.agency?.review)review.restore(run.agency.review);else review.clear();}),
  shortcutRuns:runs,writer:{journal:[]},captureActive:vi.fn(),notify:vi.fn(),refreshKnowledgeGraph:vi.fn(async()=>{}),persist,
  ask:vi.fn(async()=>({text:'Lokale Antwort',messages:[]})),checkConnection:vi.fn(),
  app:{vault:{getName:()=> 'Vault',getFileByPath:vi.fn(()=>({extension:'md',basename:'Quelle'})),read:vi.fn(async()=>content)},workspace:{activeEditor:{file:{path:'Quelle.md'},editor:{getValue:()=>content,getSelection:()=> 'Auswahl'}},getLeavesOfType:()=>[]}},
 };
 const ctx={host,controller,state:initialPanelState(),signal:new AbortController().signal,isCurrent:()=>true,navigate:vi.fn(),repaint:()=>{host.empty();renderAgency(ctx);},run:async(action:()=>unknown)=>{await action();ctx.repaint();}} as unknown as PanelContext;
 return {host,ctx,c:controller,settings,runs};
}
const pick=(host:HTMLElement,key:string,value:string)=>host.querySelector<HTMLInputElement>(`[data-em-focus="agency-${key}-${value}"]`)!.click();
const prompt=(host:HTMLElement,text:string)=>{const textarea=host.querySelector<HTMLTextAreaElement>('[data-em-focus="agency-prompt"]')!;textarea.value=text;textarea.dispatchEvent(new Event('input',{bubbles:true}));};
const executor=(host:HTMLElement,value:string)=>{host.querySelector<HTMLButtonElement>('[data-em-focus="agency-executor"]')!.click();const item=menu.items.find(item=>value==='local'?item.title.startsWith('Lokal'):item.title==='Eigener Kurzbefehl');item!.click?.();};

const choose=(host:HTMLElement,title:string)=>{host.querySelector<HTMLButtonElement>('[data-em-focus="agency-context-menu"]')!.click();const item=menu.items.find(item=>item.title===title);expect(item,title).toBeDefined();expect(item!.disabled,title).toBe(false);item!.click?.();};

describe('one native Agency composer',()=>{
 it('blocks another Apple handoff until callback, preserves the new prompt and allows local work',async()=>{
  const {host,ctx,c,runs}=fixture(),state=agencyState(ctx.state);state.executor='one';state.drafts.ask.text='Erste Frage';
  await startAgency(ctx);expect(launchShortcut).toHaveBeenCalledOnce();const first=runs.items[0]!;
  expect(first).toMatchObject({transport:'shortcut',status:'running'});
  state.drafts.ask.text='Zweite Frage';ctx.repaint();
  expect(host.querySelector<HTMLButtonElement>('[data-em-focus="agency-start"]')!.disabled).toBe(true);
  await startAgency(ctx);expect(launchShortcut).toHaveBeenCalledOnce();expect(runs.items).toHaveLength(1);expect(state.drafts.ask.text).toBe('Zweite Frage');
  state.error=undefined;state.executor='local';ctx.repaint();
  expect(host.querySelector<HTMLButtonElement>('[data-em-focus="agency-start"]')!.disabled).toBe(false);
  await startAgency(ctx);expect(c.ask).toHaveBeenCalledOnce();expect(runs.pendingShortcut()?.id).toBe(first.id);
  await runs.receive({id:first.id,token:first.token,event:'success',result:'Antwort'});
  state.executor='one';state.drafts.ask.text='Dritte Frage';await startAgency(ctx);expect(launchShortcut).toHaveBeenCalledTimes(2);
 });
 it('lets the user release a shortcut already stopped in Apple while retaining its history',async()=>{
  const {host,ctx,runs}=fixture(),state=agencyState(ctx.state);state.executor='one';state.drafts.ask.text='Frage';await startAgency(ctx);
  const run=runs.items[0]!;const release=host.querySelector<HTMLButtonElement>('[data-em-focus="agency-release-shortcut"]')!;
  expect(release.title).toContain('stoppt ihn dort nicht');release.click();
  await vi.waitFor(()=>expect(run.status).toBe('cancelled'));expect(runs.items).toHaveLength(1);expect(launchShortcut).toHaveBeenCalledOnce();
 });
 it('keeps the free prompt and context when switching to the compact Ideas mode',()=>{
  const {host,ctx}=fixture();renderAgency(ctx);prompt(host,'Freie Frage');choose(host,t('shortcuts.choice.selection'));agencyState(ctx.state).drafts.ask.wikipedia=true;
  pick(host,'task','ideas');expect(host.querySelector('[data-em-focus="agency-prompt"]')).toBeNull();expect(host.querySelector('[data-em-focus="agency-profile"]')).not.toBeNull();
  pick(host,'task','ask');expect(host.querySelector<HTMLTextAreaElement>('[data-em-focus="agency-prompt"]')!.value).toBe('Freie Frage');
  expect(agencyState(ctx.state).drafts.ask.context).toBe('selection');expect(agencyState(ctx.state).drafts.ask.wikipedia).toBe(true);
 });
 it('offers research only for ideas and removes context chips with one click',()=>{
  const {host,ctx}=fixture(),state=agencyState(ctx.state);state.drafts.ask.webSearch=true;state.drafts.ask.wikipedia=true;renderAgency(ctx);
  host.querySelector<HTMLButtonElement>('[data-em-focus="agency-context-menu"]')!.click();
  expect(menu.items.some(item=>[t('agency.webMenu'),'Wikipedia',t('agency.editResearch')].includes(item.title))).toBe(false);expect(host.querySelectorAll('.em-agency-chip')).toHaveLength(0);
  choose(host,t('shortcuts.choice.note'));const chip=host.querySelector<HTMLButtonElement>('.em-agency-chip')!;
  expect(chip.querySelector('.em-agency-chip-remove')?.getAttribute('aria-hidden')).toBe('true');expect(chip.getAttribute('aria-label')).toContain(t('agency.removeContext'));chip.click();expect(state.drafts.ask.context).toBe('prompt');
  pick(host,'task','ideas');choose(host,t('agency.webMenu'));choose(host,'Wikipedia');
  expect(host.querySelectorAll('.em-agency-chip-remove')).toHaveLength(3);
  const wikipedia=[...host.querySelectorAll<HTMLButtonElement>('.em-agency-chip')].find(chip=>chip.textContent==='Wikipedia')!;wikipedia.click();expect(state.drafts.ideas.wikipedia).toBe(false);expect(state.drafts.ideas.webSearch).toBe(true);
 });
 it('keeps idea drop targets above and outside the scrolling result body',async()=>{
  const {host,ctx,c}=fixture();const analysis=await result({associative:true,fields:['Überbau']});c.review.set(analysis);agencyState(ctx.state).task='ideas';renderAgency(ctx);
  const targets=host.querySelector('.em-agency-idea-targets')!,body=host.querySelector('.em-agency-result-body')!;
  expect(targets.querySelector('[data-idea-field="Überbau"]')).not.toBeNull();expect(body.querySelector('.em-idea-fields')).toBeNull();expect(body.querySelector('.em-idea-pool')).not.toBeNull();expect(targets.compareDocumentPosition(body)&Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
 });
 it('can deselect both note inputs in Ideas and execute using research context only',async()=>{
  const {host,ctx}=fixture();renderAgency(ctx);pick(host,'task','ideas');choose(host,t('shortcuts.choice.note'));
  expect(agencyState(ctx.state).drafts.ideas.context).toBe('prompt');choose(host,'Wikipedia');
  expect(agencyState(ctx.state).drafts.ideas.wikipedia).toBe(true);expect(agencyState(ctx.state).drafts.ideas.context).toBe('prompt');
  const analyze=vi.fn(async()=>ctx.controller.review.set(await result({associative:true,fields:['Überbau']})));ctx.controller.analyze=analyze;
  await startAgency(ctx);expect(analyze).toHaveBeenCalledWith(expect.objectContaining({enabled:true}),expect.anything(),{instruction:'',scope:'prompt'});
 });
 it('requires idea setup only in Ideas, with one execution choice below the prompt and one start',()=>{
  const {host,ctx,c}=fixture();c.assignmentBlockers.mockReturnValue([{kind:'fields',message:'Felder fehlen'}]);renderAgency(ctx);prompt(host,'Frage');
  expect(host.querySelector<HTMLButtonElement>('[data-em-action]')!.disabled).toBe(false);expect(host.textContent).not.toContain('Felder fehlen');
  const text=host.querySelector('[data-em-focus="agency-prompt"]')!,select=host.querySelector('[data-em-focus="agency-executor"]')!;
  expect(text.compareDocumentPosition(select)&Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();expect(host.querySelectorAll('[data-em-action]')).toHaveLength(1);
  expect(host.querySelectorAll('.em-shortcut-launchers,.em-shortcut-results')).toHaveLength(0);
  pick(host,'task','ideas');expect(host.querySelector<HTMLButtonElement>('[data-em-action]')!.disabled).toBe(true);expect(host.textContent).toContain('Felder fehlen');
 });
 it('preserves a prompt when just running a shortcut and sends no input, note or clipboard data',async()=>{
  const {host,ctx,c,runs}=fixture();renderAgency(ctx);prompt(host,'Bleibt lokal');executor(host,'one');choose(host,t('shortcuts.choice.none'));
  expect(host.querySelector('[data-em-focus="agency-prompt"]')).toBeNull();
  await startAgency(ctx);expect(launchShortcut).toHaveBeenCalledOnce();expect(vi.mocked(launchShortcut).mock.calls[0]![1]).toBeUndefined();
  expect(c.captureActive).not.toHaveBeenCalled();expect(c.app.vault.read).not.toHaveBeenCalled();expect(runs.items[0]!.agency?.runOnly).toBe(true);
  choose(host,t('shortcuts.choice.none'));expect(host.querySelector<HTMLTextAreaElement>('[data-em-focus="agency-prompt"]')!.value).toBe('Bleibt lokal');
 });
 it('never silently changes a missing or unsupported executor',()=>{
  const {host,ctx}=fixture();agencyState(ctx.state).executor='removed';agencyState(ctx.state).drafts.ask.text='Frage';renderAgency(ctx);
  expect(host.querySelector<HTMLSelectElement>('[data-em-focus="agency-executor"]')!.value).toBe('removed');expect(host.querySelector<HTMLButtonElement>('[data-em-action]')!.disabled).toBe(true);
  executor(host,'one');Object.assign(Platform,{isMacOS:false,isIosApp:false});ctx.repaint();expect(host.querySelector<HTMLButtonElement>('[data-em-action]')!.disabled).toBe(true);expect(agencyState(ctx.state).executor).toBe('one');
 });
 it('sends the prompt together with exactly the chosen selection through the existing shortcut receiver',async()=>{
  const {ctx}=fixture(),state=agencyState(ctx.state);state.executor='one';state.drafts.ask={text:'Erkläre die Aussage',context:'selection',runOnly:false};
  await startAgency(ctx);
  const payload=JSON.parse(vi.mocked(launchShortcut).mock.calls[0]![1]!) as {requests:{prompt:string}[];callbacks:Record<string,string>};
  expect(payload.requests[0]!.prompt).toContain('Erkläre die Aussage\n\nKontext:\nAuswahl');expect(payload.requests[0]!.prompt).not.toContain('Photosynthese ist ein Prozess');expect(payload.callbacks.success).toContain('obsidian://emergence-shortcut-result');
 });
 it('captures the selected previous answer before a local follow-up becomes the current job',async()=>{
  const {ctx,c,runs}=fixture(),previous=await runs.begin({id:'one',name:'Vorher',label:''},'');
  previous.agency={task:'ask',executor:'one',prompt:'Vorherige Frage',context:'prompt',runOnly:false,previousAnswer:{runId:'even-older',name:'Noch älter',text:'Nicht erneut mitsenden'}};
  previous.outputs=[{kind:'text',text:'Vorherige Antwort'}];await runs.complete(previous);
  const state=agencyState(ctx.state);state.drafts.ask={text:'Erkläre das genauer',context:'prompt',runOnly:false,includePrevious:true};
  await startAgency(ctx);
  expect(c.ask).toHaveBeenCalledWith(expect.objectContaining({includePrevious:true}),{runId:previous.id,name:'Vorher',text:'Vorherige Antwort'});
  expect(runs.items[0]!.agency?.previousAnswer?.text).toBe('Vorherige Antwort');expect(c.agencySelectedRun).toBe(runs.items[0]!.id);
 });
 it('attaches exactly one text answer to a shortcut and never includes previous images',async()=>{
  const {ctx,runs}=fixture(),previous=await runs.begin({id:'one',name:'Vorher',label:''},'');
  previous.outputs=[{kind:'text',text:'Vorherige Antwort'},{kind:'image',name:'Bild',dataUrl:'data:image/png;base64,not-sent'}];await runs.complete(previous);
  const state=agencyState(ctx.state);state.executor='one';state.drafts.ask={text:'Vertiefe das',context:'selection',runOnly:false,includePrevious:true};
  await startAgency(ctx);
  const payload=JSON.parse(vi.mocked(launchShortcut).mock.calls[0]![1]!) as {requests:{prompt:string}[]};
  expect(payload.requests[0]!.prompt).toContain('Vertiefe das');expect(payload.requests[0]!.prompt).toContain('Auswahl');expect(payload.requests[0]!.prompt).toContain('Vorherige Antwort');expect(payload.requests[0]!.prompt).not.toContain('base64');
 });
 it('keeps previous answers opt-in and excludes them from Ideas and no-input shortcuts',async()=>{
  const {host,ctx,runs}=fixture(),previous=await runs.begin({id:'one',name:'Vorher',label:''},'');previous.outputs=[{kind:'text',text:'Privater Kontext'}];await runs.complete(previous);
  renderAgency(ctx);host.querySelector<HTMLButtonElement>('[data-em-focus="agency-context-menu"]')!.click();expect(menu.items.find(item=>item.title===t('agency.includePrevious'))?.checked).toBe(false);
  pick(host,'task','ideas');host.querySelector<HTMLButtonElement>('[data-em-focus="agency-context-menu"]')!.click();expect(menu.items.some(item=>item.title===t('agency.includePrevious'))).toBe(false);
  ctx.controller.analyze=vi.fn(async()=>ctx.controller.review.set(await result({associative:true,fields:['Überbau']})));
  const state=agencyState(ctx.state);state.drafts.ideas.includePrevious=true;await startAgency(ctx);expect(runs.items[0]!.agency?.previousAnswer).toBeUndefined();
  state.task='ask';state.executor='one';state.drafts.ask={text:'Nicht senden',context:'prompt',runOnly:true,includePrevious:true};
  await startAgency(ctx);expect(vi.mocked(launchShortcut).mock.calls.at(-1)![1]).toBeUndefined();expect(runs.items[0]!.agency?.previousAnswer).toBeUndefined();
 });
 it('blocks attachment when the selected result has no completed text answer',async()=>{
  const {host,ctx,runs}=fixture(),previous=await runs.begin({id:'one',name:'Läuft noch',label:''},'');previous.outputs=[{kind:'text',text:'Unvollständig'}];await runs.running(previous);
  const state=agencyState(ctx.state);state.drafts.ask={text:'Vertiefe das',context:'prompt',runOnly:false,includePrevious:true};renderAgency(ctx);
  host.querySelector<HTMLButtonElement>('[data-em-focus="agency-context-menu"]')!.click();expect(menu.items.find(item=>item.title===t('agency.includePrevious'))?.disabled).toBe(false);expect(host.querySelector<HTMLButtonElement>('[data-em-action]')!.disabled).toBe(true);
  await expect(startAgency(ctx)).rejects.toThrow('abgeschlossene');expect(runs.items).toHaveLength(1);
 });
 it('stores local answers in the same history and displays exactly one selected result',async()=>{
  const {host,ctx,c,runs}=fixture();renderAgency(ctx);prompt(host,'Freie Frage');await startAgency(ctx);
  expect(c.ask).toHaveBeenCalledWith(expect.objectContaining({text:'Freie Frage',context:'prompt'}));expect(runs.items[0]!.status).toBe('complete');
  const old=await runs.begin({id:'older',name:'Vorher',label:''},'');old.outputs.push({kind:'text',text:'Ältere Antwort'});await runs.complete(old);ctx.repaint();
  expect(host.querySelectorAll('.em-agency-answer')).toHaveLength(1);expect(host.textContent).toContain('Lokale Antwort');expect(host.textContent).not.toContain('Ältere Antwort');
  expect(host.querySelector('[data-em-focus="agency-history"]')).toBeNull();host.querySelector<HTMLButtonElement>('[data-em-focus="agency-newer"]')!.click();
  await vi.waitFor(()=>expect(host.textContent).toContain('Ältere Antwort'));expect(host.textContent).not.toContain('Lokale Antwort');
 });
 it('pages in both directions and attaches the displayed answer, preserving the unsent draft',async()=>{
  const {host,ctx,c,runs}=fixture();
  const first=await runs.begin({id:'one',name:'Erste',label:''},'');first.outputs=[{kind:'text',text:'Antwort eins'}];await runs.complete(first);
  const second=await runs.begin({id:'one',name:'Zweite',label:''},'');second.outputs=[{kind:'text',text:'Antwort zwei'}];await runs.complete(second);
  renderAgency(ctx);prompt(host,'Mein Entwurf');host.querySelector<HTMLButtonElement>('[data-em-focus="agency-older"]')!.click();
  await vi.waitFor(()=>expect(host.textContent).toContain('Antwort eins'));expect(host.textContent).not.toContain('Antwort zwei');
  expect(host.querySelector<HTMLTextAreaElement>('[data-em-focus="agency-prompt"]')!.value).toBe('Mein Entwurf');
  choose(host,t('agency.includePrevious'));await startAgency(ctx);
  expect(c.ask).toHaveBeenLastCalledWith(expect.objectContaining({text:'Mein Entwurf'}),{runId:first.id,name:'Erste',text:'Antwort eins'});
  expect(host.querySelector<HTMLTextAreaElement>('[data-em-focus="agency-prompt"]')!.value).toBe('');
 });
 it('starts on Enter, retains Shift+Enter and does not send an IME composition',async()=>{
  const {host,ctx,c}=fixture();renderAgency(ctx);prompt(host,'Neue Frage');
  const text=host.querySelector<HTMLTextAreaElement>('[data-em-focus="agency-prompt"]')!;expect(text.rows).toBe(1);
  text.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',shiftKey:true}));text.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',isComposing:true}));expect(c.ask).not.toHaveBeenCalled();
  text.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter'}));await vi.waitFor(()=>expect(c.ask).toHaveBeenCalledOnce());
 });
 it('keeps only results above the composer and removes copy, text-save, delete and diagnostics controls',async()=>{
  const {host,ctx,runs}=fixture(),run=await runs.begin({id:'one',name:'Antwort',label:''},'');run.outputs=[{kind:'text',text:'Manuell kopierbarer Text'}];await runs.complete(run);renderAgency(ctx);
  expect(host.querySelector('.em-agency-results')!.compareDocumentPosition(host.querySelector('.em-agency-composer')!)&Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  expect(host.querySelectorAll('details')).toHaveLength(0);expect(host.querySelectorAll('select')).toHaveLength(1);expect(host.querySelector('.em-agency-chat-context')).not.toBeNull();expect(host.querySelector('[data-em-focus="agency-executor"]')?.getAttribute('aria-haspopup')).toBe('menu');
  for(const label of ['shortcuts.copyResult','shortcuts.saveText','shortcuts.removeResult','agency.technicalDetails'] as const)expect([...host.querySelectorAll('button')].some(button=>button.textContent===t(label))).toBe(false);
 });
 it('filters connected concepts only in the view, including incoming links, without discarding suggestions',async()=>{
  const analysis=await result({associative:true,fields:['Überbau']}),snapshot=graph();snapshot.edges.push(edge('Ziel.md','Quelle.md'));
  const original=JSON.stringify(analysis);expect(visibleIdeaIds(analysis,snapshot,true).size).toBe(0);expect(visibleIdeaIds(analysis,snapshot,false).size).toBe(1);expect(JSON.stringify(analysis)).toBe(original);
 });
 it('always permits new ideas and retains connected targets in the request despite legacy generation settings',()=>{
  const settings=defaults(),c=new EmergenceController({plugins:{plugins:{}}} as unknown as App,()=>settings,async()=>{},[]);c.graph.snapshot=graph();
  settings.assignment.allowNewTargets=false;settings.assignment.excludeExistingTargets=true;
  expect(c.assignmentOptions(content)).toMatchObject({allowNew:true,excludeExistingTargets:false,associative:true});
  expect(settings.assignment).toMatchObject({allowNewTargets:false,excludeExistingTargets:true});
 });
 it('converts an external final answer into a review while retaining malformed original output',async()=>{
  const {ctx,c,runs}=fixture(),run=await runs.begin({id:'one',name:'Shortcut',label:''},'Quelle.md');
  const prepared=await prepareShortcutIdeas(ctx.controller);run.agency={task:'ideas',executor:'one',prompt:'',context:'note',runOnly:false,request:prepared.snapshot};
  runs.resultReceived=item=>receiveAgencyResult(ctx.controller,item);await runs.running(run);
  await runs.receive({id:run.id,token:run.token,event:'success',result:'{"ideas":["Isoliert"]}'});
  expect(run.agency.review?.analysis).toMatchObject({status:'complete',associative:true});expect(run.agency.review!.analysis.suggestions[0]!.field).toBe('');expect(run.agency.request).toBeUndefined();expect(c.review.analysis).toBeUndefined();
  const invalid=await runs.begin({id:'one',name:'Shortcut',label:''},'Quelle.md');invalid.agency={task:'ideas',executor:'one',prompt:'',context:'note',runOnly:false,request:prepared.snapshot};
  await runs.receive({id:invalid.id,token:invalid.token,event:'success',result:'Kein JSON'});expect(invalid.status).toBe('error');expect(invalid.outputs).toEqual([{kind:'text',text:'Kein JSON'}]);
 });
 it('runs a real controller free question without reading a note or invoking relation analysis',async()=>{
  const getFile=vi.fn(),app={vault:{getFileByPath:getFile},plugins:{plugins:{}}} as unknown as App,settings=defaults();
  settings.profiles[0]!.outputs=[];
  const c=new EmergenceController(app,()=>settings,async()=>{},[]),chat=vi.spyOn(c.provider,'chat').mockResolvedValue('Antwort'),analyze=vi.spyOn(c.analyzer,'analyze');
  const answer=await c.ask({text:'Meine Frage',context:'prompt',runOnly:false});
  expect(answer.text).toBe('Antwort');expect(chat).toHaveBeenCalledOnce();expect(analyze).not.toHaveBeenCalled();expect(getFile).not.toHaveBeenCalled();expect(c.abort).toBeUndefined();
 });
 it('persists review changes without recursively repainting the panel',async()=>{
  const settings=defaults(),c=new EmergenceController({plugins:{plugins:{}}} as unknown as App,()=>settings,async()=>{},[]),persist=vi.fn(async()=>{}),changed=vi.fn(()=>c.notify()),paint=vi.fn();
  c.shortcutRuns=new ShortcutRuns(undefined,persist,changed);c.activePath='Quelle.md';c.review.set(await result({associative:true,fields:['Überbau']}));c.subscribe(paint);c.notify();
  expect(paint).toHaveBeenCalledOnce();expect(changed).not.toHaveBeenCalled();expect(persist).toHaveBeenCalledOnce();expect(c.shortcutRuns.items[0]?.agency?.review?.analysis.id).toBe('a1');
 });
 it('archives existing reviews and blocks old assignments after settings changes, while session reset removes idea jobs',async()=>{
  const settings=defaults(),c=new EmergenceController({plugins:{plugins:{}}} as unknown as App,()=>settings,async()=>{},[]);
  c.shortcutRuns=new ShortcutRuns(undefined,async()=>{},()=>{});c.activePath='Quelle.md';
  c.review.set(await result({associative:true,fields:['Überbau']}));c.syncAgencyReview();
  const archived=c.shortcutRuns.items[0]!;expect(archived.agency?.review?.analysis.id).toBe('a1');
  c.invalidateAssignments();expect(archived.agency?.reviewInvalidated).toBe(true);
  c.selectAgencyRun(archived);expect(c.agencyReviewInvalidated).toBe(true);await expect(c.applyIdea('s1','Überbau')).rejects.toThrow('erneut');
  const ask=await c.shortcutRuns.begin({id:'local',name:'Frage',label:''},'');ask.agency={task:'ask',executor:'local',prompt:'Frage',context:'prompt',runOnly:false};await c.shortcutRuns.complete(ask);
  c.clearSession();expect(c.shortcutRuns.items.map(run=>run.id)).toEqual([ask.id]);expect(c.review.analysis).toBeUndefined();
 });
});

describe('Agency conversations',()=>{
 it('uses the top arrows to create, revisit and extend feeds without a conversation selector',async()=>{
  const {host,ctx,c}=fixture(),state=agencyState(ctx.state);
  const move=async(direction:string)=>{
   host.querySelector<HTMLButtonElement>('[data-em-focus="agency-'+direction+'"]')!.click();
   await Promise.resolve();
  };
  state.drafts.ask.text='Einzeln';await startAgency(ctx);
  await move('newer');
  expect(host.textContent).not.toContain('Einzeln');
  expect(host.querySelector<HTMLButtonElement>('[data-em-focus="agency-newer"]')!.disabled).toBe(true);
  state.drafts.ask.text='Anfang';await startAgency(ctx);
  state.drafts.ask.text='Fortsetzung';await startAgency(ctx);
  const questions=()=>[...host.querySelectorAll('.em-agency-result-body .em-agency-question')].map(e=>e.textContent);
  expect(questions()).toEqual(['Anfang','Fortsetzung']);
  expect(c.ask.mock.calls.at(-1)?.at(0)).not.toHaveProperty('history');
  expect(host.querySelector('.em-agency-chat-picker')).toBeNull();
  host.querySelector<HTMLButtonElement>('[data-em-focus="agency-context-menu"]')!.click();
  expect(menu.items.map(i=>i.title)).not.toContain(t('agency.chats'));
  await move('older');
  expect(questions()).toEqual(['Einzeln']);
  state.drafts.ask.text='Nachtrag';await startAgency(ctx);
  expect(questions()).toEqual(['Einzeln','Nachtrag']);
  await move('older');
  expect(questions()).toEqual(['Anfang','Fortsetzung']);
  await move('newer');expect(questions()).toEqual(['Einzeln','Nachtrag']);
 });
 it('keeps the visible feed on provider changes',()=>{
  const {host,ctx,settings}=fixture(),state=agencyState(ctx.state);
  settings.geminiApi={enabled:true,model:'gemini-3.5-flash-lite',secretId:'gemini',tier:'free',context:'last'};
  Object.assign(Platform,{isDesktopApp:true});
  settings.gemini={enabled:true,model:'',executable:'gemini'};
  ctx.repaint();
  const select=(title:string)=>{
   host.querySelector<HTMLButtonElement>('[data-em-focus="agency-executor"]')!.click();
   menu.items.find(i=>i.title.startsWith(title))!.click!();
  };
  select('Gemini API');
  const id=state.chat!.id;
  expect(state.executor).toBe('gemini-api');
  select('Gemini CLI');expect(state.chat?.id).toBe(id);
  expect(state.executor).toBe('gemini-cli');
  select('Eigener Kurzbefehl');expect(state.chat?.id).toBe(id);
  expect(host.querySelector('.em-agency-chat-picker')).toBeNull();
 });
});

it('keeps all 22 Gemini turns in memory and none in plugin storage',async()=>{
 const {ctx,runs,host,settings}=fixture(),state=agencyState(ctx.state);
 settings.geminiApi={enabled:true,model:'gemini-3.5-flash-lite',secretId:'gemini',tier:'free',context:'last'};
 state.executor='gemini-api';state.chat={executor:state.executor,id:'private-session'};
 for(let n=0;n<22;n++){
  const run=await runs.begin({id:state.executor,name:'Test',label:''},'');
  run.agency={task:'ask',executor:state.executor,chatId:state.chat.id,prompt:'Question '+n,context:'prompt',runOnly:false};
  run.outputs.push({kind:'text',text:'Answer '+n});await runs.complete(run);
 }
 ctx.repaint();
 expect(runs.snapshot()).toHaveLength(0);
 expect(host.querySelectorAll('.em-agency-turn')).toHaveLength(22);
 expect(host.querySelector('.em-agency-question')?.textContent).toBe('Question 0');
 const mode=host.querySelector<HTMLSelectElement>('.em-agency-chat-context')!;
 mode.value='full';mode.dispatchEvent(new Event('change'));
 expect(state.chat.context).toBe('full');
});

it('sends only the chosen Gemini context with a header secret and preserves Markdown',async()=>{
 const {ctx,c,runs,settings}=fixture(),state=agencyState(ctx.state);
 settings.geminiApi={enabled:true,model:'gemini-3.5-flash-lite',secretId:'agency-test',tier:'free',context:'last'};
 state.executor='gemini-api';state.chat={executor:state.executor,id:'test'};
 Object.assign(c.app,{secretStorage:{getSecret:()=> 'dummy-key'}});
 const calls:string[][]=[];
 const request=vi.spyOn(await import('../src/llm/request'),'nativeRequest').mockImplementation(async options=>{
  if(typeof options.body!=='string')throw Error('Missing request');
  expect(options.headers?.['x-goog-api-key']).toBe('dummy-key');
  expect(options.url).not.toContain('dummy-key');
  const body=JSON.parse(options.body) as {contents:{parts:{text:string}[]}[]};
  calls.push(body.contents.map(i=>i.parts[0]!.text));
  return {status:200,json:{candidates:[{content:{parts:[{text:'**Answer**'}]}}]}} as import('obsidian').RequestUrlResponse;
 });
 try{
  for(const mode of ['none','last','last','full','none'] as const){
   state.chat.context=mode;state.drafts.ask.text='Q'+calls.length;await startAgency(ctx);
   expect(runs.items[0]?.status).toBe('complete');
  }
  expect(calls).toEqual([['Q0'],['Q1'],['Q1','**Answer**','Q2'],['Q1','**Answer**','Q2','**Answer**','Q3'],['Q4']]);
  expect(JSON.stringify(runs.snapshot())).not.toContain('dummy-key');
 }finally{request.mockRestore();}
});

it('chooses a model from the live catalog per feed and keeps credentials and context isolated',async()=>{
 const {host,ctx,c,runs,settings}=fixture(),state=agencyState(ctx.state);
 settings.geminiApi={enabled:true,model:'gemini-3.5-flash-lite',secretId:'agency-test',tier:'free',context:'last'};
 state.executor='gemini-api';
 Object.assign(c.app,{secretStorage:{getSecret:()=> 'dummy-key'}});
 const sent:string[]=[];
 const request=vi.spyOn(await import('../src/llm/request'),'nativeRequest').mockImplementation(async options=>{
  expect(options.headers?.['x-goog-api-key']).toBe('dummy-key');
  if(options.method==='GET'){
   expect(options.body).toBeUndefined();
   return {status:200,json:{models:['gemini-3.8-flash','gemini-3.5-flash-lite'].map(name=>({name:'models/'+name,supportedGenerationMethods:['generateContent']}))}} as import('obsidian').RequestUrlResponse;
  }
  sent.push(options.url);
  return {status:200,json:{candidates:[{content:{parts:[{text:'Answer'}]}}]}} as import('obsidian').RequestUrlResponse;
 });
 const click=(key:string)=>host.querySelector<HTMLButtonElement>('[data-em-focus="agency-'+key+'"]')!.click();
 const send=async(text:string)=>{state.drafts.ask.text=text;await startAgency(ctx);};
 try{
  ctx.repaint();expect(request).not.toHaveBeenCalled();
  click('feed-model');
  await vi.waitFor(()=>expect(menu.items.map(i=>i.title)).toEqual(['gemini-3.5-flash-lite','gemini-3.8-flash']));
  menu.items[1]!.click!();
  await send('First');
  click('newer');await Promise.resolve();
  await send('Second');
  click('older');await Promise.resolve();
  await send('More');
  expect(sent.map(url=>url.split('/models/')[1])).toEqual(['gemini-3.8-flash:generateContent','gemini-3.5-flash-lite:generateContent','gemini-3.8-flash:generateContent']);
  expect(settings.geminiApi.model).toBe('gemini-3.5-flash-lite');
  expect(runs.items[0]?.agency?.model).toBe('gemini-3.8-flash');
  expect(runs.items[0]?.agency?.chatId).toBe(runs.items[2]?.agency?.chatId);
  expect(runs.items[0]?.agency?.chatId).not.toBe(runs.items[1]?.agency?.chatId);
  expect(host.querySelectorAll('.em-agency-turn')).toHaveLength(2);
 }finally{request.mockRestore();}
});

it('interleaves free chats with isolated native Gemini sessions, resumes by ID and clears locally',async()=>{
 const {ctx,host,settings,runs,c}=fixture(),state=agencyState(ctx.state);
 Object.assign(Platform,{isDesktopApp:true});
 settings.gemini={enabled:true,model:'',executable:'gemini'};
 const id='a1b2c3d4-e5f6-7890-abcd-ef1234567890';
 const calls:{prompt:string;resume?:string;step?:number}[]=[];
 const cli=vi.spyOn(await import('../src/agency/cli/desktop'),'runCli').mockImplementation(async(_app,_id,_config,_signal,_timeout,prompt,session)=>{
  calls.push({prompt,resume:session?.sessionId,step:session?.step});
  if(session)session.sessionId=id;
  return 'Antwort '+calls.length;
 });
 const send=async(text:string)=>{prompt(host,text);await startAgency(ctx);};
 const move=async(direction:string)=>{host.querySelector<HTMLButtonElement>('[data-em-focus="agency-'+direction+'"]')!.click();await Promise.resolve();};
 const mode=()=>host.querySelector<HTMLSelectElement>('.em-agency-chat-context')!;
 try{
  ctx.repaint();await send('Lokal ohne Kontext');
  const free=state.chat!.id;
  host.querySelector<HTMLButtonElement>('[data-em-focus="agency-executor"]')!.click();
  menu.items.find(i=>i.title==='Gemini CLI')!.click!();
  expect(mode().value).toBe('none');
  await send('Gemini einzeln');expect(state.chat?.id).toBe(free);
  expect(calls[0]?.step).toBeUndefined();expect(calls[0]?.prompt).not.toContain('Lokal ohne Kontext');
  mode().value='native';mode().dispatchEvent(new Event('change'));
  expect(host.textContent).not.toContain('Gemini einzeln');
  await send('Erste Sitzung');const first=state.chat!.id;
  await move('newer');await send('Zweite Sitzung');
  expect(calls[1]?.resume).toBeUndefined();expect(calls[2]?.resume).toBeUndefined();
  await move('older');expect(state.chat!.id).toBe(first);
  await send('Nachfrage');
  expect(calls[3]).toMatchObject({resume:id,step:2});
  expect(calls[3]?.prompt).not.toContain('Erste Sitzung');
  expect(host.textContent).toContain('Erste Sitzung');expect(host.textContent).toContain('Antwort 2');
  expect(host.textContent).not.toContain('Zweite Sitzung');
  await move('older');expect(host.textContent).toContain('Zweite Sitzung');
  await move('newer');expect(state.chat!.id).toBe(first);
  await send('/clear');
  expect(cli).toHaveBeenCalledTimes(4);
  expect(runs.items.some(r=>r.agency?.chatId===first)).toBe(false);
  expect(runs.items.some(r=>r.agency?.chatId===free)).toBe(true);
  await send('Frisch');expect(calls[4]?.resume).toBeUndefined();
  expect(runs.snapshot()).toEqual([]);expect(c.persist).not.toHaveBeenCalled();
 }finally{cli.mockRestore();}
});

it('keeps twenty complete chats by activity and never restores legacy chat data',async()=>{
 const {feedsFor}=await import('../src/agency/chat');
 const persist=vi.fn(async()=>{}),store=new ShortcutRuns(undefined,persist,()=>{});
 const turn=async(chatId:string)=>{
  const run=await store.begin({id:'local',name:'Test',label:''},'','prompt',undefined,{task:'ask',executor:'local',chatId,prompt:'Secret',context:'prompt',runOnly:false});
  run.outputs.push({kind:'text',text:'Sensitive reply'});await store.complete(run);
  return run;
 };
 for(let i=0;i<30;i++)await turn('long');
 for(let i=0;i<19;i++)await turn(String(i));
 const last=await turn('long');await turn('new');
 const groups=feedsFor(store.items);
 expect(groups.size).toBe(20);expect(groups.has('0')).toBe(false);
 expect(groups.get('long')).toHaveLength(31);
 expect([...groups.keys()].slice(-2)).toEqual(['long','new']);
 expect(store.snapshot()).toEqual([]);expect(persist).not.toHaveBeenCalled();
 const restored=new ShortcutRuns([last],persist,()=>{});
 expect(restored.items).toEqual([]);
 store.clearFeed('long');expect(store.items).toHaveLength(19);
});
