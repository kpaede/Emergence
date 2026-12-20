import { t } from '../../i18n';
import type { WorkshopSnapshot } from './controller';
import { displayName } from './managed-links';
import { gloss, type Family } from './vocabulary';

interface EssayConnection {
  id:string;
  label:string;
  arrow:string;
  target:string;
  placement?:string;
  family?:Family;
}

/** Preserve the map's actual endpoints when the essay reorders its cards. */
export function essayConnections(snapshot:WorkshopSnapshot,entity:string):EssayConnection[] {
  const title=(id:string)=> {
    const card=snapshot.document.definitions.get(id);
    if(!card) return t('Missing card','Fehlende Karte');
    const name=displayName(card);
    if(card.markdown.trim() || card.properties.definition?.label || card.properties.definition?.subtype) return name;
    return name+' · '+(snapshot.document.cards.indexOf(card)+1);
  };
  const cues:EssayConnection[]=snapshot.relations.filter(r=>r.source===entity || r.participants.includes(entity)).map(r=>{
    const targetRelation=r.onRelation ? snapshot.relations.find(other=>other.id===r.target) : undefined;
    const target=r.onRelation ? targetRelation?.source : r.target;
    return {
      id:r.id,label:gloss(r),arrow:{forward:'→',backward:'←',both:'↔',symmetric:'—'}[r.direction],
      target:r.onRelation ? t('Relation “','Beziehung „')+(targetRelation ? gloss(targetRelation) || title(targetRelation.source) : t('Missing relation','Fehlende Beziehung'))+'“' : title(r.target),
      placement:target ? snapshot.document.definitions.get(target)?.properties.placement : undefined,
      family:r.family,
    };
  });
  for(const [id,card] of snapshot.document.definitions){
    const j=card.properties.definition?.junction;
    if(!j?.participants.includes(entity)) continue;
    cues.push({id,label:gloss(j),arrow:{forward:'→',backward:'←',both:'↔',symmetric:'—'}[j.direction],
      target:card.properties.definition!.label || title(id),placement:card.properties.placement,family:j.family});
  }
  for(const edge of snapshot.graph.edges){
    if(edge.source!==entity || edge.layer==='work')continue;
    cues.push({id:edge.id,label:edge.label,arrow:'→',target:title(edge.target),
      placement:snapshot.document.definitions.get(edge.target)?.properties.placement});
  }
  return cues;
}

export function renderEssayConnections(host:HTMLElement,snapshot:WorkshopSnapshot,entity:string,reveal:(placement:string)=>void):void {
  const cues=essayConnections(snapshot,entity);
  if(!cues.length)return;
  const row=host.createDiv({cls:'eome-essay-connections'});
  for(const cue of cues){
    const button=row.createEl('button',{type:'button',cls:'eome-essay-connection'});
    button.appendText(cue.label+' '+cue.arrow+' ');
    button.createSpan({cls:'eome-essay-connection-target',text:cue.target});
    button.title=button.textContent ?? '';
    if(cue.family)button.dataset.family=cue.family;
    button.disabled=!cue.placement;
    button.onclick=()=>{if(cue.placement)reveal(cue.placement);};
  }
}
