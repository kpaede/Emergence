import {describe,expect,it,vi} from 'vitest';
import type {App} from 'obsidian';
import {companionFilePreparation} from '../src/companion/desktop-file-preparation';
vi.mock('obsidian',async original=>({...await original<Record<string,unknown>>(),Platform:{isDesktop:false,isDesktopApp:false,isIosApp:true}}));
describe('mobile desktop isolation',()=>{
 it('skips desktop file preparation before touching a mobile vault adapter',()=>{const app={get vault(){throw Error('Desktop adapter must not be read on mobile');}} as unknown as App;expect(companionFilePreparation(app)).toBeUndefined();});
});
