import {setTooltip} from 'obsidian';
import {t} from '../i18n';
import {button} from '../ui/helpers';
import {layout,type Entry} from './schedule';
import {tickSpan,timeAxis} from './timeline';

const hour=3600000,lanes=3;
interface ScheduleView {
 now:Date; zone:string; entries:Entry[]; compact:boolean; empty:boolean;
 time:(ms:number)=>string;open:(entry:Entry)=>void;
}
export function renderSchedule(strip:HTMLElement,host:HTMLElement,options:ScheduleView){
 const {now,zone,entries,compact,time,open}=options;
 const result=layout(entries,now,zone);
 const {placed,current,next,rows}=result;
 const {start,end,hours,left}=timeAxis(result,+now);
 const expanded=host.querySelector('details')?.open??false;
 const focus=host.ownerDocument.activeElement;
 const focused=focus&&host.contains(focus)?Array.from(host.querySelectorAll('summary,button')).indexOf(focus):-1;
 strip.empty();host.empty();
 for(const entry of [...current,...next?[next]:[]]){
  const part=strip.createDiv();
  part.createDiv({cls:'em-home-muted',text:entry===next?t('home.next')+' · '+time(entry.start):t('home.until',{time:time(entry.end!)})});
  const label=button(part,entry.title,()=>open(entry));
  label.addClass('em-home-summary');label.title=entry.title;
 }
 const track=host.createDiv({cls:'em-home-track'});
 track.setCssProps({'--rows':String(Math.max(1,Math.min(rows,lanes)))});
 for(let i=0;i<hours;i++){
  const tick=track.createDiv({cls:'em-home-tick'});
  tick.setCssProps({'--left':left(start+i*hour),'--span':tickSpan(i,hours)});
  tick.createSpan({text:time(start+i*hour)});
 }
 if(!placed.length&&options.empty)host.createDiv({text:t('home.noEvents'),cls:'em-home-muted'});
 if(placed.length&&compact)host.addClass('is-compact');else host.removeClass('is-compact');
 const needsList=rows>lanes||placed.some(e=>(e.right-e.left)/(end-start)<0.065);
 const details=needsList&&!compact?host.createEl('details'):null;
 if(details){
  details.open=expanded;
  details.createEl('summary',{text:t('home.timeList',{count:placed.length})});
 }
 const agenda=host.createDiv({cls:'em-home-agenda'});
 for(const e of placed){
  const period=time(e.start)+(e.end===null?'':' – '+time(e.end));
  const source=t(e.kind==='task'?'home.todo':'home.calendarSource');
  const state=e.start>+now?'future':e.end!==null&&e.end>+now?'current':'past';
  const label=[source,period,e.title,t(state==='future'?'home.future':state==='current'?'home.current':'home.past'),...e.end===null?[t('home.duration')]:[]].join(' · ');
  const add=(parent:HTMLElement)=>{
   const item=button(parent,'',()=>open(e));
   item.setAttribute('aria-label',label);
   item.createSpan({text:period});item.createSpan({text:e.title});
   item.dataset.kind=e.kind;item.dataset.state=state;
  };
  add(agenda);if(details)add(details);
  if(e.row>=lanes)continue;
  const slot=track.createDiv({cls:'em-home-slot'});
  const b=button(slot,'',()=>open(e));b.addClass('em-home-event');
  b.dataset.kind=e.kind;
  b.dataset.state=state;
  b.createSpan({cls:'em-home-event-title',text:e.title});
  if(e.end!==null)b.createSpan({cls:'em-home-period',text:period});
  b.setAttribute('aria-label',label);setTooltip(b,label);
  // A point without a duration gets a marker, never an invented time span.
  const width=e.end===null?'2px':100*(e.right-e.left)/(end-start)+'%';
  slot.setCssProps({'--left':left(e.left),'--width':width,'--row':String(e.row)});
 }
 if(+now>=start&&+now<end){
  const marker=track.createSpan({cls:'em-home-now'});
  marker.setCssProps({'--left':left(+now)});
  marker.createSpan({text:t('home.now')});
 }
 if(focused>=0)host.querySelectorAll<HTMLElement>('summary,button')[focused]?.focus({preventScroll:true});
}
