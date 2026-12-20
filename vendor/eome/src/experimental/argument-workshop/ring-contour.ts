import { svgElement } from './svg-element';

export const junctionRadius=16;
const stroke=1.5;
const rim=junctionRadius-stroke/2;
const throat=rim-3.5;
// The tip stops just outside the painted bottom of the notch.
export const dockingRadius=throat+stroke/2+1;
const tau=Math.PI*2;
const polar=(a:number,r:number)=>[junctionRadius+r*Math.cos(a),junctionRadius+r*Math.sin(a)].join(' ');

/** One continuous contour. Two cubic halves meet tangentially at the
 * radial minimum. The available arc on either side limits the mouth. */
export function ringContour(ports:readonly number[]) {
  const sorted=Array.from(new Set(ports.map(a=>(a%tau+tau)%tau))).sort((a,b)=>a-b);
  if(!sorted.length) return 'M '+polar(0,rim)+' A '+rim+' '+rim+' 0 1 1 '+polar(Math.PI,rim)+' A '+rim+' '+rim+' 0 1 1 '+polar(0,rim)+' Z';
  const notches=sorted.map((a,i)=>{
    const before=sorted[i-1]??sorted[sorted.length-1]-tau;
    const after=sorted[i+1]??sorted[0]+tau;
    const span=Math.min(.258,.425*(a-before),.425*(after-a));
    return {a,span};
  });
  const commands=['M '+polar(notches[0].a-notches[0].span,rim)];
  for(const [i,{a,span}] of notches.entries()) {
    const next=notches[(i+1)%notches.length];
    const end=next.a-next.span+(i===notches.length-1?tau:0);
    const handle=span*.42;
    const tangent=throat/Math.cos(handle);
    commands.push(
      'C '+polar(a-span*.56,rim)+' '+polar(a-handle,tangent)+' '+polar(a,throat),
      'C '+polar(a+handle,tangent)+' '+polar(a+span*.56,rim)+' '+polar(a+span,rim),
      'A '+rim+' '+rim+' 0 '+Number(end-a-span>Math.PI)+' 1 '+polar(end,rim),
    );
  }
  return commands.join(' ')+' Z';
}

export function ringSvg(doc:Document,ports:readonly number[],exporting=false) {
  const diameter=junctionRadius*2;
  const svg=svgElement(doc,'svg',{class:'eome-ring',width:diameter,height:diameter,
    viewBox:'0 0 '+diameter+' '+diameter,'aria-hidden':'true','pointer-events':'none'});
  const ink=exporting?'#405469':'currentColor';
  svg.append(svgElement(doc,'path',{d:ringContour(ports),fill:exporting?'white':'var(--background-primary)',
    stroke:ink,'stroke-width':stroke,'stroke-linejoin':'round'}));
  svg.append(svgElement(doc,'circle',{cx:junctionRadius,cy:junctionRadius,r:8.5,fill:'none',
    stroke:ink,'stroke-width':1,'stroke-opacity':.42}));
  return svg;
}
