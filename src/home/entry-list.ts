import {Setting,setTooltip} from 'obsidian';
import {t} from '../i18n';

interface ListOptions<T extends {id:string}> {
 items:T[];
 name:(item:T)=>string;
 description:(item:T)=>string;
 edit:(host:HTMLElement,item:T)=>void;
 remove?:(item:T)=>void;
}

/** One open form per settings page. All mutations stay in the shared settings draft. */
export class EntryList {
 private editing?:string;
 constructor(private refresh:(dirty:boolean)=>void){}
 open(id:string){
  this.editing=id;
  this.refresh(true);
 }
 render<T extends {id:string}>(host:HTMLElement,options:ListOptions<T>){
  const {items,name,description}=options;
  const list=host.createDiv({cls:'em-home-entries'});
  items.forEach((item,index)=>{
   const expanded=this.editing===item.id;
   const line=new Setting(list).setName(name(item)).setDesc(description(item));
   line.settingEl.addClass('em-home-entry');
   const action=(icon:string,label:string,callback:()=>void)=>{
    line.addButton(b=>{
     b.setIcon(icon).onClick(callback);
     const el=b.buttonEl;
     el.addClass('clickable-icon');
     el.setAttribute('aria-label',label+' · '+name(item));
     setTooltip(el,label);
     if(icon==='pencil'||icon==='check'){
      el.setAttribute('aria-expanded',String(expanded));
      el.dataset.entryId=item.id;
     }
    });
   };
   const update=(dirty:boolean,id=item.id)=>{
    this.refresh(dirty);
    const target=Array.from(host.querySelectorAll<HTMLButtonElement>('[data-entry-id]')).find(el=>el.dataset.entryId===id);
    target?.focus({preventScroll:true});
   };
   action(expanded?'check':'pencil',t(expanded?'home.done':'home.edit'),()=>{
    this.editing=expanded?undefined:item.id;update(false);
   });
   for(const direction of [-1,1])if(items[index+direction]){
    action(direction<0?'arrow-up':'arrow-down',t(direction<0?'home.up':'home.down'),()=>{
     items.splice(index,1);items.splice(index+direction,0,item);update(true);
    });
   }
   action('trash',t('home.remove'),()=>{
    if(expanded)this.editing=undefined;
    items.splice(index,1);options.remove?.(item);update(true,items[index]?.id??items[index-1]?.id);
   });
   if(expanded)options.edit(list.createDiv({cls:'em-home-entry-form'}),item);
  });
 }
}
