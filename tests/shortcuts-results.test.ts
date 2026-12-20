import {describe,expect,it,vi} from 'vitest';
import type {App} from 'obsidian';
import {ShortcutRuns} from '../src/shortcuts/runs';
import {imageBytes,saveShortcutImage,shortcutOutputs} from '../src/shortcuts/outputs';
import {shortcutHandoff} from '../src/shortcuts/model';
import {registerShortcutCallbacks} from '../src/shortcuts/register';
import type {Plugin} from 'obsidian';
const action={id:'a',name:'Eigener Shortcut',label:''};
const png='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Y9ZlW8AAAAASUVORK5CYII=';
function fixture(){const persist=vi.fn(async()=>{}),changed=vi.fn(),runs=new ShortcutRuns(undefined,persist,changed);return {runs,persist,changed};}
describe('tracked shortcut callbacks',()=>{
 it('preserves an Ideas handoff through progress and restart',async()=>{
  const f=fixture(),first=f.runs.begin(action,'','fieldIdeas','shortcut');
  await expect(f.runs.begin({...action,id:'other',name:'Other'},'','none','shortcut')).rejects.toThrow('Rückmeldung');
  const run=await first;await f.runs.running(run);
  await f.runs.receive({id:run.id,token:run.token,event:'partial',result:'Anfang'});
  const restored=new ShortcutRuns(f.runs.snapshot(),async()=>{},()=>{});
  expect(restored.pendingShortcut()?.id).toBe(run.id);
  await expect(restored.begin(action,'','prompt','shortcut')).rejects.toThrow('Rückmeldung');
  await restored.receive({id:run.id,token:run.token,event:'success',result:'Fertig'});
  expect(restored.pendingShortcut()).toBeUndefined();
  await expect(restored.begin(action,'','prompt','shortcut')).resolves.toMatchObject({transport:'shortcut'});
 });
 it.each(['error','cancel'] as const)('releases the Apple handoff only after a terminal %s callback',async event=>{
  const f=fixture(),run=await f.runs.begin(action,'','prompt','shortcut');await f.runs.running(run);
  await f.runs.receive({id:run.id,token:run.token,event:'progress',message:'Läuft'});
  expect(f.runs.pendingShortcut()?.id).toBe(run.id);
  await f.runs.receive({id:run.id,token:run.token,event});
  expect(f.runs.pendingShortcut()).toBeUndefined();expect(f.runs.items).toHaveLength(1);
 });
 it('recovers the handoff guard after failed persistence and recognizes older Agency jobs',async()=>{
  const f=fixture();f.persist.mockRejectedValueOnce(Error('Disk full'));
  await expect(f.runs.begin(action,'','fieldIdeas','shortcut')).rejects.toThrow('Disk full');
  expect(f.runs.pendingShortcut()).toBeUndefined();
  const old=await f.runs.begin(action,'');old.agency={task:'ask',executor:'a',prompt:'Frage',context:'prompt',runOnly:false};
  await f.runs.running(old);expect(f.runs.pendingShortcut()?.id).toBe(old.id);
  old.agency.task='ideas';await f.runs.clearIdeas();expect(f.runs.pendingShortcut()?.id).toBe(old.id);
  await f.runs.fail(old,'',true);expect(f.runs.pendingShortcut()).toBeUndefined();
 });
 it('retains the newest twenty jobs, evicts the oldest completed job and protects pending jobs',async()=>{
  const f=fixture(),pending=await f.runs.begin(action,'');await f.runs.running(pending);const first=await f.runs.begin(action,'');first.outputs=[{kind:'text',text:'Old answer'}];await f.runs.complete(first);
  for(let i=0;i<19;i++){const next=await f.runs.begin(action,'');await f.runs.complete(next);}
  expect(f.runs.items).toHaveLength(20);expect(f.runs.items.some(run=>run.id===first.id)).toBe(false);expect(f.runs.items.some(run=>run.id===pending.id)).toBe(true);
 });
 it('registers the Obsidian callback and shows Agency only for matching jobs',async()=>{const f=fixture(),run=await f.runs.begin(action,''),show=vi.fn(async()=>{}),register=vi.fn();registerShortcutCallbacks({app:{},registerObsidianProtocolHandler:register} as unknown as Plugin,f.runs,show);expect(register.mock.calls[0]![0]).toBe('emergence-shortcut-result');const handler=register.mock.calls[0]![1] as (params:Record<string,string>)=>void;handler({id:'unknown',token:run.token,event:'success'});await Promise.resolve();expect(show).not.toHaveBeenCalled();handler({id:run.id,token:run.token,event:'success',result:'Antwort'});await vi.waitFor(()=>expect(show).toHaveBeenCalledOnce());expect(run.status).toBe('complete');});
 it('keeps chat launches in memory and round trips the vault, job identifier and callback capability',async()=>{
  const f=fixture(),run=await f.runs.begin(action,'Source.md');expect(f.persist).not.toHaveBeenCalled();expect(run.status).toBe('preparing');await f.runs.running(run);
  const callbacks=f.runs.callbacks(run,'Mein Vault'),url=new URL(shortcutHandoff(action,'Prompt',callbacks).url);expect(url.hostname).toBe('x-callback-url');const success=new URL(url.searchParams.get('x-success')!);expect(success.searchParams.get('vault')).toBe('Mein Vault');expect(success.searchParams.get('id')).toBe(run.id);expect(success.searchParams.get('token')).toBe(run.token);expect(url.searchParams.get('x-error')).toBe(callbacks.error);expect(url.searchParams.get('x-cancel')).toBe(callbacks.cancel);
  expect(await f.runs.receive({id:run.id,token:run.token,event:'success',result:'Antwort'})).toBe(true);expect(run.status).toBe('complete');expect(run.outputs).toEqual([{kind:'text',text:'Antwort'}]);expect(run.callback).toEqual({event:'success',keys:['id','token','event','result'],resultLength:7});expect(f.changed).toHaveBeenCalledTimes(3);
 });
 it('keeps callbacks on large clipboard inputs and omits input for no-input shortcuts',async()=>{const f=fixture(),run=await f.runs.begin(action,''),callbacks=f.runs.callbacks(run,'Vault');const large=new URL(shortcutHandoff(action,'x'.repeat(100000),callbacks).url);expect(large.searchParams.get('input')).toBe('clipboard');expect(large.searchParams.get('x-success')).toBe(callbacks.success);const none=new URL(shortcutHandoff(action,undefined,callbacks).url);expect(none.searchParams.has('input')).toBe(false);expect(none.searchParams.has('text')).toBe(false);});
 it('ignores unknown jobs, wrong tokens, unknown events and duplicate terminal callbacks',async()=>{const f=fixture(),run=await f.runs.begin(action,'');for(const params of [{id:'missing',token:run.token,event:'success'},{id:run.id,token:'wrong',event:'success'},{id:run.id,token:run.token,event:'unknown'}])expect(await f.runs.receive(params)).toBe(false);expect(run.outputs).toEqual([]);await f.runs.receive({id:run.id,token:run.token,event:'success',result:'one'});expect(await f.runs.receive({id:run.id,token:run.token,event:'success',result:'two'})).toBe(false);expect(run.outputs).toEqual([{kind:'text',text:'one'}]);});
 it('records partial answers and progress, deduplicates sequence numbers and finishes separately',async()=>{const f=fixture(),run=await f.runs.begin(action,'');await f.runs.running(run);const base={id:run.id,token:run.token};await f.runs.receive({...base,event:'progress',message:'Modell gestartet',seq:'0'});expect(run.progress).toBe('Modell gestartet');expect(run.status).toBe('running');await f.runs.receive({...base,event:'partial',result:'Teilantwort',seq:'1'});expect(run.status).toBe('partial');expect(await f.runs.receive({...base,event:'partial',result:'duplicate',seq:'1'})).toBe(false);await f.runs.receive({...base,event:'success',result:'Fertig',seq:'2'});expect(run.outputs).toHaveLength(2);expect(run.status).toBe('complete');});
 it('returns errors and cancellation without inventing answer content',async()=>{for(const event of ['error','cancel']){const f=fixture(),run=await f.runs.begin(action,'');await f.runs.receive({id:run.id,token:run.token,event,errorMessage:'Modellfehler'});expect(run.status).toBe(event==='error'?'error':'cancelled');expect(run.outputs).toEqual([]);if(event==='error')expect(run.error).toBe('Modellfehler');}});
 it('recovers an Ideas request and accepts its callback after restarting',async()=>{const f=fixture(),run=await f.runs.begin(action,'','fieldIdeas');await f.runs.running(run);const restored=new ShortcutRuns(f.runs.snapshot(),async()=>{},()=>{});expect(restored.items[0]!.status).toBe('running');await restored.receive({id:run.id,token:run.token,event:'success',result:'Zurück'});expect(restored.items[0]!.outputs).toEqual([{kind:'text',text:'Zurück'}]);});
 it('marks unfinished preparation as interrupted and drops unsafe image previews on restore',async()=>{const f=fixture();await f.runs.begin(action,'','fieldIdeas');const snapshot=f.runs.snapshot();snapshot[0]!.outputs=[{kind:'image',name:'unsafe',dataUrl:'https://remote.example/image.png'}];const restored=new ShortcutRuns(snapshot,async()=>{},()=>{});expect(restored.items[0]!.status).toBe('error');expect(restored.items[0]!.outputs).toEqual([]);});
 it('shows malformed returned images as an error while retaining earlier responses',async()=>{const f=fixture(),run=await f.runs.begin(action,'');const base={id:run.id,token:run.token};await f.runs.receive({...base,event:'partial',result:'Vorher'});await f.runs.receive({...base,event:'success',result:'data:image/png;base64,AAAA'});expect(run.status).toBe('error');expect(run.error).toContain('Bild');expect(run.outputs).toEqual([{kind:'text',text:'Vorher'}]);});
 it('does not recreate a dismissed job after pending result preparation finishes',async()=>{const f=fixture(),run=await f.runs.begin(action,'');let complete!:(value:[])=>void;const receive=f.runs.receive({id:run.id,token:run.token,event:'success'},()=>new Promise(resolve=>{complete=resolve;}));await f.runs.remove(run.id);complete([]);expect(await receive).toBe(false);expect(f.runs.items).toEqual([]);});
 it('rolls back a newly created job and preserves history when persistence fails',async()=>{const f=fixture(),run=await f.runs.begin(action,'');await f.runs.receive({id:run.id,token:run.token,event:'success'});f.persist.mockRejectedValueOnce(Error('Disk full'));await expect(f.runs.begin(action,'','fieldIdeas')).rejects.toThrow('Disk full');expect(f.runs.items.map(item=>item.id)).toEqual([run.id]);});
});
describe('shortcut result formats and explicit image saving',()=>{
 it('shows ordinary text and ordinary model JSON literally',async()=>{expect(await shortcutOutputs('Antwort')).toEqual([{kind:'text',text:'Antwort'}]);const raw='{"ideas":["Begriff"]}';expect(await shortcutOutputs(raw)).toEqual([{kind:'text',text:raw}]);});
 it('accepts a returned raster image or text-and-image result envelope',async()=>{const image={kind:'image',name:'image',dataUrl:png};expect(await shortcutOutputs(png)).toEqual([image]);expect(await shortcutOutputs(JSON.stringify({schema:'emergence.shortcut-result.v1',text:'Bildbeschreibung',images:[{name:'Skizze',dataUrl:png}]}))).toEqual([{kind:'text',text:'Bildbeschreibung'},{...image,name:'Skizze'}]);});
 it('rejects remote URLs, SVG, invalid image data and image path traversal',async()=>{for(const data of ['https://remote.example/image.png','data:image/svg+xml;base64,AAAA','data:image/png;base64,AAAA'])await expect(shortcutOutputs(JSON.stringify({schema:'emergence.shortcut-result.v1',images:[{dataUrl:data}]}))).rejects.toThrow();const read=vi.fn();await expect(shortcutOutputs(JSON.stringify({schema:'emergence.shortcut-result.v1',images:[{path:'../private.png'}]}),{vault:{readBinary:read}} as unknown as App)).rejects.toThrow();expect(read).not.toHaveBeenCalled();});
 it('can receive a large image through a referenced vault file without fetching remote data',async()=>{const bytes=imageBytes(png).bytes.buffer as ArrayBuffer,read=vi.fn(async()=>bytes),app={vault:{getFileByPath:vi.fn(()=>({extension:'png',stat:{size:bytes.byteLength}})),readBinary:read}} as unknown as App;const outputs=await shortcutOutputs(JSON.stringify({schema:'emergence.shortcut-result.v1',images:[{name:'Ausgabe',path:'Inbox/Bild.png'}]}),app);expect(outputs).toEqual([{kind:'image',name:'Ausgabe',dataUrl:png}]);expect(read).toHaveBeenCalledOnce();});
 it('writes an image only through an explicit save and obtains a unique attachment path',async()=>{const get=vi.fn(async()=> 'Attachments/Skizze 1.png'),create=vi.fn(async()=>{}),app={fileManager:{getAvailablePathForAttachment:get},vault:{createBinary:create}} as unknown as App;const outputs=await shortcutOutputs(png);expect(create).not.toHaveBeenCalled();const output=outputs[0]!;if(output.kind!=='image')throw Error('Expected image');output.name='Skizze.png';expect(await saveShortcutImage(app,output,'Source.md')).toBe('Attachments/Skizze 1.png');expect(get).toHaveBeenCalledWith('Skizze.png','Source.md');expect(create).toHaveBeenCalledWith('Attachments/Skizze 1.png',expect.any(ArrayBuffer));});
});
