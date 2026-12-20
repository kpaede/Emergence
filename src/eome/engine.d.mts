import {Plugin,type WorkspaceLeaf} from 'obsidian';
import type {NativePlugin,NativeView} from '../companion/native-types';
import type {Locale} from '../i18n';

export class MindmapPlugin extends Plugin {
 registerEditor(registerBlock:(language:string,handler:Parameters<Plugin['registerMarkdownCodeBlockProcessor']>[1])=>void,autoOpen:(type:string)=>boolean):void;
}
type ViewConstructor=new(leaf:WorkspaceLeaf,plugin:NativePlugin)=>NativeView;
export const MindmapView:ViewConstructor;
export const WorkshopView:ViewConstructor;
export function setLanguage(language:Locale):void;
export function projectMarkdown(source:string):string;
export function readWorkshop(source:string):{cards:{properties:{placement:string}}[]};
export function setNotation(value:'de'|'en'):void;
export function refreshLabels(text:string):string;
export function previewWorkshop(host:HTMLElement,app:import('obsidian').App,file:import('obsidian').TFile,owner:import('obsidian').Component,source:string):void;
