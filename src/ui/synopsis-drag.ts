/** Keep the gesture inside this diagram. Native HTML dragging can hand the
 * pointer to Obsidian before a relation section receives any dragover. */
export class SynopsisDrag {
 cancel?: () => void;

 bind(handle: HTMLButtonElement, title: string, destinations: () => HTMLElement[], drop: (target: HTMLElement, event: MouseEvent) => void): void {
  handle.draggable = false;
  handle.onpointerdown = start => {
   if (start.button !== 0 || !start.isPrimary) return;
   const panel = handle.closest<HTMLElement>('.em-relations-synopsis');
   if (!panel) return;
   const targets = destinations();
   if (!targets.length) return;
   start.preventDefault();
   start.stopPropagation();
   this.cancel?.();
   const doc = handle.ownerDocument, win = doc.defaultView!;
   const listeners = new AbortController(), options = {signal: listeners.signal, capture: true};
   const id = start.pointerId;
   // Electron can keep dispatching moves to the element under the mouse
   // even after capture. Listen on this document for the gesture's lifetime.
   handle.setPointerCapture(id);
   let active: HTMLElement | undefined, ghost: HTMLElement | undefined, frame: number | undefined;
   let x = start.clientX, y = start.clientY;
   const hit = () => {
    const section = doc.elementFromPoint(x, y)?.closest<HTMLElement>('.em-term-drop');
    return section && targets.includes(section) ? section : undefined;
   };
   const update = () => {
    frame = undefined;
    if (!handle.isConnected) {cancel(); return;}
    const bounds = panel.getBoundingClientRect();
    const speed = x < bounds.left || x > bounds.right ? 0 : y < bounds.top + 24 ? -7 : y > bounds.bottom - 24 ? 7 : 0;
    const before = panel.scrollTop;
    if (speed) panel.scrollTop += speed;
    if (panel.scrollTop !== before) frame = win.requestAnimationFrame(update);
    const next = hit();
    if (active !== next) {
     active?.classList.remove('em-term-drop-active');
     active = next;
     active?.classList.add('em-term-drop-active');
    }
   };
   const cancel = () => {
    listeners.abort();
    if (frame !== undefined) win.cancelAnimationFrame(frame);
    if (handle.hasPointerCapture(id)) handle.releasePointerCapture(id);
    ghost?.remove();
    handle.parentElement?.classList.remove('em-term-dragging');
    for (const target of targets) target.classList.remove('em-term-drop-active', 'em-syn-drop-ready');
    this.cancel = undefined;
   };
   this.cancel = cancel;
   doc.addEventListener('pointermove', event => {
    if (event.pointerId !== id) return;
    x = event.clientX; y = event.clientY;
    if (!ghost) {
     if (Math.hypot(x - start.clientX, y - start.clientY) < 4) return;
     ghost = doc.body.createDiv({cls:'em-syn-drag-label', text:title, attr:{'aria-hidden':'true'}});
     handle.parentElement?.classList.add('em-term-dragging');
     for (const target of targets) target.classList.add('em-syn-drop-ready');
    }
    ghost.style.setProperty('--em-drag-x', x + 'px');
    ghost.style.setProperty('--em-drag-y', y + 'px');
    if (frame === undefined) update();
   }, options);
   doc.addEventListener('pointerup', event => {
    if (event.pointerId !== id) return;
    x = event.clientX; y = event.clientY;
    const target = ghost && hit();
    cancel();
    if (target) drop(target, event);
   }, options);
   handle.addEventListener('lostpointercapture', cancel, options);
   doc.addEventListener('pointercancel', event => {if (event.pointerId === id) cancel();}, options);
   win.addEventListener('blur', cancel, options);
   doc.addEventListener('keydown', event => {
    if (event.key === 'Escape') {event.preventDefault(); event.stopPropagation(); cancel();}
   }, options);
  };
 }
}
