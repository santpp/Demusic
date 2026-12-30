import { loadPhotos } from './photo';
// Adif's station monitors: platform screen, departures list and idle clock, drawn as on the real ones.
// Typeface and logos are optional files kept outside the repository (public/private/brand); without them plain lettering is used.
import { loadJson } from './load';

type G = CanvasRenderingContext2D;
interface Boards { names: Record<string, string[]>; routes: Record<string, string[]>; plat: Record<string, Record<string, string>>; pats: [string, string[], number[]][]; trips: [number, number, string][] }
export interface Dep { min: number; line: string; dest: string; stops: [number, string][]; num: string; plat: string }

const NAVY = '#102341', NAVY2 = '#1A3254', MINT = '#BFEFD5', GREEN = '#5FE0AF', RED = '#f5333f';
const LINES = ['C01', 'C02', 'C03', 'C04', 'C05', 'C07', 'C08', 'C09', 'C10', 'C4A', 'C4B', 'C8A', 'C8B'], PRODUCTS = ['CERCANIAS', 'AVE', 'AVANT', 'AVLO', 'ICITY', 'IRYO', 'OUIGO'];
const COL: Record<string, string> = { C1: '#75b6e0', C2: '#00943d', C3: '#952585', C4: '#2c2a86', C5: '#fecb00', C7: '#e5202a', C8: '#868584', C9: '#f08a1d', C10: '#bccf00' };
const img = new Map<string, HTMLImageElement>(); let data: Boards | null = null, once: Promise<void> | null = null, FF = 'Arial,sans-serif';
const lists = new Map<string, Dep[]>();
export const brandImage = (n: string) => img.get(n);
export const F = (w: 300 | 500 | 700, px: number) => `${w} ${px}px ${FF}`;

export const face = () => FF;

