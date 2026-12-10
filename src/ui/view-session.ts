import type {DiagramSession} from '../diagrams/session';
import type {CompanionPanel} from '../companion/panel';
import {initialPanelState,type PanelState} from './panel';

export interface ViewSession {
 panel:PanelState;diagram?:DiagramSession;companion?:ReturnType<CompanionPanel['snapshotSession']>;scroll?:number;
 closing?:Promise<void>;
}
export const newViewSession=():ViewSession=>({panel:initialPanelState()});
