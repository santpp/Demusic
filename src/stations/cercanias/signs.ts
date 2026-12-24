import * as THREE from 'three';
import type { StationCtx } from '../../types';
import { canvasTex } from './tex';
import { type UV, rng } from './geo';
import { codeOf, type Dep, departures, dial, hhmm, idle, list, nameOf, platform, type Row } from '../../world/screens';

/** Official line colours, from the public Cercanías timetable feed. */
export const LINE_COL: Record<string, string> = { 'C-1': '#75b6e0', 'C-2': '#00943d', 'C-3': '#952585', 'C-4': '#2c2a86', 'C-5': '#fecb00', 'C-7': '#e5202a', 'C-8': '#868584', 'C-10': '#bccf00' };
const FONT = '"Helvetica Neue",Helvetica,Arial,sans-serif', INK = '#1d2126', RED = '#d6001c';
type G = CanvasRenderingContext2D;
const R = (x: number, y: number, w: number, h: number): UV => [(x + 1) / 1024, (y + 1) / 1024, (x + w - 1) / 1024, (y + h - 1) / 1024];
export const U = {
  name: R(0, 0, 1024, 150), map: R(0, 152, 1024, 216), exit: R(0, 370, 512, 116), via: Array.from({ length: 16 }, (_, i) => R(512 + (i % 8) * 64, 370 + (i >> 3) * 58, 64, 58)), stop5: R(0, 490, 128, 136), stop10: R(128, 490, 128, 136), lift: R(256, 490, 128, 136), nocross: R(384, 490, 128, 136),
  facade: R(512, 490, 512, 136), poster: R(0, 630, 256, 392), zone: R(256, 630, 256, 392), vend: R(512, 630, 256, 392), tick: R(768, 630, 256, 392),
};
export function roundel(g: G, x: number, y: number, r: number, bg = RED, fg = '#fff') {
  g.fillStyle = bg; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.strokeStyle = fg; g.lineWidth = r * .34; g.lineCap = 'butt'; g.beginPath(); g.arc(x, y, r * .56, .72, Math.PI * 2 - .72); g.stroke();
}
export function badge(g: G, l: string, x: number, y: number, w: number, h: number) {
  g.fillStyle = LINE_COL[l] ?? '#666'; g.beginPath(); g.roundRect(x, y, w, h, h * .22); g.fill(); g.fillStyle = l === 'C-5' || l === 'C-10' ? INK : '#fff'; g.font = `700 ${h * .68}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(l, x + w / 2, y + h * .54, w * .9);
}
function fit(g: G, t: string, size: number, w: number, weight = 700) { let s = size; do g.font = `${weight} ${s}px ${FONT}`; while (g.measureText(t).width > w && (s -= 2) > 10); }
export function signAtlas(c: StationCtx, lines: string[], scale: number) {
  const nm = c.station.name;
  return canvasTex(1024 * scale, 1024 * scale, g => {
    g.scale(scale, scale); g.fillStyle = '#fff'; g.fillRect(0, 0, 1024, 1024); g.textBaseline = 'middle';
    // station name
    roundel(g, 74, 75, 50); g.fillStyle = INK; g.textAlign = 'left'; fit(g, nm, 88, 850); g.fillText(nm, 146, 80); g.fillStyle = RED; g.fillRect(0, 142, 1024, 8);
    // line map
    g.fillStyle = '#fff'; g.fillRect(0, 152, 1024, 216); const col = LINE_COL[c.line] ?? RED, N = c.stationNames, n = N.length, x0 = 66, dx = (1024 - 156) / (n - 1), y = 330;
    badge(g, c.line, 12, 160, 74, 34); g.fillStyle = col; g.fillRect(x0, y - 5, dx * (n - 1), 10);
    N.forEach((s, i) => { const X = x0 + i * dx, here = i === c.index; g.fillStyle = here ? RED : '#fff'; g.strokeStyle = here ? RED : INK; g.lineWidth = 3; g.beginPath(); g.arc(X, y, here ? 10 : 7, 0, 7); g.fill(); g.stroke(); g.save(); g.translate(X, y - 14); g.rotate(-.92); g.fillStyle = here ? RED : INK; g.textAlign = 'left'; g.font = `${here ? 700 : 500} 17px ${FONT}`; g.fillText(s, 0, 0, 176); g.restore(); });
    // way out
    g.fillStyle = '#2b3036'; g.fillRect(0, 370, 512, 116); g.strokeStyle = '#fff'; g.lineWidth = 11; g.beginPath(); g.moveTo(96, 428); g.lineTo(28, 428); g.moveTo(56, 400); g.lineTo(28, 428); g.lineTo(56, 456); g.stroke(); g.fillStyle = '#fff'; g.textAlign = 'left'; g.font = `700 58px ${FONT}`; g.fillText('Salida', 126, 414); g.font = `400 30px ${FONT}`; g.fillStyle = '#c9ced4'; g.fillText('Way out', 128, 460); pict(g, 'stairs', 340, 384, 80); pict(g, 'lift', 424, 384, 80);
    for (let i = 0; i < 16; i++) { const x = 512 + (i % 8) * 64, y = 370 + (i >> 3) * 58; g.fillStyle = '#2b3036'; g.fillRect(x, y, 64, 58); g.fillStyle = '#c9ced4'; g.textAlign = 'center'; g.font = `500 13px ${FONT}`; g.fillText('Vía', x + 32, y + 11); g.fillStyle = '#fff'; g.font = `700 38px ${FONT}`; g.fillText(String(i + 1), x + 32, y + 38, 54); }
    // stopping markers
    for (const [i, t] of [[0, '5'], [1, '10']] as [number, string][]) { const x = i * 128; g.fillStyle = INK; g.fillRect(x, 490, 128, 136); g.fillStyle = '#fff'; g.fillRect(x + 7, 497, 114, 122); g.fillStyle = INK; g.textAlign = 'center'; g.font = `700 78px ${FONT}`; g.fillText(t, x + 64, 548); g.font = `700 22px ${FONT}`; g.fillText('COCHES', x + 64, 603, 104); }
    pict(g, 'lift', 256, 490, 128, 136); g.fillStyle = '#fff'; g.fillRect(384, 490, 128, 136); g.strokeStyle = RED; g.lineWidth = 11; g.beginPath(); g.arc(448, 546, 44, 0, 7); g.moveTo(418, 516); g.lineTo(478, 576); g.stroke(); g.fillStyle = INK; g.beginPath(); g.arc(448, 520, 7, 0, 7); g.fill(); g.fillRect(442, 529, 12, 26); g.fillRect(436, 554, 7, 22); g.fillRect(453, 554, 7, 22); g.font = `700 13px ${FONT}`; g.fillText('PROHIBIDO EL PASO', 448, 612, 118);
    // facade sign
    g.fillStyle = '#fff'; g.fillRect(512, 490, 512, 136); roundel(g, 572, 558, 46); g.fillStyle = RED; g.textAlign = 'left'; g.font = `700 34px ${FONT}`; g.fillText('Cercanías', 634, 526); g.fillStyle = INK; fit(g, nm, 44, 372); g.fillText(nm, 634, 576);
    // timetable and zone posters
    const r = rng(c.index * 7 + 1); for (let k = 0; k < 2; k++) { const x = k * 256; g.fillStyle = '#fbfbf9'; g.fillRect(x, 630, 256, 392); g.fillStyle = k ? '#2b3036' : RED; g.fillRect(x, 630, 256, 48); g.fillStyle = '#fff'; g.textAlign = 'left'; g.font = `700 24px ${FONT}`; g.fillText(k ? 'Plano de la red' : 'Horarios', x + 14, 656); }
    lines.slice(0, 6).forEach((l, i) => badge(g, l, 12 + (i % 4) * 60, 688 + (i >> 2) * 28, 52, 22)); g.fillStyle = '#555'; for (let j = 0; j < 22; j++) for (let i = 0; i < 6; i++) { g.globalAlpha = .4 + r() * .5; g.fillRect(14 + i * 39, 752 + j * 12, 28, 5); } g.globalAlpha = 1;
    g.lineWidth = 6; g.lineJoin = 'round'; Object.values(LINE_COL).forEach((cl, i) => { g.strokeStyle = cl; g.beginPath(); let px = 270 + r() * 60, py = 720 + i * 34; g.moveTo(px, py); for (let k = 0; k < 4; k++) { px += 30 + r() * 26; if (k % 2) py += (r() - .5) * 110; g.lineTo(px, Math.min(1005, Math.max(694, py))); } g.stroke(); });
    // vending machine front
    g.fillStyle = '#20262c'; g.fillRect(512, 630, 256, 392); g.fillStyle = '#e9eef0'; g.fillRect(524, 646, 176, 300); const pc = ['#c0392b', '#2e86c1', '#f1c40f', '#27ae60', '#e67e22', '#ecf0f1', '#8e44ad']; for (let j = 0; j < 6; j++) { for (let i = 0; i < 7; i++) { g.fillStyle = pc[(r() * 7) | 0]; g.beginPath(); g.roundRect(530 + i * 24, 652 + j * 49, 17, 36, 4); g.fill(); } g.fillStyle = '#8b9499'; g.fillRect(524, 690 + j * 49, 176, 5); } g.fillStyle = '#0b0e10'; g.fillRect(530, 960, 164, 44); g.fillStyle = '#7fd1ff'; g.fillRect(714, 690, 40, 26); g.fillStyle = '#99a3a8'; for (let j = 0; j < 4; j++) for (let i = 0; i < 3; i++) g.fillRect(714 + i * 14, 728 + j * 14, 10, 10); g.fillRect(714, 800, 40, 8);
    // ticket machine front
    g.fillStyle = '#b9c0c5'; g.fillRect(768, 630, 256, 392); g.fillStyle = RED; g.fillRect(768, 630, 256, 58); roundel(g, 800, 659, 20, '#fff', RED); g.fillStyle = '#fff'; g.textAlign = 'left'; g.font = `700 24px ${FONT}`; g.fillText('Billetes', 832, 661); g.fillStyle = '#12304a'; g.fillRect(792, 706, 208, 130); g.fillStyle = '#e8f2fa'; for (let j = 0; j < 3; j++) for (let i = 0; i < 2; i++) g.fillRect(802 + i * 98, 716 + j * 38, 90, 30); g.fillStyle = '#4a5358'; g.fillRect(792, 856, 90, 60); g.fillRect(902, 856, 98, 26); g.fillStyle = '#20262c'; g.fillRect(810, 940, 172, 46);
  }, { repeat: false, aniso: 8 });
}
function pict(g: G, k: 'lift' | 'stairs', x: number, y: number, s: number, h = s) {
  g.fillStyle = '#1f5fa8'; g.fillRect(x, y, s, h); const q = s / 80; g.save(); g.translate(x, y + (h - s) / 2); g.scale(q, q); g.fillStyle = '#fff'; g.strokeStyle = '#fff'; g.lineWidth = 5;
  if (k === 'stairs') { g.beginPath(); g.moveTo(10, 66); for (let i = 0; i < 4; i++) { g.lineTo(10 + i * 14 + 6, 66 - i * 13); g.lineTo(10 + i * 14 + 6, 53 - i * 13); } g.lineTo(70, 14); g.stroke(); }
  else { g.strokeRect(14, 24, 52, 46); for (const X of [28, 40, 52]) { g.beginPath(); g.arc(X, 36, 4.5, 0, 7); g.fill(); g.fillRect(X - 5, 42, 10, 22); } g.beginPath(); g.moveTo(30, 16); g.lineTo(37, 6); g.lineTo(44, 16); g.fill(); g.beginPath(); g.moveTo(46, 7); g.lineTo(60, 7); g.lineTo(53, 17); g.fill(); }
  g.restore();
}
/** Station monitors on one canvas: own platform, three other platforms, departures list and clock. */
const LC = (x: number, y: number, w: number, h: number): UV => [(x + 1) / 1024, (y + 1) / 1024, (x + w - 1) / 1024, (y + h - 1) / 1024];
export const LU = { board: [LC(0, 0, 512, 288), LC(512, 0, 512, 288), LC(0, 288, 512, 288), LC(512, 288, 512, 288)], list: LC(0, 576, 322, 448), clock: LC(330, 576, 200, 200) };
export class Board {
  readonly tex: THREE.CanvasTexture; private g!: G; private last = ''; private static now = '08:30'; private code: string; private all: Dep[];
  constructor(private c: StationCtx, k: number, private mine: string) { this.code = codeOf(c.route, c.index); this.all = departures(this.code); this.tex = canvasTex(1024 * k, 1024 * k, g => { g.scale(k, k); this.g = g; }, { repeat: false, aniso: 16 }); this.set(Board.now, ''); }
  set(clock: string, eta: string) {
    const k = clock + '|' + eta; if (k === this.last) return; this.last = k; Board.now = clock; const g = this.g, c = this.c, [h, m] = clock.split(':').map(Number), now = h * 60 + m, C = Array.from({ length: c.count }, (_, i) => codeOf(c.route, i)), end = C[c.count - 1], line = c.line.replace('-', ''), until = (d: Dep) => (d.min - now + 1440) % 1440, when = (d: Dep) => { const w = until(d); return w <= 15 ? `${w} min` : hhmm(d.min); }, pr = 'CERCANIAS';
    // the driver's own train; other trains come from the timetable
    const next = C[c.index + 1], prev = C[c.index - 1], own = this.all.find(d => d.line === line && d.stops[0][1] === next), due = c.due?.(c.index) ?? 0, here = eta && eta !== '--' && c.index < c.count - 1;
    if (here) platform(g, 0, 0, 512, 288, { when: eta === 'Entra' ? '0 min' : eta, line, dest: end, product: pr, num: own?.num ?? '', stops: C.slice(c.index + 1).map((x, i): [string, string] => [hhmm((c.due?.(c.index + 1 + i) ?? 0) / 60), x]) }); else idle(g, 0, 0, 512, 288, clock);
    const soon = this.all.filter(d => until(d) < 90).sort((a, b) => until(a) - until(b)), seen = new Set([next]), pick: Dep[] = []; const back = soon.find(d => d.stops[0][1] === prev); if (back) { pick.push(back); seen.add(prev); } for (const d of soon) if (pick.length < 3 && !seen.has(d.stops[0][1])) { seen.add(d.stops[0][1]); pick.push(d); }
    for (let i = 0; i < 3; i++) { const d = pick[i], x = i % 2 ? 0 : 512, y = i ? 288 : 0; if (d) platform(g, x, y, 512, 288, { when: when(d), line: d.line, dest: d.dest, product: pr, num: d.num, stops: d.stops.map(([t, s]): [string, string] => [hhmm(t), s]) }); else idle(g, x, y, 512, 288, clock); }
    const rows: Row[] = soon.filter(d => !(here && d.line === line && d.stops[0][1] === next && Math.abs(until(d) - (due / 60 - now)) < 4)).map(d => ({ when: when(d), line: d.line, dest: d.dest, via: d.stops.slice(0, -1).map(s => s[1]), product: pr, num: d.num, plat: until(d) < 12 ? d.plat : '', at: until(d) })).concat(here ? [{ when: eta === 'Entra' ? '0 min' : eta, line, dest: end, via: C.slice(c.index + 1, -1), product: pr, num: own?.num ?? '', plat: this.mine, at: Math.max(0, due / 60 - now) }] : []).sort((a, b) => a.at - b.at);
    list(g, 0, 576, 322, 448, 1500, ['Estación de', nameOf(this.code) || c.station.name], clock, rows); dial(g, 330, 576, 200, clock); this.tex.needsUpdate = true;
  }
}
