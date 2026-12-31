import {t} from '../i18n';
import {download} from '../util';

export function exportTheme(host:HTMLElement,dark:boolean):void{
 const doc=host.ownerDocument,probe=host.createSpan(),canvas=host.createEl('canvas');
 probe.addClass('em-home-probe');
 canvas.width=canvas.height=1;
 const ctx=canvas.getContext('2d');
 try{
  if(!ctx)throw new Error(t('home.themeError'));
  function hex(variable:string,background?:string){
   if(!ctx)throw new Error(t('home.themeError'));
   probe.setCssProps({'--em-home-probe':'var(--'+variable+')'});
   const color=doc.win.getComputedStyle(probe).backgroundColor;
   ctx.clearRect(0,0,1,1);
   if(background){ctx.fillStyle=background;ctx.fillRect(0,0,1,1);}
   ctx.fillStyle=color;ctx.fillRect(0,0,1,1);
   const rgba=ctx.getImageData(0,0,1,1).data;
   if(rgba[3]!==255)throw new Error(t('home.themeError'));
   return '#'+Array.from(rgba.slice(0,3),v=>v.toString(16).padStart(2,'0')).join('');
  }
  const canvasColor=hex('background-primary'),kind=dark?'dark':'light';
  const seeds={canvas:canvasColor,surface:hex('background-secondary',canvasColor),text:hex('text-normal',canvasColor),accent:hex('interactive-accent',canvasColor)};
  const id='emergence-'+kind+'-'+seeds.accent.slice(1)+'-'+seeds.canvas.slice(1);
  download(id+'.json',JSON.stringify({opentodoTheme:1,id,name:'Emergence '+kind,kind,seeds},null,2));
 }finally{probe.remove();canvas.remove();}
}
