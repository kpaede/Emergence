import { cardSubtypes } from './card-subtypes';
import { t } from '../../i18n';
import { paintLine, type LineStyle } from './line-style';
import { linePicker } from './line-picker';
import { chooseCardType, familyButton, typeButton, Variants } from './type-menu';
import { priorityLabels } from './comments';
import { setIcon } from 'obsidian';
import { directionNames, type ContentType, type DirectionSettings, contentLabel, contentKeys, contentTypes, defaultDirection, families, familyKeys, gloss,
  toolLabel, type Direction, type Family, type Predicate, type Relation, type ToolChoice } from './vocabulary';
import type { WorkshopDrag } from './workshop-drag';
import { comments, type QuickCard } from './quick-add';

export function buildTools(host: HTMLElement, heading:HTMLElement, drag: WorkshopDrag, create: () => void,
  group: () => void, comment: (item: QuickCard) => void,
  revise: (id:string, predicate:Predicate) => void,
  retype:(entity:string,content:ContentType,subtype?:string)=>void, remove:()=>void) {
  let editing: {entity:string;content:ContentType;subtype?:string} | undefined;
  let selected: Relation | undefined;
  let emptyEdge: string | undefined;

  let presets:DirectionSettings = {};
  let chosenDirection:Direction | undefined;
  const preferred = (family:Family,subtype?:string) => presets[family] ?? defaultDirection(family,subtype);
  let choice: ToolChoice = { content: 'statement', predicate: { family: 'support', sketch: false, direction: 'forward' } };
  const button = (parent: HTMLElement, text: string, click: () => void) => {
    const b = parent.createEl('button', { type: 'button', text });
    b.onclick = click;
    return b;
  };
  const section = (name: string) => {
    const block = host.createDiv({ cls: 'eome-tool-section' });
    block.createDiv({cls:'eome-tool-section-heading'}).createEl('h4', { text: name });
    return block;
  };
  const cardBlock = section(t("Card", "Karte"));
  const types = cardBlock.createDiv({ cls: 'eome-tool-grid' });
  const variants=new Variants();
  const cardPick=(type:ContentType)=>{
    const current=editing ?? choice;
    return editing?.content===type ? editing.subtype : variants.get(type,type===current.content ? current.subtype : undefined);
  };
  function applyCard(content:ContentType,subtype?:string) {
    variants.set(content,subtype);
    choice={...choice,content,subtype};
    if(content==='junction' || editing?.content==='junction') editing=undefined;
    if (editing && (editing.content!==content || editing.subtype!==subtype)) retype(editing.entity,content,subtype);
    refresh();
  }
  const cards=contentKeys.map(content=>{
    const item=typeButton(types,contentTypes[content],()=>applyCard(content,cardPick(content)),
      !cardSubtypes[content].length ? undefined : anchor=>chooseCardType(anchor,content,{content,subtype:cardPick(content)},
        subtype=>applyCard(content,subtype)));
    item.main.dataset.content=content;
    drag.bindTool(item.main,()=>({...currentTool(),content,subtype:cardPick(content)}));
    return item;
  });
  const relations = section(t("Relation", "Beziehung"));
  const directions = relations.createDiv({cls:'eome-directions',attr:{role:'group','aria-label':t("Relation direction", "Beziehungsrichtung")}});
  const directionButtons = (Object.keys(directionNames) as Direction[]).map(dir => {
    const b = button(directions,'',() => {
      const p = currentTool().predicate;
      if (!selected) chosenDirection = dir;
      if (p) setPredicate(p.family,p.subtype,dir);
    });
    b.dataset.direction = dir;
    b.title = directionNames[dir];
    b.setAttribute('aria-label', directionNames[dir]);
    drag.bindTool(b,()=>withPredicate({direction:dir}));
    drawDirection(b,dir);
    return b;
  });
  const lines = relations.createDiv({cls:'eome-relation-strokes'});
  const refreshLines = linePicker(lines,style=>{
    const p = currentTool().predicate;
    if (p) setPredicate(p.family,p.subtype,p.direction,style);
  },(button,style)=>drag.bindTool(button,()=>withPredicate(style())));
  const grid = relations.createDiv({ cls: 'eome-tool-grid' });
  const relationPick=(family:Family)=>{
    const p=currentTool().predicate;
    return selected?.family===family ? selected.subtype : variants.get(family,p?.family===family ? p.subtype : undefined);
  };
  const choices=[...familyKeys,undefined].map(family=>{
    if (!family) {
      const item=typeButton(grid,t("No line", "Ohne Linie"),()=>setPredicate());
      item.main.dataset.noLine='true';
      drag.bindTool(item.main,()=>({...currentTool(),predicate:undefined}));
      return item;
    }
    const apply=(subtype?:string)=>{
      variants.set(family,subtype);
      setPredicate(family,subtype);
    };
    const item=familyButton(grid,family,()=>relationPick(family),apply);
    drag.bindTool(item.main,()=>{
      const active=currentTool();
      const p=active.predicate;
      const subtype=relationPick(family);
      const direction=p?.direction ?? preferred(family,subtype);
      return {...active,predicate:{...p,sketch:p?.sketch ?? false,family,subtype,direction}};
    });
    return item;
  });
  const preview = button(heading, '', create);
  preview.addClass('eome-tool-preview');
  drag.bindTool(preview, currentTool);
  const grouping = host.createDiv({cls:'eome-tool-section'});
  const complex = button(grouping,'',group);
  complex.dataset.structure = 'complex';
  setIcon(complex.createSpan(),'network');
  complex.appendText(t("Create complex", "Komplex bilden"));
  const colours = section(t("Comments", "Kommentare")).createDiv({ cls: 'eome-arg-comment-colours' });
  const notes = comments.map((item,i) => {
    const b = button(colours, '', () => comment(item));
    b.addClass('eome-arg-quick-action');
    b.dataset.verdict = item.verdict ?? '';
    b.setAttribute('aria-label', priorityLabels[i]);
    b.title = priorityLabels[i];
    setIcon(b.createSpan(), 'message-square');
    drag.bindPalette(b, item, true);
    return b;
  });
  // Dragging a control overrides just its own setting on the sample. It
  // must never invoke the click handler and mutate the selected map item.
  function withPredicate(change:Partial<Predicate>):ToolChoice {
    const active=currentTool();
    return active.predicate ? {...active,predicate:{...active.predicate,...change}} : active;
  }
  function directionFor(family:Family,subtype?:string) {
    if (family==='none') return preferred(family,subtype);
    if (selected && selected.family!=='none') return selected.direction;
    return (family===choice.predicate?.family && chosenDirection) || preferred(family,subtype);
  }
  function setPredicate(family?:Family,subtype?:string,dir?:Direction,style?:LineStyle) {
    if (!selected && family !== choice.predicate?.family) chosenDirection = undefined;
    const direction = dir ?? (family ? directionFor(family,subtype) : 'forward');
    const {sketch=false,pattern,weight} = style ?? selected ?? choice.predicate ?? {};
    const predicate = family ? {family,subtype,direction,sketch,pattern,weight} : undefined;
    if (emptyEdge && !predicate) return;
    choice = { ...choice, predicate, overrideRelation:true };
    if (selected && !predicate) return remove();
    if (emptyEdge && predicate) revise(emptyEdge,predicate);
    if (selected && predicate && (selected.family!==family || selected.subtype!==subtype || style || dir))
      revise(selected.id,predicate);
    refresh();
  }
  function currentTool():ToolChoice {
    if (emptyEdge) return {...choice,predicate:undefined};
    if (!selected) return editing ? {...choice,content:editing.content,subtype:editing.subtype} : choice;
    const {family,subtype,direction,sketch,pattern,weight} = selected;
    return {...choice,predicate:{family,subtype,direction,sketch,pattern,weight}};
  }
  function refresh() {
    const p = currentTool().predicate;
    refreshLines(p);
    const active = editing ?? choice;
    cards.forEach((item,i)=>{
      const type=contentKeys[i];
      const pick=cardPick(type);
      item.update(type===active.content && active.subtype===pick,pick);
    });
    choices.forEach((item,i)=>{
      const family=familyKeys[i];
      const pick=family && relationPick(family);
      const disabled=!!selected?.process && !!family && family!=='development';
      item.update(family===p?.family && pick===p?.subtype,pick,disabled);
    });
    directions.querySelectorAll<SVGElement>('.eome-direction-line').forEach(path=>paintLine(path,p));
    directions.dataset.family = p?.family ?? '';
    for (const b of directionButtons) {
      const dir = b.dataset.direction;
      b.disabled = !p;
      b.setAttribute('aria-pressed',String(dir === p?.direction));
    }
    drag.updateConnector(currentTool());
    preview.empty();
    const card = preview.createDiv({ cls: 'eome-tool-sample' });
    card.createSpan({ text: contentLabel(active.content,active.subtype) });
    preview.dataset.content = active.content;
    preview.toggleClass('has-outgoing',p?.direction==='forward' || p?.direction==='both');
    if (p) {
      preview.dataset.family = p.family;
      const line = preview.createDiv({ cls: 'eome-tool-gloss', attr:{'aria-label':gloss(p) || families[p.family]} });
      paintLine(drawDirection(line,p.direction),p);
    } else delete preview.dataset.family;
    preview.setAttribute('aria-label',toolLabel(currentTool()) + t(" · Drag", " ziehen"));
    preview.title = t("Drag onto a target or click to add to the selection", "Auf ein Ziel ziehen oder per Klick zur Auswahl hinzufügen");
  }
  refresh();
  return {
    read: currentTool, variants, applyCard,
    rememberRelation(family:Family,subtype?:string) {
      variants.set(family,subtype);
      refresh();
    },
    update(count:number, relation?:Relation, defaults?:DirectionSettings, card?:typeof editing, outline?:string) {
      const selectionChanged = editing?.entity!==card?.entity || editing?.content!==card?.content || editing?.subtype!==card?.subtype;
      editing = card;
      const changed = !!defaults && familyKeys.some(key=>presets[key] !== defaults[key]);
      if (changed && defaults) {
        const p = choice.predicate;
        const reset = p && presets[p.family] !== defaults[p.family];
        presets = defaults;
        if (p && reset) {
          chosenDirection = undefined;
          choice = {...choice,predicate:{...p,direction:preferred(p.family,p.subtype)}};
        }
      }
      if (relation !== selected || changed || selectionChanged || outline !== emptyEdge) {
        emptyEdge = outline;
        selected = relation;
        refresh();
      }
      complex.disabled = !count;
      notes.forEach(b => b.setAttribute('aria-disabled', String(count !== 1)));
    },
  };
}

function drawDirection(host: HTMLElement, dir: Direction) {
  const svg = host.createSvg('svg',{attr:{viewBox:'0 0 42 18', 'aria-hidden':'true'}});
  svg.createSvg('rect',{attr:{x:'1',y:'5',width:'8',height:'8',rx:'2',fill:'currentColor'}});
  svg.createSvg('rect',{attr:{x:'33',y:'5',width:'8',height:'8',rx:'2',fill:'none',stroke:'currentColor'}});
  const path = svg.createSvg('path',{attr:{d:'M11 9H31',stroke:'currentColor','stroke-width':'1.8'}});
  path.addClass('eome-direction-line');
  if (dir !== 'symmetric') {
    const d = (dir !== 'forward' ? 'M17 4L11 9L17 14' : '')+(dir !== 'backward' ? 'M25 4L31 9L25 14' : '');
    svg.createSvg('path',{attr:{d,stroke:'currentColor',fill:'none','stroke-width':'1.8'}});
  }
  return path;
}
