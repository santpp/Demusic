// Plays the game on this computer and shows it on a phone, over the home network. No packages needed: node tools/play/server.mjs [port]
// The game itself is served to this computer only; the phone gets one small page, and only with the code in its address.
import { spawn } from 'node:child_process';
import { randomInt, timingSafeEqual } from 'node:crypto';
import { createReadStream, existsSync, mkdtempSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { networkInterfaces, tmpdir } from 'node:os';
import { dirname, extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url)), DIST = join(HERE, '../../dist'), PORT = Number(process.argv[2]) || 8465, ABC = 'abcdefghjkmnpqrstuvwxyz23456789';
const CODE = Array.from({ length: 6 }, () => ABC[randomInt(ABC.length)]).join('');
const TYPE = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.ogg': 'audio/ogg', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.m4a': 'audio/mp4', '.woff2': 'font/woff2', '.ttf': 'font/ttf' };
if (!existsSync(join(DIST, 'index.html'))) { console.error('The game is not built yet. Run: npm install && npm run build'); process.exit(1); }

const plain = a => (a ?? '').replace(/^::ffff:/, ''), here = a => a === '127.0.0.1' || a === '::1';
const addresses = () => Object.entries(networkInterfaces()).flatMap(([n, l]) => l.filter(a => a.family === 'IPv4' && !a.internal && !a.address.startsWith('169.254')).map(a => ({ a: a.address, rank: /^(192\.168|10\.)/.test(a.address) && !/docker|veth|vEthernet|vbox|vmnet|br-/i.test(n) ? 0 : 1 }))).sort((x, y) => x.rank - y.rank).map(x => x.a);
const send = (res, code, body = '', type = 'text/plain; charset=utf-8') => { res.writeHead(code, { 'content-type': type, 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' }); res.end(body); };
const file = (req, res, path) => {
  let st; try { st = statSync(path); } catch { return send(res, 404, 'Not found'); } if (!st.isFile()) return send(res, 404, 'Not found');
  const head = { 'content-type': TYPE[extname(path)] ?? 'application/octet-stream', 'cache-control': 'no-cache', 'accept-ranges': 'bytes' }, m = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range ?? '');
  if (m && +m[1] < st.size) { const a = +m[1], b = m[2] ? Math.min(+m[2], st.size - 1) : st.size - 1; if (b < a) return send(res, 416); res.writeHead(206, { ...head, 'content-length': b - a + 1, 'content-range': `bytes ${a}-${b}/${st.size}` }); createReadStream(path, { start: a, end: b }).pipe(res); return; }
  res.writeHead(200, { ...head, 'content-length': st.size }); createReadStream(path).pipe(res);
};

/** One line to each side; whoever opens it last has it. */
const line = { host: null, phone: null }, from = { local: '', remote: '' };
const tell = (to, o) => line[to]?.write(`data: ${JSON.stringify(o)}\n\n`);
// Browsers hide their address behind a made-up .local name, which many home routers do not pass on: put the real one back.
const real = (o, ip) => { if (!ip || !o) return o; const t = JSON.stringify(o).replace(/[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}\.local/gi, ip); return JSON.parse(t); };
const tries = new Map(), good = (ip, c) => { const t = tries.get(ip) ?? { n: 0, at: 0 }; if (t.n > 9 && Date.now() - t.at < 60000) return false; const a = Buffer.from(c.padEnd(6).slice(0, 6)), ok = c.length === 6 && a.length === 6 && timingSafeEqual(a, Buffer.from(CODE)); if (ok) tries.delete(ip); else tries.set(ip, { n: Date.now() - t.at > 60000 ? 1 : t.n + 1, at: Date.now() }); return ok; };

createServer((req, res) => {
  const url = new URL(req.url, 'http://x'), ip = plain(req.socket.remoteAddress), path = decodeURIComponent(url.pathname), name = (req.headers.host ?? '').replace(/:\d+$/, ''), local = here(ip) && (name === 'localhost' || name === '127.0.0.1');
  const m = /^\/signal\/(host|phone)$/.exec(path);
  if (m) {
    const who = m[1]; if (who === 'host' ? !local : !good(ip, url.searchParams.get('c') ?? '')) return send(res, 403, 'Wrong code');
    if (req.method === 'GET') {
      res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store', 'x-accel-buffering': 'no' }); res.write(': hello\n\n'); line[who]?.end(); line[who] = res; if (who === 'phone') { from.local = plain(req.socket.localAddress); from.remote = ip; }
      const beat = setInterval(() => res.write(': \n\n'), 15000); res.on('close', () => { clearInterval(beat); if (line[who] === res) { line[who] = null; tell(who === 'host' ? 'phone' : 'host', { gone: true }); } });
      tell(who === 'host' ? 'phone' : 'host', { ready: true }); if (line[who === 'host' ? 'phone' : 'host']) tell(who, { ready: true }); return;
    }
    if (req.method !== 'POST' || !(req.headers['content-type'] ?? '').startsWith('application/json')) return send(res, 405); let t = ''; req.on('data', d => { t += d; if (t.length > 2e5) req.destroy(); });
    req.on('end', () => { let o; try { o = JSON.parse(t); } catch { return send(res, 400); } const to = who === 'host' ? 'phone' : 'host'; tell(to, real(o, who === 'host' ? from.local : from.remote)); send(res, 204); }); return;
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405);
  if (path === `/${CODE}` || (local && path === '/phone')) return file(req, res, join(HERE, 'phone.html'));
  if (!local) return send(res, 404, 'Type the whole address shown on the computer, with the code at the end.');
  if (path === '/') return file(req, res, join(HERE, 'host.html'));
  if (path === '/info') return send(res, 200, JSON.stringify({ code: CODE, urls: addresses().map(a => `${a}:${PORT}/${CODE}`) }), 'application/json');
  if (path === '/game' ) { res.writeHead(302, { location: '/game/' }); return res.end(); }
  if (path.startsWith('/game/')) { const f = normalize(join(DIST, path.slice(6) || 'index.html')); return f.startsWith(normalize(DIST) + sep) ? file(req, res, f) : send(res, 404); }
  send(res, 404, 'Not found');
}).on('error', e => { console.error(e.code === 'EADDRINUSE' ? `Port ${PORT} is taken. Try: npm run play -- ${PORT + 1}` : e); process.exit(1); }).listen(PORT, () => {
  const at = `http://localhost:${PORT}/`; console.log(`\nComputer: ${at}\nPhone:    ${addresses().map(a => `http://${a}:${PORT}/${CODE}`).join('\n          ') || 'no network found'}\n\nKeep this window open. Ctrl+C to stop.\n`);
  if (process.env.NO_OPEN) return;
  // Chrome or Edge, in a window of their own that may record itself and never slows down
  const E = process.env, W = [E.PROGRAMFILES, E['PROGRAMFILES(X86)'], E.LOCALAPPDATA].filter(Boolean), exe = (process.platform === 'win32' ? W.flatMap(d => [join(d, 'Google/Chrome/Application/chrome.exe'), join(d, 'Microsoft/Edge/Application/msedge.exe')]) : process.platform === 'darwin' ? ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge'] : ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/usr/bin/microsoft-edge']).find(existsSync);
  if (!exe) return console.log('Open the computer address in Chrome or Edge.');
  spawn(exe, [`--app=${at}`, `--user-data-dir=${mkdtempSync(join(tmpdir(), 'cabina-'))}`, '--auto-accept-this-tab-capture', '--autoplay-policy=no-user-gesture-required', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', '--force_high_performance_gpu', '--no-first-run', '--start-maximized'], { stdio: 'ignore', detached: true }).on('error', () => console.log('Open the computer address in Chrome or Edge.')).unref();
});
