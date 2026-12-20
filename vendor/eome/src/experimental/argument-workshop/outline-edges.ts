import { t } from '../../i18n';
import { pathData, treePorts } from './card-route';
import type { Box } from './connection-route';
import type { MapLayout, PositionedCard } from './map-layout';
import { RingRouting } from './ring-routing';
import { svgElement } from './svg-element';
import { contentLabel, contentOf } from './vocabulary';

const prefix = ':outline:';
export function outlineChild(edge?:string) {
  return edge?.startsWith(prefix) ? edge.slice(prefix.length) : undefined;
}

function name(node:PositionedCard) {
  const {definition:d,markdown}=node.card;
  const type=d && contentOf(d);
  return d?.label || markdown.split('\n')[0].slice(0,64) || (type ? contentLabel(type,d?.subtype) : t('Inference','Schluss'));
}

// An empty parent slot is a hit target only. Never reserve a port, draw a
// notch, serialize a relation, or obscure the hit area of a real connection.
export function outlineEdges(svg:SVGSVGElement, layout:MapLayout, obstacles:Box[], select:(id:string)=>void) {
  const doc=svg.ownerDocument;
  const occupied=new Set(layout.bindings.primary.keys());
  for (const e of layout.edges) {
    const child=layout.bindings.childOfPair(e.source,e.target);
    if (child) occupied.add(child);
  }
  for (const [child,parent] of layout.bindings.parent) {
    if (occupied.has(child)) continue;
    const from=layout.cards.get(layout.byEntity.get(child) ?? '');
    const to=layout.cards.get(layout.byEntity.get(parent) ?? '');
    if (from?.card.entity!==child || to?.card.entity!==parent ||
        layout.parents.get(from.card.placement)!==to.card.placement) continue;
    if (![from,to].every(n=>n.card.definition && (contentOf(n.card.definition) || n.card.definition.kind==='inference'))) continue;
    const route=new RingRouting(layout).route(layout,from,to,obstacles.filter(b=>b!==from && b!==to),0,treePorts(layout,from,to));
    const id=prefix+child;
    const label=t('Add a relation','Beziehung ergänzen')+' · '+name(from)+' – '+name(to);
    const group=svgElement(doc,'g',{class:'eome-arg-edge','data-binding':'outline','data-edge':id,
      role:'button',tabindex:0,'aria-label':label});
    const title=svgElement(doc,'title',{});
    title.textContent=label;
    const d=pathData(route,layout);
    group.append(title,
      svgElement(doc,'path',{class:'eome-arg-edge-hit',d,fill:'none',stroke:'transparent','stroke-width':18}),
      svgElement(doc,'path',{class:'eome-outline-guide',d,fill:'none','stroke-dasharray':'4 4','pointer-events':'none'}));
    group.onclick=e=>{e.stopPropagation();select(id);};
    group.onkeydown=e=>{
      if(e.key!=='Enter' && e.key!==' ') return;
      e.stopPropagation();
      e.preventDefault();
      select(id);
    };
    svg.append(group);
  }
}
