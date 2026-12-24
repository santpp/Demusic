import * as THREE from 'three';
export function canvas(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, o: { repeat?: boolean; linear?: boolean; aniso?: number } = {}) {
  const e = document.createElement('canvas'); e.width = w; e.height = h; draw(e.getContext('2d')!);
  const t = new THREE.CanvasTexture(e); if (o.repeat !== false) t.wrapS = t.wrapT = THREE.RepeatWrapping; if (!o.linear) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = o.aniso ?? 16; return t;
}
export function rng(seed: number) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function speckle(c: CanvasRenderingContext2D, w: number, h: number, n: number, cols: string[], a: number, b: number, r: () => number) { for (let i = 0; i < n; i++) { c.fillStyle = cols[(r() * cols.length) | 0]; const s = a + r() * (b - a); c.beginPath(); c.ellipse(r() * w, r() * h, s, s * (.6 + r() * .4), r() * 3, 0, 7); c.fill(); } }

/** Normal map from the brightness of a drawn texture (tiles seamlessly). */
export function normalFrom(t: THREE.Texture, k = 2) {
  const src = t.image as HTMLCanvasElement, w = src.width, h = src.height, d = src.getContext('2d')!.getImageData(0, 0, w, h).data, L = new Float32Array(w * h); for (let i = 0; i < w * h; i++) L[i] = (d[i * 4] + d[i * 4 + 1] + d[i * 4 + 2]) / 765;
  return canvas(w, h, c => { const o = c.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x, dx = (L[y * w + (x + 1) % w] - L[y * w + (x + w - 1) % w]) * k, dy = (L[((y + 1) % h) * w + x] - L[((y + h - 1) % h) * w + x]) * k, n = 1 / Math.hypot(dx, dy, 1); o.data[i * 4] = (-dx * n * .5 + .5) * 255; o.data[i * 4 + 1] = (dy * n * .5 + .5) * 255; o.data[i * 4 + 2] = (n * .5 + .5) * 255; o.data[i * 4 + 3] = 255; } c.putImageData(o, 0, 0); }, { linear: true });
}
/** Sprays of leaves with transparent gaps, for crossed foliage cards. */
export const foliageTex = (pine: boolean) => canvas(512, 512, c => {
  const r = rng(pine ? 81 : 80), cols = pine ? [[62, 88, 36], [82, 108, 44], [104, 128, 58], [46, 66, 30]] : [[84, 118, 38], [112, 144, 50], [142, 166, 68], [62, 90, 32]]; c.clearRect(0, 0, 512, 512);
  c.strokeStyle = '#4d4034'; for (let i = 0; i < 16; i++) { c.lineWidth = 2 + r() * 3; c.beginPath(); c.moveTo(256, 300); const a = r() * 6.3, l = 90 + r() * 110; c.quadraticCurveTo(256 + Math.cos(a) * l * .5, 270 + Math.sin(a) * l * .3, 256 + Math.cos(a) * l, 256 + Math.sin(a) * l); c.stroke(); }
  for (let i = 0; i < (pine ? 3600 : 2600); i++) { const a = r() * 6.283, q = Math.sqrt(r()) * (200 + 46 * Math.sin(a * 5 + 1) + 20 * Math.sin(a * 11)), x = 256 + Math.cos(a) * q, y = 256 + Math.sin(a) * q, b = cols[(r() * 4) | 0], k = .62 + .6 * (1 - y / 512) + r() * .14; c.fillStyle = `rgb(${b[0] * k},${b[1] * k},${b[2] * k})`; c.save(); c.translate(x, y); c.rotate(r() * 6.3); c.beginPath(); if (pine) c.rect(-9, -1, 18, 2); else c.ellipse(0, 0, 7.5, 3.8, 0, 0, 7); c.fill(); c.restore(); }
}, { repeat: false });
export const grassTex = () => canvas(256, 128, c => { const r = rng(91); c.clearRect(0, 0, 256, 128); for (let i = 0; i < 170; i++) { const x = 14 + r() * 228, h = 30 + r() * 88, l = (r() - .5) * 38, k = r(); c.strokeStyle = k > .55 ? `rgb(${168 + r() * 40},${150 + r() * 34},${92 + r() * 20})` : `rgb(${98 + r() * 40},${112 + r() * 34},${54 + r() * 20})`; c.lineWidth = 1.1 + r() * 1.5; c.beginPath(); c.moveTo(x, 128); c.quadraticCurveTo(x + l * .2, 128 - h * .6, x + l, 128 - h); c.stroke(); } }, { repeat: false });
/** 4.8 m wide, 4.8 m long ballast with eight concrete sleepers. */
export const ballastTex = () => canvas(1024, 1024, c => {
  const r = rng(3), N = 1024; c.fillStyle = '#3d3833'; c.fillRect(0, 0, N, N);
  for (let i = 0; i < 15000; i++) { const x = r() * N, y = r() * N, s = 5 + r() * 7, k = 96 + r() * 88, a = r() * 6.3, draw = (X: number, Y: number) => { const pt = Array.from({ length: 5 }, (_, j) => [Math.cos(a + j * 1.257) * s * (.75 + ((j * 7 + i) % 5) * .09), Math.sin(a + j * 1.257) * s * .8]); c.beginPath(); pt.forEach(p => c.lineTo(X + p[0], Y + p[1])); c.closePath(); c.fillStyle = `rgb(${k * 1.02},${k * .95},${k * .86})`; c.fill(); c.beginPath(); c.moveTo(X, Y); c.lineTo(X + pt[2][0], Y + pt[2][1]); c.lineTo(X + pt[3][0], Y + pt[3][1]); c.lineTo(X + pt[4][0], Y + pt[4][1]); c.closePath(); c.fillStyle = 'rgba(255,250,238,.16)'; c.fill(); }; draw(x, y); if (x < 14) draw(x + N, y); if (x > N - 14) draw(x - N, y); if (y < 14) draw(x, y + N); if (y > N - 14) draw(x, y - N); }
  const g = c.createLinearGradient(300, 0, 724, 0); for (const [p, a] of [[0, 0], [.12, .42], [.3, .22], [.5, .3], [.7, .22], [.88, .42], [1, 0]]) g.addColorStop(p, `rgba(64,40,24,${a})`); c.fillStyle = g; c.fillRect(240, 0, 544, N);
});
export const slabTex = () => canvas(512, 512, c => {
  const r = rng(5); c.fillStyle = '#77746e'; c.fillRect(0, 0, 512, 512); speckle(c, 512, 512, 1500, ['rgba(60,58,54,.25)', 'rgba(150,146,138,.2)'], 2, 14, r);
  c.fillStyle = 'rgba(30,28,26,.6)'; c.fillRect(236, 0, 40, 512); for (let i = 0; i < 8; i++) for (const x of [174, 338]) { c.fillStyle = '#4c4742'; c.fillRect(x - 26, i * 64 + 16, 52, 30); c.fillStyle = '#2f2c29'; c.fillRect(x - 22, i * 64 + 22, 8, 16); c.fillRect(x + 14, i * 64 + 22, 8, 16); }
});
export const concreteTex = () => canvas(512, 512, c => {
  const r = rng(9); c.fillStyle = '#908c85'; c.fillRect(0, 0, 512, 512); speckle(c, 512, 512, 700, ['rgba(60,56,50,.08)', 'rgba(190,186,178,.1)'], 5, 50, r);
  for (let i = 0; i < 26; i++) { const x = r() * 512, l = 80 + r() * 400, g = c.createLinearGradient(0, 0, 0, l); g.addColorStop(0, 'rgba(38,32,27,.4)'); g.addColorStop(1, 'rgba(38,32,27,0)'); c.fillStyle = g; c.fillRect(x, 0, 2 + r() * 16, l); }
  c.fillStyle = 'rgba(30,28,25,.55)'; c.fillRect(0, 0, 3, 512); c.fillRect(256, 0, 2, 512);
});
/** One facade cell: 4 bays of 3 m by 4 floors of 3 m. Returns colour (to be tinted) and window glow. */
export function facadeTex(kind: number) {
  const r = rng(40 + kind), N = 1024, B = N / 4, W: { x: number; y: number; w: number; h: number; on: boolean; k: number }[] = [];
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
    const on = r() < (kind === 3 ? .1 : .34), k = r(), a = (X: number, Y: number, w: number, h: number) => W.push({ x: x * B + X, y: y * B + Y, w, h, on, k });
    if (kind === 0) a(72, 62, 112, 128); else if (kind === 1) x % 2 ? a(84, 62, 92, 118) : a(28, 40, 200, 160); else if (kind === 2) a(10, 66, B - 20, 130); else if ((x + y) % 2 === 0) a(48, 30, 160, 70);
  }
  const map = canvas(N, N, c => {
    c.fillStyle = '#d9d4ca'; c.fillRect(0, 0, N, N);
    if (kind < 2) for (let y = 0; y < N; y += 11) for (let x = ((y / 11) % 2) * -14; x < N; x += 28) { const k = 198 + r() * 52; c.fillStyle = `rgb(${k},${k - 5 - r() * 8},${k - 10 - r() * 8})`; c.fillRect(x, y, 26.6, 9.6); }
    else if (kind === 2) for (let x = 0; x < N; x += B / 2) { c.fillStyle = 'rgba(90,88,84,.35)'; c.fillRect(x, 0, 3, N); } else for (let x = 0; x < N; x += 12) { const g = c.createLinearGradient(x, 0, x + 12, 0); g.addColorStop(0, '#c2c0ba'); g.addColorStop(.5, '#e6e4de'); g.addColorStop(1, '#b4b2ac'); c.fillStyle = g; c.fillRect(x, 0, 12, N); }
    for (let i = 0; i < 30; i++) { const x = r() * N, l = 60 + r() * 260, y = r() * N, g = c.createLinearGradient(0, y, 0, y + l); g.addColorStop(0, 'rgba(70,60,50,.16)'); g.addColorStop(1, 'rgba(70,60,50,0)'); c.fillStyle = g; c.fillRect(x, y, 6 + r() * 26, l); }
    if (kind < 3) for (let y = 0; y < 4; y++) { c.fillStyle = '#c9c3b7'; c.fillRect(0, y * B + B - 16, N, 10); c.fillStyle = 'rgba(40,34,28,.45)'; c.fillRect(0, y * B + B - 6, N, 5); }
    for (const { x, y, w, h, k } of W) {
      c.fillStyle = 'rgba(28,24,20,.6)'; c.fillRect(x - 6, y - 10, w + 12, h + 14); c.fillStyle = '#eceae4'; c.fillRect(x, y, w, h); const n = Math.max(1, Math.round(w / 56)), p = w / n; // panes in frames, shaded by the lintel
      for (let i = 0; i < n; i++) { const X = x + i * p + 4, g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, '#0f161b'); g.addColorStop(.3, '#33434e'); g.addColorStop(1, '#5d7280'); c.fillStyle = g; c.fillRect(X, y + 4, p - 8, h - 8); }
      if (kind < 2) { const b = k > .35 ? h * (k - .2) : 0; if (b) { c.fillStyle = k > .7 ? '#8f8674' : '#d5cfc0'; c.fillRect(x, y, w, b); c.fillStyle = 'rgba(0,0,0,.2)'; for (let q = 0; q < b; q += 7) c.fillRect(x, y + q, w, 1.6); } c.fillStyle = '#bdb7ab'; c.fillRect(x - 10, y + h + 2, w + 20, 9); c.fillStyle = 'rgba(30,26,22,.4)'; c.fillRect(x - 10, y + h + 11, w + 20, 6); }
      if (kind === 1 && w > 150) { c.fillStyle = 'rgba(18,16,14,.35)'; c.fillRect(x - 18, y + h - 4, w + 36, 34); c.fillStyle = '#b9b4a9'; c.fillRect(x - 20, y + h + 14, w + 40, 14); c.fillStyle = '#23262a'; c.fillRect(x - 18, y + h - 58, w + 36, 5); for (let q = 0; q <= w + 34; q += 10) c.fillRect(x - 18 + q, y + h - 56, 2.6, 70); }
      if (kind === 0 && k < .3) { c.fillStyle = 'rgba(20,18,16,.4)'; c.fillRect(x + w + 14, y + h - 40, 50, 42); c.fillStyle = '#e4e3df'; c.fillRect(x + w + 10, y + h - 46, 50, 38); c.fillStyle = '#5c5e60'; c.beginPath(); c.arc(x + w + 29, y + h - 27, 13, 0, 7); c.fill(); }
    }
  });
  const glow = canvas(N / 2, N / 2, c => { c.scale(.5, .5); c.fillStyle = '#000'; c.fillRect(0, 0, N, N); for (const { x, y, w, h, on, k } of W) if (on) { const g = c.createLinearGradient(0, y, 0, y + h), q = ['255,214,150', '255,232,196', '255,196,126', '222,232,255'][(k * 4) | 0]; g.addColorStop(0, `rgb(${q})`); g.addColorStop(1, `rgba(${q},.55)`); c.fillStyle = g; const n = Math.max(1, Math.round(w / 56)), p = w / n; for (let i = 0; i < n; i++) c.fillRect(x + i * p + 5, y + 5, p - 10, h - 10); } });
  const orm = canvas(N / 2, N / 2, c => { c.scale(.5, .5); c.fillStyle = 'rgb(255,232,0)'; c.fillRect(0, 0, N, N); for (const { x, y, w, h } of W) { c.fillStyle = 'rgb(255,30,120)'; c.fillRect(x + 4, y + 4, w - 8, h - 8); } }, { linear: true });
  return { map, glow, orm, normal: normalFrom(map, 1.6) };
}
export const barkLeaf = () => canvas(256, 256, c => { const r = rng(12); c.fillStyle = '#6c7a50'; c.fillRect(0, 0, 256, 256); speckle(c, 256, 256, 9000, ['#5a6b40', '#7f8f5e', '#4c5b38', '#8c9a68', '#66764a'], .7, 2.2, r); });
