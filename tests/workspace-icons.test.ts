import {describe,expect,it,vi} from 'vitest';
import {addIcon,getIcon,removeIcon,type Plugin} from 'obsidian';
import {registerWorkspaceIcons,workspaceIcon,workspaceIconNames} from '../src/ui/workspace-icons';

vi.mock('obsidian',()=>({addIcon:vi.fn(),getIcon:vi.fn(),removeIcon:vi.fn()}));
describe('requested Lucide workspace icons',()=>{
 it('bundles missing icons with theme colors and removes only its own registrations',()=>{
  vi.clearAllMocks();vi.mocked(getIcon).mockReturnValue(null);const cleanups:(()=>void)[]=[];
  registerWorkspaceIcons({register:(cleanup:()=>void)=>cleanups.push(cleanup)} as unknown as Plugin);
  expect(workspaceIconNames).toEqual({companion:'form',graph:'graph-star',analysis:'message-circle-text',mermaid:'fish',argdown:'messages-square',tetrad:'chart-quadrant',search:'text-search'});
  expect(addIcon).toHaveBeenCalledTimes(7);
  for(const [name,svg]of vi.mocked(addIcon).mock.calls){expect(name).toMatch(/^emergence-lucide-/u);expect(svg).toContain('currentColor');expect(svg).toContain('var(--icon-stroke, 2)');expect(svg).not.toContain('http');}
  expect(workspaceIcon('graph')).toBe('emergence-lucide-graph-star');cleanups.forEach(cleanup=>cleanup());expect(removeIcon).toHaveBeenCalledTimes(7);expect(workspaceIcon('graph')).toBe('graph-star');
 });
 it('uses Obsidian’s own Lucide icons when present without overriding them',()=>{
  vi.clearAllMocks();vi.mocked(getIcon).mockReturnValue({} as SVGSVGElement);const cleanups:(()=>void)[]=[];
  registerWorkspaceIcons({register:(cleanup:()=>void)=>cleanups.push(cleanup)} as unknown as Plugin);
  expect(addIcon).not.toHaveBeenCalled();expect(workspaceIcon('analysis')).toBe('message-circle-text');cleanups.forEach(cleanup=>cleanup());expect(removeIcon).not.toHaveBeenCalled();
 });
});
