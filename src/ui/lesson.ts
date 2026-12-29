// First journey, step by step: each step names one control, marks it in orange and waits until it has been used.
import type { Game } from '../game';
import type { CabAction } from '../types';

export interface Step { text: () => string; /** Control to mark. */ at?: CabAction | 'power' | 'brake' | 'doors'; done: () => boolean; /** Used already, the effect takes a while: no mark. */ wait?: () => boolean; /** Where to look from. */ desk?: boolean; /** Seconds it must have been shown. */ min?: number }

export function steps(g: Game): Step[] {
  const s = g.sim, y = s.sys, side = () => (s.stopNow?.side ?? -1) < 0 ? 'left' : 'right', first = s.next, kmh = () => s.v * 3.6;
  const top = () => Math.min(60, s.limit - 5), started = () => s.next > first;
  return [
    { text: () => 'The train is asleep. Switch the battery on', at: 'battery', desk: true, done: () => y.battery },
    { text: () => (y.panto ? 'The pantograph is rising to the wire' : 'Raise the pantograph'), at: 'panto', desk: true, wait: () => y.panto, done: () => y.pantoUp > .98 },
    { text: () => 'Close the main breaker to feed the train', at: 'breaker', desk: true, done: () => y.breaker },
    { text: () => (y.compressor ? `Filling the brakes with air, ${y.mainRes.toFixed(1)} of 5 bar` : 'Switch the compressor on'), at: 'compressor', desk: true, wait: () => y.compressor, done: () => y.compressor && y.mainRes >= 5 },
    { text: () => `Switch ${g.route.metro ? 'ATP' : 'ASFA'} on. It watches the signals with you`, at: 'asfa', desk: true, done: () => y.asfa },
    { text: () => 'Turn the headlights on', at: 'lights', desk: true, done: () => y.head > 0 },
    { text: () => 'Turn the tail lights on', at: 'tail', desk: true, done: () => y.tail },
    { text: () => 'Light the passenger area', at: 'saloon', desk: true, done: () => y.saloon > 0 },
    { text: () => (y.reverser < 0 ? 'That is reverse. Tap until it says forward' : 'Choose the direction: forward'), at: 'reverser', desk: true, done: () => y.reverser === 1 },
    { text: () => `Open the doors on the ${side()}, by the platform`, at: 'doors', done: () => Math.max(...s.doors) > .9 || started() },
    { text: () => (s.ready ? 'Everyone is on. Close the doors' : 'Wait until everyone is on'), at: 'doors', wait: () => !s.ready, done: () => started() && s.doorsClosed },
    { text: () => 'Release the parking brake', at: 'parking', desk: true, done: () => !y.parking },
    { text: () => `Hold Accelerate until ${Math.round(top())} km/h`, at: 'power', done: () => kmh() >= top() - 1 },
    { text: () => 'Let go. The train rolls on by itself', min: 4, done: () => !s.pedal },
    { text: () => 'Below you see the next signal and how far it is, the speed limit in the red circle, and the guide speed. Stay under both', min: 9, done: () => true },
    { text: () => 'When a signal rings, tap Acknowledge signal. Go on to the station, keeping to the guide speed', done: () => s.distance < Math.max(260, s.brakingDistance() + s.v * 9) },
    { text: () => 'Hold Brake when it says so. The arrow shows where you will stop: keep it in the green', at: 'brake', done: () => s.v < .05 && Math.abs(s.distance) < 8 },
    { text: () => `${Math.abs(s.distance) < 1 ? 'A perfect stop' : `Stopped ${Math.abs(s.distance).toFixed(1)} m from the mark`}. Open the doors on the ${side()}`, at: 'doors', done: () => Math.max(...s.doors) > .9 },
    { text: () => 'You can drive it now. The rest of the line is yours', min: 6, done: () => true },
  ];
}

/** Card with the present step, and the orange mark over its control. */
export function lesson(g: Game, el: { card: HTMLElement; text: HTMLElement; count: HTMLElement; ring: HTMLElement; tile: (a: CabAction) => HTMLElement | undefined; power: HTMLElement; brake: HTMLElement; doors: HTMLElement; panel: (open: boolean) => void; panelOpen: () => boolean; said: () => void }) {
  const list = steps(g); let i = -1, t = 0, marked: HTMLElement[] = [], live = true; const n = list.length;
  const clear = () => { for (const m of marked) m.classList.remove('teach'); marked = []; };
  const go = (k: number) => {
    clear(); i = k; t = 0; if (i >= n) { live = false; el.card.hidden = el.ring.hidden = true; g.focus = null; if (g.seat === 1) g.setView(0); return; }
    const s = list[i]; el.count.textContent = `${i + 1} of ${n}`; el.text.textContent = s.text(); const e = s.at === 'power' ? el.power : s.at === 'brake' ? el.brake : s.at === 'doors' ? el.doors : s.at ? el.tile(s.at) : undefined; if (e) { e.classList.add('teach'); marked.push(e); }
    g.focus = s.desk ? (s.at as CabAction) : null; if (g.cam === 0) g.setView(s.desk ? 1 : 0); if (!s.desk) el.panel(false);
  };
  go(0); el.card.hidden = false;
  return {
    stop() { go(n); }, get live() { return live; },
    /** Every frame: the mark follows its control as the view moves. */
    frame() { if (!live) return; const s = list[i], off = !!s.wait?.(); for (const m of marked) m.classList.toggle('teach', !off); const a = !off && s.at && !['power', 'brake', 'doors'].includes(s.at) && !el.panelOpen() ? g.spotAt(s.at as CabAction) : null; el.ring.hidden = !a; if (a) { el.ring.style.transform = `translate(${(a[0] - a[2]).toFixed(1)}px,${(a[1] - a[2]).toFixed(1)}px)`; el.ring.style.width = el.ring.style.height = `${(a[2] * 2).toFixed(1)}px`; } },
    tick(dt: number) { if (!live) return; t += dt; const s = list[i], w = s.text(); if (el.text.textContent !== w) el.text.textContent = w; if (t > (s.min ?? .4) && s.done()) { if (i < n - 1) el.said(); go(i + 1); } },
  };
}
