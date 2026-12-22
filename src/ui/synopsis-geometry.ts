import {layoutSynopsis} from './synopsis-flow';
const ns = 'http://www.w3.org/2000/svg';
export interface Segment {x1: number; y1: number; x2: number; y2: number}
export interface TextEndpoint {x: number; y: number; side: 'left' | 'right'; kind: string; note: string}
const snap = (value: number) => Math.round(value * 2) / 2;
/** Merge overlapping collinear segments, so common rails are painted once. */
export function mergeSegments(segments: Segment[]): Segment[] {
 const axes = new Map<string, {horizontal: boolean; fixed: number; ranges: [number, number][]}>();
 for (const s of segments) {
  const horizontal = Math.abs(s.y1 - s.y2) < 0.1;
  const fixed = snap(horizontal ? s.y1 : s.x1), a = snap(horizontal ? s.x1 : s.y1), b = snap(horizontal ? s.x2 : s.y2);
  if (a === b) continue;
  const key = `${horizontal ? 'h' : 'v'}:${fixed}`, axis = axes.get(key) ?? {horizontal, fixed, ranges: []};
  axis.ranges.push([Math.min(a,b), Math.max(a,b)]); axes.set(key, axis);
 }
 const merged: Segment[] = [];
 for (const axis of axes.values()) {
  const ranges = axis.ranges.sort((a,b) => a[0]-b[0]); let start = ranges[0]![0], end = ranges[0]![1];
  const emit = () => merged.push(axis.horizontal ? {x1: start, y1: axis.fixed, x2: end, y2: axis.fixed} : {x1: axis.fixed, y1: start, x2: axis.fixed, y2: end});
  for (const [a,b] of ranges.slice(1)) {if (a <= end) end = Math.max(end,b); else {emit(); start=a; end=b;}} emit();
 }
 return merged;
}
export class SynopsisGeometry {
 private observer: ResizeObserver; private frame?: number; private disposed = false;
 private fonts?:FontFaceSet;
 private win: Window; private fontListener = () => this.schedule();
 last = {segments: [] as Segment[], endpoints: [] as TextEndpoint[]};
 constructor(private diagram: HTMLElement, private svg: SVGSVGElement) {
  this.win = diagram.ownerDocument.defaultView ?? window;
  this.fonts=diagram.ownerDocument.fonts;
  this.observer = this.observe();
  this.fonts?.addEventListener('loadingdone', this.fontListener);
  void this.fonts?.ready.then(() => this.schedule());
  // Native settings can adopt the rendered subtree into another window after render() returns.
  queueMicrotask(()=>this.schedule());
 }
 private observe():ResizeObserver{
  const owner=this.diagram.ownerDocument.defaultView as (Window & {ResizeObserver:typeof ResizeObserver})|null;
  const observer=new (owner?.ResizeObserver??ResizeObserver)(()=>this.schedule());observer.observe(this.diagram);
  for(const item of this.diagram.querySelectorAll('.em-syn-focus,.em-syn-head,.em-syn-dot,.em-syn-flow > li'))observer.observe(item);
  return observer;
 }
 schedule(): void {
  if (this.disposed) return;
  const current=this.diagram.ownerDocument.defaultView??window;
  if(current!==this.win){
   if(this.frame!==undefined)this.win.cancelAnimationFrame(this.frame);this.frame=undefined;
   this.observer.disconnect();this.fonts?.removeEventListener('loadingdone',this.fontListener);this.win=current;this.fonts=this.diagram.ownerDocument.fonts;
   this.observer=this.observe();this.fonts?.addEventListener('loadingdone',this.fontListener);
  }
  if(this.frame!==undefined)return;
  this.frame = this.win.requestAnimationFrame(() => {this.frame = undefined; this.draw();});
 }
 draw(): void {
  if (this.disposed || !this.diagram.clientWidth) return;
  const focus = this.diagram.querySelector<HTMLElement>('.em-syn-focus'); if (!focus) return;
  const inline = layoutSynopsis(this.diagram, focus);
  const base = this.diagram.getBoundingClientRect();
  const f = focus.getBoundingClientRect(), center = f.left + f.width / 2 - base.left;
  const segments: Segment[] = [], endpoints: TextEndpoint[] = [];
  const wire = (x1:number,y1:number,x2:number,y2:number) => segments.push({x1,y1,x2,y2});
  const point = (el: HTMLElement, side: 'left' | 'right', kind: string) => {
   const range = el.ownerDocument.createRange(); range.selectNodeContents(el);
   const fragments = [...range.getClientRects()].filter(r => r.width > 0 && r.height > 0);
   const r = (side === 'right' ? fragments.at(-1) : fragments[0]) ?? el.getBoundingClientRect();
   const x = (side === 'right' ? r.right + 2 : r.left - 2) - base.left, y = (r.top+r.bottom)/2-base.top;
   endpoints.push({x,y,side,kind,note:el.dataset.emNote ?? ''}); return {x,y,bottom:r.bottom-base.top};
  };
  const parentTerms = [...this.diagram.querySelectorAll<HTMLElement>('[data-syn-parent-terminal]')].map(el => point(el,'right','broader'));
  if (parentTerms.length) {
   const textRight=[...this.diagram.querySelectorAll<HTMLElement>('.em-syn-parents a,.em-syn-crumb,.em-syn-parent-path > .em-syn-meta')].flatMap(el=>{const range=el.ownerDocument.createRange();range.selectNodeContents(el);return [...range.getClientRects()].map(rect=>rect.right-base.left+8);});
   // Other top groups following the paths must leave the collector unobstructed.
   const lastTop=this.diagram.querySelector('.em-syn-above > :last-child');
   const rail=lastTop?.querySelector('.em-syn-parents') ? textRight.reduce((x,r)=>Math.max(x,r),center) : base.width-4;
   const join=this.diagram.querySelector<HTMLElement>('.em-syn-join')!.getBoundingClientRect(),joinY=join.top+join.height/2-base.top;
   wire(rail,Math.min(...parentTerms.map(p=>p.y)),rail,rail===center?f.top-base.top:joinY);
   if(rail!==center){wire(rail,joinY,center,joinY);wire(center,joinY,center,f.top-base.top);}
   for (const p of parentTerms) wire(p.x,p.y,rail,p.y);
  }
  else if (this.diagram.querySelector('.em-syn-above > section')) {
   const join=this.diagram.querySelector('.em-syn-join')!.getBoundingClientRect();
   wire(center,join.top-base.top+4,center,f.top-base.top);
  }

  const focusBottom = f.bottom-base.top;
  let end = focusBottom;
  for (const section of this.diagram.querySelectorAll<HTMLElement>('.em-syn-column > section')) {
   const left = section.dataset.synPosition === 'left';
   const head = section.querySelector('.em-syn-head')!.getBoundingClientRect();
   const beside = inline && !section.previousElementSibling;
   const y = (beside ? f.top+f.height/2 : head.top+head.height/2)-base.top;
   const x = (left ? head.right+4 : head.left-4)-base.left;
   wire(x,y,beside ? (left ? f.left : f.right)-base.left : center,y);
   endpoints.push({x,y,side:left?'right':'left',kind:section.dataset.synRelation!,note:''});
   end = Math.max(end,y);
  }
  const bottom = this.diagram.querySelector<HTMLElement>('section[data-syn-position="bottom"]');
  if (bottom) {
   const head = bottom.querySelector('.em-syn-head')!.getBoundingClientRect();
   const right = head.right - base.left + 4;
   // At narrow widths the controls occupy the center. Turn above the heading
   // and approach the title from above instead of crossing the controls.
   const beside = right < center - 4;
   const title = bottom.querySelector('h3')!.getBoundingClientRect();
   const x = beside ? right : Math.min(center / 2, title.left - base.left + title.width / 2);
   end = head.top - base.top + (beside ? head.height / 2 : -8);
   const y = beside ? end : head.top - base.top - 2;
   wire(center,end,x,end);
   if (!beside) wire(x,end,x,y);
   endpoints.push({x,y,side:'right',kind:bottom.dataset.synRelation!,note:''});
  }
  if (end > focusBottom) wire(center,focusBottom,center,end);

  // One short elbow per sibling group. The DOM parent is retained even beyond
  // the indentation limit, where the elbow fits in the inter-line gap.
  for (const nested of this.diagram.querySelectorAll<HTMLElement>('.em-syn-nested')) {
   const child = nested.querySelector<HTMLElement>('[data-syn-parent]');
   const parent = child && this.diagram.ownerDocument.getElementById(child.dataset.synParent!);
   if (!parent || !nested.closest('section')?.contains(parent)) continue;
   const box = nested.getBoundingClientRect(), first = nested.firstElementChild!.getBoundingClientRect();
   const right = nested.dataset.side === 'right', direction = right ? -1 : 1;
   const edge = (right ? box.right : box.left)-base.left;
   const indent = Math.abs(right ? box.right-first.right : first.left-box.left);
   const from = box.top-base.top;
   const x = edge + direction*3;
   const y = indent ? from + Math.min(9,first.height/2) : from-2;
   wire(x,indent ? from-1 : from-6,x,y);
   wire(x,y,edge+direction*(indent ? indent-2 : 9),y);
  }
  const merged=mergeSegments(segments); this.last={segments:merged,endpoints};
  this.svg.replaceChildren(); this.svg.setAttribute('viewBox',`0 0 ${base.width} ${base.height}`);
  this.svg.setAttribute('width',String(base.width)); this.svg.setAttribute('height',String(base.height));
  for(const s of merged){const path=this.svg.ownerDocument.createElementNS(ns,'path');path.setAttribute('d',`M ${s.x1} ${s.y1} L ${s.x2} ${s.y2}`);this.svg.append(path);}
 }
 destroy(): void {this.disposed=true;this.observer.disconnect();if(this.frame!==undefined)this.win.cancelAnimationFrame(this.frame);this.fonts?.removeEventListener('loadingdone',this.fontListener);}
}
