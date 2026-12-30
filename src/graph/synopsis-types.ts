import {t as tr} from '../i18n';
export const synopsisRelations = ['broader', 'narrower', 'similar', 'friction', 'examples', 'literature', 'links'] as const;
export type CustomRelation = `custom-${string}`;
export type SynopsisRelation = typeof synopsisRelations[number] | CustomRelation;
export function allRelations(settings:import('../types').Settings):SynopsisRelation[]{
 return [...synopsisRelations,...settings.synopsis?.custom??[]];
}
export type SynopsisDepth = 1 | 2 | 3 | 'all';
export const synopsisLabels: Record<SynopsisRelation, string> = {get broader() {return tr("graph.broader");}, get narrower() {return tr("labels.narrower");}, get similar() {return tr("graph.similarity");}, get friction() {return tr("labels.friction");}, get examples() {return tr("labels.examples");}, get literature() {return tr("graph.literature");}, get links() {return tr("labels.free_references");}};
export const defaultSynopsisDepths = (): Record<SynopsisRelation, SynopsisDepth> => ({broader: 3, narrower: 1, similar: 1, friction: 1, examples: 1, literature: 1, links: 1});
export interface SynopsisNote {id: string; title: string; linktext: string; sourcePath: string; exists: boolean; path?: string}
export interface SynopsisEntry {field?:string;note: SynopsisNote; step: number; repeated: boolean; children: SynopsisEntry[]}
export interface AncestorPath {field?:string;notes: SynopsisNote[]; cycle: boolean}