export function loadScreens() {
  return once ??= (async () => {
    const base = `${import.meta.env.BASE_URL}private/brand/`;
    const pic = async (n: string, f: string) => { try { const i = new Image(); i.src = base + f; await i.decode(); img.set(n, i); } catch { /* optional file */ } };
    const font = async (w: string, f: string) => { try { const x = new FontFace('AdifHauss', `url(${base}${f})`, { weight: w }); await x.load(); document.fonts.add(x); FF = 'AdifHauss,Arial,sans-serif'; } catch { /* optional file */ } };
    const all = Promise.all([loadPhotos(), loadJson<Boards>('boards.json').then(d => { data = d; }, () => {}), font('300', 'AdifHauss-Light.woff2'), font('500', 'AdifHauss-Medium.woff2'), font('700', 'AdifHauss-Bold.woff2'), pic('adif', 'adifsumma.svg'), pic('cerc', 'cercanias-mask.webp'), pic('signs', 'signs.webp'), pic('ads', 'ads.webp'), pic('adsm', 'adsm.webp'), ...LINES.map(l => pic(l, `${l}CERMAD.svg`)), ...PRODUCTS.map(p => pic(p, `${p}.png`))]);
    await Promise.race([all, new Promise(r => setTimeout(r, 8000))]);
  })();
}
export const codeOf = (route: string, i: number) => data?.routes[route]?.[i] ?? '';
export const nameOf = (code: string) => data?.names[code]?.[0] ?? code;
export const platOf = (code: string, line: string, next: string) => data?.plat[code]?.[line + next] ?? '';
/** Every timetabled departure from a station. */
export function departures(code: string): Dep[] {
  let l = lists.get(code); if (l) return l; l = []; if (data) for (const [t0, p, num] of data.trips) { const [line, cs, off] = data.pats[p], i = cs.indexOf(code); if (i < 0 || i === cs.length - 1) continue; l.push({ min: t0 + off[i], line, dest: cs[cs.length - 1], stops: cs.slice(i + 1).map((c, k): [number, string] => [t0 + off[i + 1 + k], c]), num, plat: platOf(code, line, cs[i + 1]) }); }
  l.sort((a, b) => a.min - b.min); lists.set(code, l); return l;
}
export const hhmm = (m: number) => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(Math.floor(m) % 60).padStart(2, '0')}`;

/** Longest of Adif's own short forms that fits, squeezed only if even the shortest does not. */
function name(g: G, code: string, x: number, y: number, w: number) { const N = data?.names[code] ?? [code], t = N.find(n => g.measureText(n).width <= w) ?? N[N.length - 1]; g.fillText(t, x, y, w); }
const tints = new Map<string, HTMLCanvasElement>();
export function adifLogo(g: G, x: number, y: number, h: number, col = '#fff') {
  const i = img.get('adif'); if (!i) { g.fillStyle = col; g.font = F(700, h); g.textAlign = 'left'; g.fillText('adif', x, y + h * .85); return h * 2; } const w = h * i.width / i.height;
  let c = tints.get(col); if (!c) { c = document.createElement('canvas'); c.height = 256; c.width = Math.round(256 * i.width / i.height); const k = c.getContext('2d')!; k.drawImage(i, 0, 0, c.width, 256); k.globalCompositeOperation = 'source-in'; k.fillStyle = col; k.fillRect(0, 0, c.width, 256); tints.set(col, c); } g.drawImage(c, x, y, w, h); return w;
}
export const CERC_RED = '#f4323f';
/** The Cercanías emblem and wordmark from the real artwork, recoloured. `glyph` is what is cut out of the white shapes: ring and letters. */
function stencil(glyph: boolean, col: string) {
  const k = `cerc${+glyph}${col}`; let c = tints.get(k); if (c) return c; const i = img.get('cerc')!; c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d', { willReadFrequently: true })!; g.drawImage(i, 0, 0); const d = g.getImageData(0, 0, c.width, c.height), n = parseInt(col.slice(1), 16);
  for (let q = 0; q < d.data.length; q += 4) { const m = d.data[q]; d.data[q] = n >> 16; d.data[q + 1] = n >> 8 & 255; d.data[q + 2] = n & 255; d.data[q + 3] = glyph ? 255 - m : m; } g.putImageData(d, 0, 0); tints.set(k, c); return c;
}
// Position of the disc and of the whole mark in the 2120 x 640 artwork.
const DISC = { x: 340.5, y: 322.5, r: 156.5 }, MARK = { x: 184, y: 166, w: 1758, h: 313 };
/** Emblem alone: a disc of `bg` with the ring in `fg`. */
export function emblem(g: G, x: number, y: number, r: number, bg = CERC_RED, fg = '#ffffff') {
  g.save(); g.fillStyle = bg; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); if (img.has('cerc')) { const D = DISC.r * .97; g.clip(); g.drawImage(stencil(true, fg), DISC.x - D, DISC.y - D, D * 2, D * 2, x - r * .97, y - r * .97, r * 1.94, r * 1.94); } else { g.strokeStyle = fg; g.lineWidth = r * .34; g.beginPath(); g.arc(x, y, r * .5, -Math.PI / 2, Math.PI); g.stroke(); } g.restore();
}
/** Emblem and name, `h` tall, in `fg` over a `bg` field; returns the width. */
export function cercLogo(g: G, x: number, y: number, h: number, fg = '#ffffff', bg = CERC_RED) {
  const w = h * MARK.w / MARK.h; if (img.has('cerc')) { g.drawImage(stencil(false, fg), MARK.x, MARK.y, MARK.w, MARK.h, x, y, w, h); return w; } emblem(g, x + h / 2, y + h / 2, h / 2, fg, bg); g.fillStyle = fg; g.beginPath(); g.roundRect(x + h, y, w - h, h, h / 2); g.fill(); g.fillStyle = bg; g.font = F(700, h * .62); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('cercanías', x + h + (w - h) / 2, y + h * .52, w - h * 1.6); return w;
}
/** Line badge; returns its width. */
export function pill(g: G, line: string, x: number, y: number, h: number) {
  const n = line.slice(1).toUpperCase(), i = img.get('C' + (/^\d+$/.test(n) ? n.padStart(2, '0') : n)); if (i) { const w = h * i.width / i.height; g.drawImage(i, x, y, w, h); return w; }
  const w = h * 1.85; g.fillStyle = COL[line.replace(/[a-z]/g, '')] ?? '#666'; g.beginPath(); g.roundRect(x, y, w, h, h / 2); g.fill(); g.fillStyle = line === 'C5' || line === 'C10' ? '#4b5354' : '#fff'; g.font = F(700, h * .74); g.textAlign = 'center'; g.fillText(line[0] === 'R' ? 'R' : `C-${line.slice(1)}`, x + w / 2, y + h * .77); return w;
}
export function product(g: G, p: string, x: number, y: number, h: number) { const w = h * 265 / 80, i = img.get(p); g.save(); g.beginPath(); g.roundRect(x, y, w, h, h * .1); if (i) { g.clip(); g.drawImage(i, x, y, w, h); } else { g.fillStyle = p === 'CERCANIAS' ? RED : '#f1efe9'; g.fill(); g.fillStyle = p === 'CERCANIAS' ? '#fff' : NAVY; g.font = F(700, h * .5); g.textAlign = 'center'; g.fillText(p.toLowerCase(), x + w / 2, y + h * .67, w * .9); } g.restore(); return w; }
function cell(g: G, x: number, y: number, w: number, h: number, W: number, H: number, f: () => void) { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); g.scale(w / W, h / H); g.textBaseline = 'alphabetic'; f(); g.restore(); }

/** Shown when nothing is due: logo and time. */
export function idle(g: G, x: number, y: number, w: number, h: number, clock: string) {
  cell(g, x, y, w, h, 960, 540, () => { g.fillStyle = NAVY; g.fillRect(0, 0, 960, 540); const i = img.get('adif'), lw = i ? 152 * i.width / i.height : 300; adifLogo(g, 480 - lw / 2, 86, 152); g.fillStyle = '#fff'; g.font = F(500, 146); g.textAlign = 'center'; g.fillText(clock, 480, 432); });
}
export interface Next { when: string; line?: string; dest: string; product: string; num: string; stops: [string, string][] }
/** Platform screen, 960 × 540: the next train and where it calls. Destination and stops are station codes or plain names. */
export function platform(g: G, x: number, y: number, w: number, h: number, t: Next) {
  cell(g, x, y, w, h, 960, 540, () => {
    g.fillStyle = NAVY; g.fillRect(0, 0, 960, 540); g.fillStyle = '#fff'; g.textAlign = 'left'; g.font = F(500, 58); g.fillText(t.when, 16, 53, 560);
    product(g, t.product, 678, 4, 50); g.fillStyle = '#fff'; g.font = F(500, 32); g.textAlign = 'right'; g.fillText(t.num, 946, 40, 92); g.textAlign = 'left';
    const px = t.line ? 14 + pill(g, t.line, 14, 61, 63) + 16 : 16; g.fillStyle = '#fff'; g.font = F(500, 72); name(g, t.dest, px, 118, 945 - px);
    const n = t.stops.length, S = n > 4 ? [t.stops[0], t.stops[1], t.stops[2], t.stops[n - 1]] : t.stops, m = S.length; if (!m) return; const Y = (i: number) => m === 1 ? 340 : 196 + i * (278 / (m - 1));
    g.fillRect(160, 135, 8, Y(m - 1) - 135); S.forEach(([a, c], i) => { const v = Y(i); if (n > 4 && i === 2) { g.fillStyle = NAVY; for (let k = 0; k < 3; k++) g.fillRect(158, v + 28 + k * 17, 12, 8); g.fillStyle = '#fff'; } g.beginPath(); g.arc(164, v, 14, 0, 7); g.fill(); g.font = F(500, 38); g.fillText(a, 21, v + 13, 120); g.font = F(500, 42); name(g, c, 204, v + 14, 735); });
  });
}
export interface Row { when: string; line?: string; dest: string; via: string[]; product: string; num: string; plat: string }
/** Departures list, 1080 wide; H sets how many 75 px rows fit. */
export function list(g: G, x: number, y: number, w: number, h: number, H: number, station: [string, string], clock: string, rows: Row[], o: { arrivals?: boolean } = {}) {
  const bg = o.arrivals ? [MINT, '#ACDAC6'] : [NAVY, NAVY2], ink = o.arrivals ? NAVY : '#fff', hb = o.arrivals ? NAVY : MINT, hi = o.arrivals ? '#fff' : NAVY;
  cell(g, x, y, w, h, 1080, H, () => {
    g.fillStyle = bg[0]; g.fillRect(0, 0, 1080, H); g.fillStyle = hb; g.fillRect(0, 0, 1080, 75); adifLogo(g, 14, 18, 38, hi); g.fillStyle = hi; g.textAlign = 'left'; g.font = F(700, 47); g.fillText(o.arrivals ? 'Llegadas' : 'Salidas', 146, 51); const tw = g.measureText(o.arrivals ? 'Llegadas' : 'Salidas').width + 158; g.font = F(500, 24); g.fillText(station[0], tw, 28, 520); g.font = F(700, 24); g.fillText(station[1], tw, 57, 520);
    g.font = F(500, 50); g.textAlign = 'right'; g.fillText(clock, 1062, 44); g.font = F(700, 19); g.textAlign = 'center'; g.fillText('Vía', 1024, 69);
    for (let i = 0; 75 + i * 75 < H; i++) { const v = 75 + i * 75, r = rows[i]; g.fillStyle = bg[i % 2]; g.fillRect(0, v, 1080, 75); if (!r) continue; g.fillStyle = ink; g.textAlign = 'left'; g.font = F(500, 38); g.fillText(r.when, 21, v + 38, 112); const px = r.line ? 146 + pill(g, r.line, 146, v + 7, 33) + 8 : 146; g.fillStyle = ink; g.font = F(500, 38); name(g, r.dest, px, v + 38, 738 - px); g.font = F(500, 22); let s = ''; for (const c of r.via) { const q = s + (s ? ' · ' : '') + nameOf(c); if (g.measureText(q).width > 594) break; s = q; } g.fillText(s, 146, v + 66); product(g, r.product, 750, v + 4, 38); g.fillStyle = ink; g.font = F(500, 22); g.fillText(r.num, 889, v + 30, 74); g.font = F(700, 38); g.textAlign = 'center'; g.fillText(r.plat, 1024, v + 38, 60); }
  });
}
/** Station clock with bar markers. */
export function dial(g: G, x: number, y: number, s: number, clock: string) {
  cell(g, x, y, s, s, 200, 200, () => { g.fillStyle = '#c9cdd0'; g.fillRect(0, 0, 200, 200); g.translate(100, 100); g.fillStyle = '#fbfcfc'; g.beginPath(); g.arc(0, 0, 94, 0, 7); g.fill(); adifLogo(g, -19, -52, 11.5, '#14171a'); g.fillStyle = '#14171a'; for (let i = 0; i < 60; i++) { g.save(); g.rotate(i * Math.PI / 30); if (i % 5) g.fillRect(-1, -88, 2, 6); else g.fillRect(-3.2, -88, 6.4, 21); g.restore(); } const [h, m] = clock.split(':').map(Number); for (const [a, l, w] of [[(h % 12 + m / 60) / 12, 54, 9], [m / 60, 82, 6.5]]) { g.save(); g.rotate(a * Math.PI * 2); g.fillRect(-w / 2, -l, w, l + 16); g.restore(); } g.fillStyle = '#c8102e'; g.beginPath(); g.arc(0, 0, 5, 0, 7); g.fill(); });
}
/** Dark platform-number plate used on the high-speed side. */
export function viaPlate(g: G, x: number, y: number, w: number, h: number, n: string) { cell(g, x, y, w, h, 200, 200, () => { g.fillStyle = '#2d3032'; g.fillRect(0, 0, 200, 200); g.fillStyle = '#f3f4f2'; g.textAlign = 'left'; g.font = F(500, 30); g.fillText('Vía', 16, 38); g.textAlign = 'center'; g.font = F(500, 160); g.fillText(n, 100, 178, 180); }); }
