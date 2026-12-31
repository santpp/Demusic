// Buttons for several fingers at once. Browsers only send `click` for the first finger on the screen, so buttons listen to each pointer instead.

/** Ends every listener of the journey on the window when the next one begins. */
let life = new AbortController();
export const during = () => ({ signal: life.signal }), over = () => { life.abort(); life = new AbortController(); };
/** Act when a finger lifts on (or close to) the button, whatever the other fingers do. Keyboard and assistive clicks still work. */
export function tap(e: HTMLElement, f: () => void, slop = 22) {
  let id = -1, did = -1e9; const go = () => { if (!(e as HTMLButtonElement).disabled) f(); }, off = () => { id = -1; e.classList.remove('dn'); };
  e.addEventListener('pointerdown', p => { if (p.button || id >= 0) return; id = p.pointerId; e.classList.add('dn'); });
  e.addEventListener('pointerup', p => { if (p.pointerId !== id) return; off(); const r = e.getBoundingClientRect(); if (p.clientX < r.left - slop || p.clientX > r.right + slop || p.clientY < r.top - slop || p.clientY > r.bottom + slop) return; did = performance.now(); go(); });
  e.addEventListener('pointercancel', p => { if (p.pointerId === id) off(); });
  e.addEventListener('click', () => { if (performance.now() - did > 700) go(); }); return e;
}
/** Milliseconds from the finger to the picture that shows it, as far as a page can tell; the last touch, and when it was. */
export const lag = { ms: 0, at: -1e9 };
/** Act while at least one finger is down. A finger that slides off keeps hold until it lifts. */
export function hold(e: HTMLElement, f: (on: boolean) => void) {
  const ids = new Set<number>(), off = (p: PointerEvent) => { if (ids.delete(p.pointerId) && !ids.size) { lag.at = performance.now(); f(false); } };
  e.addEventListener('pointerdown', p => { if (p.button) return; p.preventDefault(); try { e.setPointerCapture(p.pointerId); } catch { /* already lifted */ } ids.add(p.pointerId); if (ids.size === 1) f(true); const at = p.timeStamp; lag.at = performance.now(); requestAnimationFrame(() => setTimeout(() => { lag.ms = performance.now() - at; })); });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) e.addEventListener(n, off); addEventListener('pointerup', off, during()); addEventListener('pointercancel', off, during());
  e.addEventListener('contextmenu', p => p.preventDefault()); return () => { if (ids.size) { ids.clear(); f(false); } };
}
/** Keep the browser's own gestures (pinch, double-tap zoom, text selection, back swipe) off the controls. */
export function calm() {
  const stop = (e: Event) => { if (e.cancelable && !(e.target as HTMLElement).closest?.('.panel,dialog,.menu')) e.preventDefault(); }; document.addEventListener('touchmove', stop, { passive: false, ...during() }); document.addEventListener('touchstart', stop, { passive: false, ...during() });
  for (const n of ['gesturestart', 'gesturechange', 'dblclick', 'contextmenu', 'selectstart']) document.addEventListener(n, stop, { passive: false, ...during() });
}
