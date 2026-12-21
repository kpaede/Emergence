/** The browser packs max-content items. A measured gap stays in the flex calculation
 * even when a separator is absent, so showing a dot never changes the line breaks. */
export function layoutSynopsis(diagram: HTMLElement, focus: HTMLElement): boolean {
 const middle = diagram.querySelector<HTMLElement>('.em-syn-middle')!;
 const dot = diagram.querySelector<HTMLElement>('.em-syn-dot')!;
 const gap = dot.getBoundingClientRect().width;
 const style = diagram.ownerDocument.defaultView!.getComputedStyle(diagram);
 const content = parseFloat(style.getPropertyValue('--em-syn-content'));
 const heads = [...middle.querySelectorAll<HTMLElement>('.em-syn-column > :first-child .em-syn-head')];
 const boxes = heads.map(head => head.getBoundingClientRect());
 const height = Math.max(0, ...boxes.map(box => box.height));
 const frame = focus.getBoundingClientRect();
 const offset = (frame.height - height) / 2;
 const reserve = frame.width / 2;
 const lastItems: HTMLElement[] = [];
 let inline = offset >= 0;
 for (const [index, head] of heads.entries()) {
  const section = head.closest<HTMLElement>('section')!;
  // The column already excludes half of the central corridor.
  const available = section.getBoundingClientRect().width - reserve;
  if (boxes[index]!.width > available) inline = false;
  // With larger type the first line can still be alongside the bottom of the frame.
  if (offset <= content || !inline) continue;
  const list = section.querySelector<HTMLElement>('ul:not(:empty)');
  if (!list) continue;
  let last: HTMLElement | undefined, used = 0;
  for (const item of list.querySelectorAll<HTMLElement>(':scope > li')) {
   used += item.getBoundingClientRect().width + (last ? gap : 0);
   if (used > available) break;
   last = item;
  }
  if (last) lastItems.push(last);
  else inline = false;
 }

 middle.classList.toggle('is-inline', inline);
 const variable = (el: HTMLElement, key: string, value: number) => {
  const px = value + 'px';
  if (el.style.getPropertyValue(key) !== px) el.style.setProperty(key, px);
 };
 variable(diagram, '--em-syn-gap', gap);
 variable(middle, '--em-syn-heading-height', height);
 variable(middle, '--em-syn-offset', Math.max(0, offset));
 variable(middle, '--em-syn-reserve', reserve);
 for (const old of middle.querySelectorAll<HTMLElement>('.is-beside-focus')) {
  if (!inline || !lastItems.includes(old)) old.classList.remove('is-beside-focus');
 }
 if (inline) for (const item of lastItems) item.classList.add('is-beside-focus');

 // Batch all line reads before changing the non-interactive pseudo-elements.
 const updates: [HTMLElement, boolean][] = [];
 for (const list of diagram.querySelectorAll('.em-syn-flow')) {
  let previous: number | undefined;
  for (const item of list.querySelectorAll<HTMLElement>(':scope > li')) {
   const top = item.getBoundingClientRect().top;
   if ((top === previous) !== item.classList.contains('is-continuation')) updates.push([item, top === previous]);
   previous = top;
  }
 }
 for (const [item, show] of updates) item.classList.toggle('is-continuation', show);
 return inline;
}
