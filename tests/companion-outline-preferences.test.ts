import {describe,it,expect,vi,afterEach} from 'vitest';
import {defaults,validateSettings} from '../src/config';
import {initializeLanguage,t} from '../src/i18n';
import {defaultOutlineRules,defaultCharacterTarget,markerHeadingLevel,markerRefreshSeconds,outlineControlChange,outlineControlValue} from '../src/companion/outline-preferences';
import {outlineSettingDefinitions} from '../src/companion/outline-settings';
import {EmergenceSettingsTab} from '../src/settings';
vi.mock('obsidian',async original=>{const {TestComponent,TestModal}=await import('./helpers/reader-host');return {...await original<Record<string,unknown>>(),PluginSettingTab:class{},Component:TestComponent,Modal:TestModal,FuzzySuggestModal:TestModal,SuggestModal:TestModal};});
afterEach(()=>initializeLanguage('de'));
describe('global outline preferences',()=>{
 it('keeps the current behavior unless explicitly configured',()=>{const settings=defaults();expect(defaultOutlineRules(settings)).toEqual({ignore:[],markers:[]});expect(defaultCharacterTarget(settings)).toBeUndefined();expect(markerHeadingLevel(settings)).toBe(6);expect(markerRefreshSeconds(settings)).toBe(5);});
 it('normalizes lists, preserves other settings and does not translate authored marker names',()=>{const settings=defaults(),before=JSON.stringify(settings);const change=outlineControlChange(settings,'companion_defaultMarkers','###### Bin hier\nBin hier\n\nNoch hier');expect(JSON.stringify(settings)).toBe(before);settings.companion=change.companion;settings.companion=outlineControlChange(settings,'companion_defaultIgnoredHeadings','Literatur\nAnhang').companion;initializeLanguage('en');expect(defaultOutlineRules(settings)).toEqual({ignore:['Literatur','Anhang'],markers:['Bin hier','Noch hier']});expect(outlineControlValue(settings,'companion_defaultMarkers')).toBe('Bin hier\nNoch hier');});
 it('hides callout headings by default and refreshes open panels when toggled',async()=>{
  const settings=defaults(),refreshCalloutHeadings=vi.fn(),saveSettings=vi.fn(async()=>{});
  const tab=Object.assign(Object.create(EmergenceSettingsTab.prototype) as Pick<EmergenceSettingsTab,'setControlValue'>,{plugin:{settings,saveSettings,workspaces:{views:()=>[{companionPanel:{refreshCalloutHeadings}}]}},outlineSaves:Promise.resolve()});
  const key='companion_showCalloutHeadings';
  expect(outlineControlValue(settings,key)).toBe(false);
  await tab.setControlValue(key,true);
  expect(outlineControlValue(settings,key)).toBe(true);
  await tab.setControlValue(key,false);
  expect(outlineControlValue(settings,key)).toBe(false);
  expect(refreshCalloutHeadings).toHaveBeenCalledTimes(2);
  expect(()=>outlineControlChange(settings,key,'false')).toThrow();
 });
 it('rejects invalid intervals, levels and targets before persistence',()=>{const settings=defaults();for(const value of ['','0','7','-1','2.5','x'])expect(()=>outlineControlChange(settings,'companion_markerHeadingLevel',value)).toThrow();for(const value of ['0','301','1.5','x'])expect(()=>outlineControlChange(settings,'companion_markerRefreshSeconds',value)).toThrow();settings.companion=outlineControlChange(settings,'companion_defaultCharacterTarget','300.000').companion;expect(defaultCharacterTarget(settings)).toBe(300000);settings.companion=outlineControlChange(settings,'companion_defaultCharacterTarget','').companion;expect(defaultCharacterTarget(settings)).toBeUndefined();settings.companion.markerRefreshSeconds=0;expect(()=>validateSettings(settings)).toThrow();});
 it.each(['de','en'] as const)('provides complete localized definitions in %s',language=>{initializeLanguage(language);const definitions=outlineSettingDefinitions(defaults(),()=>false);expect(definitions.map(item=>'heading'in item?item.heading:null)).toEqual([t('companion.outline'),t('companion.checkboxMarkers'),t('companion.outlineDefaults')]);const controls=definitions.flatMap(item=>'items'in item?item.items??[]:[]).flatMap(item=>'control'in item&&item.control?[item.control]:[]);expect(controls).toHaveLength(10);expect(controls.filter(control=>control.key==='companion_showCalloutHeadings')).toHaveLength(1);expect(controls.filter(control=>control.type==='color')).toHaveLength(2);expect(controls.some(control=>control.key==='companion_defaultMarkers')).toBe(false);expect(JSON.stringify(definitions)).not.toContain('companion.');});
 it('restores an absent companion preference object exactly when the first save fails',async()=>{const settings=defaults(),before=JSON.stringify(settings),tab=Object.assign(Object.create(EmergenceSettingsTab.prototype) as Pick<EmergenceSettingsTab,'setControlValue'>,{plugin:{settings,saveSettings:vi.fn(async()=>{throw new Error('Disk unavailable');})},app:{workspace:{getLeavesOfType:()=>[]}},outlineSaves:Promise.resolve()});await expect(tab.setControlValue('companion_defaultMarkers','Bin hier')).rejects.toThrow();expect(JSON.stringify(settings)).toBe(before);});
 it('serializes rapid field edits and rolls back failed writes without losing later edits',async()=>{
  const settings=defaults(),draft=structuredClone(settings),saveSettings=vi.fn(async()=>{}),tab=Object.assign(Object.create(EmergenceSettingsTab.prototype) as Pick<EmergenceSettingsTab,'setControlValue'|'flushPreferences'>,{plugin:{settings,saveSettings},app:{workspace:{getLeavesOfType:()=>[]}},draft,outlineSaves:Promise.resolve()});
  await Promise.all([tab.setControlValue('companion_defaultMarkers','B'),tab.setControlValue('companion_defaultIgnoredHeadings','Literatur'),tab.setControlValue('companion_defaultMarkers','Bin hier')]);expect(defaultOutlineRules(settings)).toEqual({ignore:['Literatur'],markers:['Bin hier']});expect(draft.companion).toEqual(settings.companion);
  saveSettings.mockRejectedValueOnce(new Error('Disk unavailable'));const failed=tab.setControlValue('companion_defaultMarkers','Wrong');const next=tab.setControlValue('companion_markerHeadingLevel','4');await expect(failed).rejects.toThrow('Disk unavailable');await next;expect(defaultOutlineRules(settings).markers).toEqual(['Bin hier']);expect(markerHeadingLevel(settings)).toBe(4);await tab.flushPreferences();expect(draft.companion).toEqual(settings.companion);
 });
});

