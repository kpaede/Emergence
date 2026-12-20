import {describe,it,expect} from 'vitest';
import {ringContour,dockingRadius} from '../src/experimental/argument-workshop/ring-contour';
import { RingRouting } from '../src/experimental/argument-workshop/ring-routing';
import {arrowGeometry} from '../src/experimental/argument-workshop/arrow-geometry';
import type {MapLayout,PositionedCard} from '../src/experimental/argument-workshop/map-layout';

const node={x:384,y:384,width:32,height:32,card:{definition:{junction:{}}}} as PositionedCard;
const layout={width:800,height:800,cards:new Map([['hub',node]])} as MapLayout;
describe('ring docking',()=>{
  it('covers both directions at 12 independent angles and preserves the exact arrow tips',()=>{
    const routing=new RingRouting(layout);
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6+.08;
      const to={x:380+300*Math.cos(a),y:380+300*Math.sin(a),width:40,height:40};
      const route=i%2?routing.route(layout,node,to,[]):routing.route(layout,to,node,[]);
      const tip=route[i%2?0:route.length-1];
      expect(tip.x).toBeCloseTo(400+dockingRadius*Math.cos(a));
      expect(tip.y).toBeCloseTo(400+dockingRadius*Math.sin(a));
      const {triangles}=arrowGeometry(route,!!(i%2),!(i%2),2);
      expect(triangles).toHaveLength(1);
      expect(triangles[0][0]).toEqual(tip);
    }
  });
  it('separates parallel contacts and centres the name below the ring',()=>{
    const routing=new RingRouting(layout);
    const other={x:60,y:375,width:50,height:50};
    const a=routing.route(layout,node,other,[]),b=routing.route(layout,other,node,[]);
    expect(a[0]).not.toEqual(b[b.length-1]);
    expect(routing.name(node,65)).toEqual({x:400,y:430});
  });
  it('draws one smooth indentation per contact, including across angle zero',()=>{
    const empty=ringContour([]);
    expect(empty).not.toContain('C ');
    for(const n of [1,2,8,12]){
      const angles=Array.from({length:n},(_,i)=>Math.PI*2*i/n-.04);
      const path=ringContour(angles);
      expect(path.match(/C /g)).toHaveLength(n*2);
      expect(path.match(/A /g)).toHaveLength(n);
      expect(ringContour(angles.slice().reverse())).toBe(path);
      expect(ringContour(angles.map(a=>a+.31))).not.toBe(path);
      expect(path).not.toMatch(/NaN|Infinity/);
    }
  });
  it('centres a diagonal line caption on the stroke',()=>{
    const route=[{x:50,y:50},{x:350,y:350}];
    const label=new RingRouting(layout).caption(route,80,[]);
    expect(label.x+label.y).toBeCloseTo(400);
    expect(label.x).toEqual(label.y);
  });
});
