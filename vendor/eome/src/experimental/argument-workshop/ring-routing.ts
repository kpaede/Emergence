import type { MapLayout, Point, PositionedCard } from './map-layout';
import { type Box } from './connection-route';
import { centre, direct, lineRoute, pathData } from './card-route';

import { dockingRadius } from './ring-contour';
const tau=Math.PI*2;
const angle=(a:Point,b:Point)=>Math.atan2(b.y-a.y,b.x-a.x);
const radial=(p:Point,a:number,r:number)=>({x:p.x+r*Math.cos(a),y:p.y+r*Math.sin(a)});
const separation=(a:number,b:number)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)));
const ring=(box:Box)=>!!(box as PositionedCard).card?.definition?.junction;
const overlaps=(a:Box,b:Box)=>a.x<b.x+b.width && b.x<a.x+a.width && a.y<b.y+b.height && b.y<a.y+a.height;

// Fresh for each draw. Port angles describe actual contacts, never document data.
export class RingRouting {
  readonly angles=new Map<Box,number[]>();
  readonly labels:Box[]=[];

  constructor(readonly layout:MapLayout) {}

  private end(box:Box,other:Point) {
    const c=centre(box);
    const desired=angle(c,other);
    if(!ring(box)){
      const dx=Math.cos(desired),dy=Math.sin(desired);
      const distance=Math.min(box.width/(2*Math.abs(dx)),box.height/(2*Math.abs(dy)));
      return [radial(c,desired,Number.isFinite(distance)?distance:0)];
    }
    const used=this.angles.get(box) ?? [];
    const radius=dockingRadius;
    let a=desired;
    // Keep distinct coincident wires apart and give their heads a radial lead-in.
    const step=Math.min(tau/14,tau/(used.length+1));
    for(let i=1;i<=2*used.length && used.some(b=>separation(a,b)<step-.001);i++)
      a=desired+(i%2?1:-1)*Math.ceil(i/2)*step;
    if(used.some(b=>separation(a,b)<step-.001)){
      const sorted=used.slice().sort((x,y)=>x-y);
      let widest=0;
      for(const [i,b] of sorted.entries()){
        const gap=(sorted[i+1] ?? sorted[0]+tau)-b;
        if(gap>widest){widest=gap;a=b+gap/2;}
      }
    }
    a=Math.atan2(Math.sin(a),Math.cos(a));
    used.push(a);
    this.angles.set(box,used);
    const tip=radial(c,a,radius);
    return separation(a,desired)<1e-8 ? [tip] : [tip,radial(c,a,radius+16)];
  }

  route(...args:Parameters<typeof lineRoute>) {
    const [,from,to,boxes]=args;
    let path:Point[];
    if(!ring(from) && !ring(to)) path=lineRoute(...args);
    else {
      const via=direct(centre(from),centre(to),boxes).slice(1,-1);
      const start=this.end(from,via[0] ?? centre(to));
      const end=this.end(to,via[via.length-1] ?? centre(from));
      path=[...start,...via,...end.reverse()];
    }

    return path;
  }

  // Measure the rendered curve, including rounded elbows. A polyline's
  // control points need not lie on its visible stroke.
  caption(path:Point[],width:number,obstacles:Box[],doc?:Document) {
    const curve=path.length>2 && doc?.createElementNS('http://www.w3.org/2000/svg','path');
    if(curve) curve.setAttribute('d',pathData(path,this.layout));
    const length=curve && curve.getTotalLength?.();
    const a=path[0], b=path[path.length-1];
    let best:Box|undefined, score=Infinity;
    for(const t of [.5,.4,.6,.3,.7]) {
      const p=curve && length ? curve.getPointAtLength(length*t)
        : {x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t};
      const rect={x:p.x-width/2,y:p.y-10,width,height:20};
      const cost=Number(obstacles.some(o=>overlaps(o,rect)))*5+
        Number(this.labels.some(o=>overlaps(o,rect)))*3;
      if(cost<score){best=rect;score=cost;}
      if(!score) break;
    }
    this.labels.push(best!);
    return centre(best!);
  }

  name(box:Box,width:number) {
    const c=centre(box);
    const angles=this.angles.get(box) ?? [];
    const gap=(side:number)=>angles.some(a=>side*Math.sin(a)>.75) ? 10 : 4;
    const below={x:c.x-width/2,y:box.y+box.height+gap(1),width,height:20};
    const above={...below,y:box.y-20-gap(-1)};
    const blocked=(r:Box)=>r.y<0 || r.y+r.height>this.layout.height ||
      this.labels.some(l=>overlaps(l,r)) || [...this.layout.cards.values()].some(card=>overlaps(card,r));
    const label=blocked(below) && !blocked(above) ? above : below;
    this.labels.push(label);
    return centre(label);
  }
}