describe('global checkbox marker preferences',()=>{
 it('defaults to open tasks and validates both colors and the completed-task option',()=>{
  const settings=defaults();expect(outlineControlValue(settings,'companion_showCompletedCheckboxes')).toBe(false);
  for(const key of ['companion_openCheckboxColor','companion_completedCheckboxColor'] as const){expect(outlineControlValue(settings,key)).toMatch(/^#[\da-f]{6}$/u);for(const invalid of ['red','#fff','#12345678','var(--text-error)',null])expect(()=>outlineControlChange(settings,key,invalid)).toThrow();}
  expect(()=>outlineControlChange(settings,'companion_showCompletedCheckboxes','true')).toThrow();
  settings.companion=outlineControlChange(settings,'companion_openCheckboxColor','#AABBCC').companion;expect(outlineControlValue(settings,'companion_openCheckboxColor')).toBe('#aabbcc');
  settings.companion=outlineControlChange(settings,'companion_showCompletedCheckboxes',true).companion;expect(()=>validateSettings(settings)).not.toThrow();
  settings.companion.completedCheckboxColor='bad';expect(()=>validateSettings(settings)).toThrow();
 });
 it('saves rapid option and color changes independently and refreshes existing outlines',async()=>{
  const settings=defaults(),draft=structuredClone(settings),refreshCheckboxMarkers=vi.fn(),saveSettings=vi.fn(async()=>{}),tab=Object.assign(Object.create(EmergenceSettingsTab.prototype) as Pick<EmergenceSettingsTab,'setControlValue'|'flushPreferences'>,{plugin:{settings,saveSettings,workspaces:{views:()=>[{companionPanel:{refreshCheckboxMarkers}}]}},app:{workspace:{getLeavesOfType:()=>[{view:{companionPanel:{refreshCheckboxMarkers}}}]}},draft,outlineSaves:Promise.resolve()});
  await Promise.all([tab.setControlValue('companion_showCompletedCheckboxes',true),tab.setControlValue('companion_openCheckboxColor','#112233'),tab.setControlValue('companion_completedCheckboxColor','#445566')]);
  expect(settings.companion).toMatchObject({showCompletedCheckboxes:true,openCheckboxColor:'#112233',completedCheckboxColor:'#445566'});expect(draft.companion).toEqual(settings.companion);expect(refreshCheckboxMarkers).toHaveBeenCalledTimes(3);
  saveSettings.mockRejectedValueOnce(new Error('Cannot save'));await expect(tab.setControlValue('companion_openCheckboxColor','#778899')).rejects.toThrow('Cannot save');expect(settings.companion?.openCheckboxColor).toBe('#112233');expect(draft.companion).toEqual(settings.companion);
 });
});
