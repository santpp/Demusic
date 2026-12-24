/**
 * Metro de Madrid runs on the left. The router follows the right-hand track, so each direction is rebuilt from the
 * other one's path, reversed. Usage: metro_left.mjs <dir with L2F.right.json and L2R.right.json> <public/data>
 */
import fs from 'fs';
const [src, dst] = process.argv.slice(2), read = n => JSON.parse(fs.readFileSync(`${src}/${n}.right.json`));
const F = read('L2F'), R = read('L2R'), points = d => Array.from({ length: d.xyz.length / 3 }, (_, i) => d.xyz.slice(i * 3, i * 3 + 3).map(v => v / 100));
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), smooth = u => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); }, EDGE = 1.5;
function build(own, other, id, terminal) {
  const A = points(own).reverse(), B = points(other), L = (A.length - 1) * own.step;
  const at = i => { const a = A[Math.max(0, i - 1)], b = A[Math.min(A.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return { p: A[i], t: [(b[0] - a[0]) / l, (b[1] - a[1]) / l] }; };
  const raw = A.map((_, i) => { const { p, t } = at(i), r = [t[1], -t[0]]; let best = null; for (let j = 0; j + 1 < B.length; j++) { const d = q => (q[0] - p[0]) * t[0] + (q[1] - p[1]) * t[1], a = d(B[j]), b = d(B[j + 1]); if (a * b > 0 || a === b) continue; const k = a / (a - b), x = (B[j][0] + (B[j + 1][0] - B[j][0]) * k - p[0]) * r[0] + (B[j][1] + (B[j + 1][1] - B[j][1]) * k - p[1]) * r[1]; if (Math.abs(x) < 40 && (best === null || Math.abs(x) < Math.abs(best))) best = x; } return best; });
  // Two tracks share one bore 3.0 to 3.4 m apart. Only the Cuatro Caminos island spreads them.
  const gap = raw.map((x, i) => { const s = i * own.step, k = terminal === 'end' ? smooth((s - (L - 490)) / 120) : smooth((600 - s) / 120), v = clamp(x ?? 3.2, 3, 3.4); return v + (10 - v) * k; });
  for (let n = 0; n < 6; n++) for (let i = 1; i + 1 < gap.length; i++) gap[i] = (gap[i - 1] + 2 * gap[i] + gap[i + 1]) / 4;
  const tracks = []; for (let i = 0; i + 1 < A.length; i += 10) { const p = []; for (let j = i; j <= Math.min(i + 10, A.length - 1); j++) { const q = at(j); p.push(Math.round((q.p[0] + q.t[1] * gap[j]) * 100), Math.round((q.p[1] - q.t[0] * gap[j]) * 100), Math.round(q.p[2] * 100)); } tracks.push({ s: [i * own.step, Math.min(L, (i + 10) * own.step)], t: 1, p }); }
  const stations = [...own.stations].reverse().map(st => {
    const s = L - st.s, g = gap[Math.round(s / own.step)], m = st.plats.map(([a, b, c, d]) => [L - b, L - a, -d, -c]); let plats = m;
    if (st.name !== 'Cuatro Caminos') { const l = m.filter(p => p[2] + p[3] < 0)[0] ?? m[0], r = m.filter(p => p[2] + p[3] > 0)[0] ?? m[0], w = p => p[3] - p[2]; plats = [[l[0], l[1], -EDGE - w(l), -EDGE], [r[0], r[1], g + EDGE, g + EDGE + w(r)]]; }
    return { ...st, s: +s.toFixed(1), plats: plats.map(p => p.map(v => +v.toFixed(2))) };
  });
  const sp = own.speeds, speeds = sp.map(([a, v], i) => [i + 1 < sp.length ? L - sp[i + 1][0] : 0, v]).reverse();
  fs.writeFileSync(`${dst}/${id}.json`, JSON.stringify({ ...own, id, from_: own.to, to: own.from_, xyz: A.flat().map(v => Math.round(v * 100)), ground: [...own.ground].reverse(), speeds, stations, tracks }));
  console.log(id, L, stations.map(s => `${s.name} ${s.s}`).join(', '));
}
build(R, F, 'L2F', 'end'); build(F, R, 'L2R', 'start');
