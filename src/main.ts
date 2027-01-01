import './ui/style.css';
import './ui/book.css';
import { feel, haptics, saveFeel } from './feel';
import { recordings, SLOTS, unlockAudio, voiceKey, type Slot } from './audio/audio';
import { Game, VIEWS, type Setup } from './game';
import type { CabAction, Quality, RouteId, TrainId } from './types';
import { Route } from './world/route';
import { lesson } from './ui/lesson';
import { report } from './ui/report';
import { calm, during, hold as holding, over, tap } from './ui/touch';

type LineKey = 'C9' | 'C10' | 'C7' | 'C8' | 'C8S' | 'C8B' | 'MS' | 'L2';
const LINES: Record<LineKey, { badge: string; color: string; ends: [string, string]; km: string; trains: TrainId[] }> = {
  C10: { badge: 'C-10', color: '#bccf00;--on:#1a1d00', ends: ['Villalba', 'Chamartín'], km: '53 km, 18 stations', trains: ['civia465', 's446'] },
  C7: { badge: 'C-7', color: '#e5202a;--on:#fff', ends: ['Alcalá de Henares', 'Príncipe Pío'], km: '80 km, 24 stations', trains: ['civia465', 's446'] },
  C8: { badge: 'C-8a', color: '#868584;--on:#fff', ends: ['Chamartín', 'El Escorial'], km: '50 km, 12 stations', trains: ['civia465', 's446'] },
  C8S: { badge: 'C-8a', color: '#868584;--on:#fff', ends: ['Chamartín', 'Santa María'], km: '72 km, 15 stations', trains: ['civia465', 's446'] },
  C8B: { badge: 'C-8b', color: '#868584;--on:#fff', ends: ['Chamartín', 'Cercedilla'], km: '58 km, 14 stations', trains: ['civia465', 's446'] },
  C9: { badge: 'C-9', color: '#f39926', ends: ['Cercedilla', 'Cotos'], km: '18.2 km, 3 stations · Preview', trains: ['s442'] },
  MS: { badge: 'R', color: '#5b5f66;--on:#fff', ends: ['Chamartín', 'Segovia'], km: '101 km, 23 stations · Preview', trains: ['s446', 'civia465'] },
  L2: { badge: 'L2', color: '#d8232a;--on:#fff', ends: ['Las Rosas', 'Cuatro Caminos'], km: '13 km, 20 stations', trains: ['m3400', 'm6000'] },
};
/** Lines that go on where this one ends: the same train carries on, as the Regional does at Cercedilla. */
const ONWARD: Partial<Record<RouteId, RouteId>> = { C8BF: 'MSF', C8F: 'C8SF' };
/** Lines not offered yet: Segovia waits for its real stations. Still reachable by ?line=MS, for tests. */
const SOON: LineKey[] = import.meta.env.VITE_SEGOVIA_PREVIEW === '1' ? [] : ['MS'], open = (id: RouteId) => !SOON.includes(id.slice(0, -1) as LineKey);
// Match the original station names. Display names can be abbreviated.
declare const __DEPARTURES__: Record<string, RouteId[]>;
const TRAIN: Record<TrainId, string> = { s442: 'Serie 442', civia465: 'Civia 465', s446: 'Serie 446', m3400: 'Serie 3400', m6000: 'Serie 6000' };
/** Trains that exist only as a private pack are offered once it is found. */
let has6000 = false; const offered = (l: LineKey) => LINES[l].trains.filter(t => t !== 'm6000' || has6000);
const ui = document.querySelector<HTMLDivElement>('#ui')!, view = () => document.querySelector<HTMLCanvasElement>('#view')!;
const saved = (() => { try { return JSON.parse(localStorage.getItem('setup') ?? '{}'); } catch { return {}; } })();
/** Phones and tablets whose graphics chip is not among the fastest: they start on Medium. */
function modest() {
  if (!matchMedia('(pointer:coarse)').matches) return false; let n = ''; try { const g = document.createElement('canvas').getContext('webgl2')!, e = g.getExtension('WEBGL_debug_renderer_info'); n = String(g.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : g.RENDERER)); g.getExtension('WEBGL_lose_context')?.loseContext(); } catch { /* unknown */ }
  return !(/Adreno \(TM\) (7[3-9]\d|8[2-9]\d)|Apple|Mali-G7[12]\d|Immortalis/.test(n) && devicePixelRatio >= 2);
}
const S = { line: 'C10' as LineKey, rev: false, start: 0, train: 'civia465' as TrainId, hour: 9, double: false, weekend: false, trouble: false, auto: false, cold: false, learn: false, snow: false, rain: false, textures: undefined as unknown as Quality, res: 'auto' as 'auto' | '720' | '1080', fps: false, quality: (modest() ? 'medium' : 'high') as Quality, ...saved };
if (!(S.line in LINES) || SOON.includes(S.line)) S.line = 'C10'; if (!(saved as { tuned?: number }).tuned && !new URLSearchParams(location.search).has('line') && modest()) Object.assign(S, { quality: 'medium', textures: 'medium', res: 'auto' }); /* once: earlier versions put some tablets on High */ (S as { tuned?: number }).tuned = 1; S.textures ??= S.quality;
const remember = () => { try { localStorage.setItem('setup', JSON.stringify(S)); } catch { /* private mode */ } };
const cache = new Map<string, Promise<Route>>(), routeId = () => (S.line + (S.rev ? 'R' : 'F')) as RouteId, getRoute = (id: string) => { let r = cache.get(id); if (!r) { r = Route.load(id); r.catch(() => cache.delete(id)); cache.set(id, r); } return r; };
const h = (tag: string, a: Record<string, unknown> = {}, ...k: (Node | string)[]) => { const e = document.createElement(tag); for (const [n, v] of Object.entries(a)) if (n.startsWith('on')) e.addEventListener(n.slice(2), v as EventListener); else if (n === 'style') e.style.cssText = String(v); else if (typeof v === 'boolean' && !n.startsWith('aria')) e.toggleAttribute(n, v); else e.setAttribute(n, String(v)); e.append(...k); return e; };
const icon = (d: string) => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('fill', 'none'); s.setAttribute('stroke', 'currentColor'); s.setAttribute('stroke-width', '1.8'); s.setAttribute('stroke-linecap', 'round'); s.setAttribute('stroke-linejoin', 'round'); s.innerHTML = d; return s; };
const seg = <T,>(label: string, opts: [T, string][], cur: T, set: (v: T) => void) => h('div', { class: 'fld' }, h('span', {}, label), h('div', { class: 'seg', role: 'group', 'aria-label': label }, ...opts.map(([v, t]) => h('button', { 'aria-pressed': v === cur, onclick: () => { set(v); remember(); void menu(); } }, t))));

const art = {
  C7:'Alcalá de Henares', C8:'El Escorial', C8S:'Santa María de la Alameda',
  C8B:'Cercedilla', C9:'Cotos', C10:'Chamartín', MS:'Segovia', L2:'Cuatro Caminos',
};
const places: Record<LineKey, [string,string]> = {
  C7:['Príncipe Pío','Atocha'], C8:['Jardines del monasterio','Villalba'],
  C8S:['Robledo de Chavela','Zarzalejo'], C8B:['Los Molinos','Siete Picos'],
  C9:['Puerto de Navacerrada','Cercedilla'], C10:['Manzanares','El Retiro'],
  MS:['Alcázar de Segovia','San Rafael'], L2:['Sol','Ventas'],
};
let rotation: number | undefined;
let rotate = !matchMedia('(prefers-reduced-motion: reduce)').matches;

function gallery(key: LineKey, prepare: () => void) {
  const titles = [art[key], ...places[key]];
  const images = titles.map((alt,i) => h('img',{
    alt, class:i ? '' : 'current',
    src:import.meta.env.BASE_URL+'carteles/'+key+(i ? '-'+(i+1) : '')+'.webp'
  }) as HTMLImageElement);
  const title = h('b',{},titles[0]);
  const count = h('small',{},'01 / 03');
  let i = 0;
  function advance() {
    const next = (i+1)%images.length;
    if (document.hidden || !images[next].naturalWidth) return;
    images[i].classList.remove('current');
    images[next].classList.add('current');
    i = next;
    title.textContent = titles[i];
    count.textContent = '0'+(i+1)+' / 03';
  }
  const pause = h('button',{class:'rotate',onclick:()=>{ rotate=!rotate; schedule(); }});
  function schedule() {
    clearInterval(rotation);
    if (rotate) rotation=window.setInterval(advance,7000);
    pause.replaceChildren(icon(rotate ? '<path d="M9 5v14M15 5v14"/>' : '<path d="M6 4l13 8-13 8z"/>'));
    pause.setAttribute('aria-label', rotate ? 'Pausar carteles' : 'Reanudar carteles');
  }
  schedule();
  return h('section',{class:'gallery'},
    h('button',{class:'poster',onclick:prepare},
      h('div',{class:'prints'},...images),
      h('span',{},title,h('strong',{},'Preparar viaje  →'))),
    h('div',{class:'edition'},count,pause,h('button',{'aria-label':'Siguiente cartel',onclick:advance},'→')));
}

let editing = false, drawId = 0;
const km = (s:number) => (s / 1000).toFixed(1).replace('.', ',') + ' km';

function profile(r:Route, first:number) {
  const stops = r.stations.slice(first), from = stops[0].s, span = stops[stops.length - 1].s - from;
  const samples = Array.from({length: 321}, (_, i) => r.at(from + span * i / 320).y);
  const low = Math.floor(Math.min(...samples)), high = Math.ceil(Math.max(...samples));
  const y = (v:number) => 133 - (v - low) * 120 / Math.max(1, high - low);
  const points = samples.map((v,i) => `${i * 2},${y(v).toFixed(1)}`).join(' ');
  const box = h('div', {class:'profile'});
  const delta = Math.round(samples[320] - samples[0]);
  box.append(h('div', {class:'label'}, `Perfil de vía   /   ${km(span)}   /   ${delta > 0 ? '+' : ''}${delta} m   /   Media ${(1000 * delta / span).toFixed(1).replace(".",",")} ‰`));
  const graph = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  graph.setAttribute('viewBox','-6 0 720 150');
  graph.innerHTML = `<defs><pattern id="ink" width="6" height="6" patternUnits="userSpaceOnUse"><path d="M0 6L6 0" stroke="#91a796"/></pattern></defs>
    <path d="M0 13H640M0 73H640M0 133H640" stroke="#50616a" stroke-dasharray="3 4"/>
    <polygon points="0,144 ${points} 640,144" fill="url(#ink)"/>
    <polyline points="${points}" fill="none" stroke="#a43620" stroke-width="3"/>
    ${stops.map(st => `<circle cx="${640 * (st.s-from)/span}" cy="${y(r.at(st.s).y)}" r="4" fill="#a43620"/>`).join('')}
    <g fill="#28443d" font-size="16"><text x="650" y="19">${high} m</text><text x="650" y="138">${low} m</text></g>`;
  box.append(graph);
  return box;
}

async function menu() {
  clearInterval(rotation);
  const id = ++drawId;
  await packs;
  if (id !== drawId) return;
  const key = S.line as LineKey, L = LINES[key], trains = offered(key);
  if (!trains.includes(S.train)) S.train = trains[0];
  if (![8,13,19.75,22.5].includes(S.hour)) S.hour = 13;
  const go = (edit:boolean) => { editing = edit; remember(); void menu(); };
  const page = h('main',{class:'book'+(editing?' plan':''),style:`--c:${L.color}`});
  page.append(h('header', {}, h('b', {}, 'CABINA MADRID'),
    h('button',{onclick:()=>go(false)}, editing ? '←  Servicios' : 'Servicios'),
    h('button',{onclick:sounds},'Sonidos y créditos')));
  if (!editing) {
    const nav = h('nav',{'aria-label':'Servicios'});
    for (const k of Object.keys(art) as LineKey[]) {
      if (SOON.includes(k)) continue;
      const line = LINES[k];
      nav.append(h('button', {class:'ln','aria-pressed':k===key,onclick:()=>{
        if (k === key) return go(true);
        Object.assign(S,{line:k,start:0,rev:false});
        go(false);
      }}, h('span',{class:'badge',style:`--c:${line.color}`},line.badge),
      h('span',{},line.ends.join(' – '),h('small',{},line.km.split(' ·')[0].replace('stations','estaciones').replace('.',',')))));
    }
    page.append(nav,gallery(key,()=>go(true)));
    ui.replaceChildren(page);
    nav.querySelector('[aria-pressed=true]')?.scrollIntoView({block:'nearest'});
    return;
  }
  const scroll = ui.querySelector('.settings')?.scrollTop ?? 0;
  let r:Route;
  try { r = await getRoute(routeId()); }
  catch {
    if (id === drawId) ui.replaceChildren(h('div',{class:'load'},'No se pudo cargar el recorrido.',h('button',{class:'btn',onclick:()=>go(false)},'Volver a servicios')));
    return;
  }
  if (id !== drawId) return;
  S.start = Math.min(S.start,r.stations.length-2);
  const list = h('div',{class:'stops'}, ...r.stations.map((st,i)=>h('button',{
    disabled:i===r.stations.length-1,'aria-pressed':i===S.start,onclick:()=>{ S.start=i; go(true); }
  },h('span',{},km(st.s-r.stations[S.start].s)),st.name,h('small',{},i===S.start?'Salida':i===r.stations.length-1?'Llegada':''))));
  page.append(h('section',{class:'journey'},
    h('div',{class:'direction'},h('span',{class:'badge'},L.badge),h('b',{},r.stations[S.start].name+' → '+r.stations[r.stations.length-1].name),
    h('button',{onclick:()=>{ S.rev=!S.rev; S.start=0; go(true); }},'⇄ Invertir')),
    profile(r,S.start),h('div',{class:'label'},'Elige la estación de salida'),list));
  const settings = h('section',{class:'settings'},...(trains.length > 1 ? [seg('Tren', trains.map(t => [t, TRAIN[t]]), S.train, v => (S.train = v))] : []),
    ...(S.line === 'C10' ? [seg('Día', [[false, 'Laborable (doble)'], [true, 'Fin de semana']], S.weekend, v => (S.weekend = v))] : []),
    ...(!/^C[78]/.test(S.line) ? [] : [seg('Composición', [[false, 'Simple'], [true, 'Doble']], S.double, v => (S.double = v))]),
    ...(S.line === 'L2' ? [] : [seg('Hora', [[8, 'Amanecer'], [13, 'Día'], [19.75, 'Atardecer'], [22.5, 'Noche']], S.hour, v => (S.hour = v))]),
    ...(S.line === 'L2' ? [] : [seg<string>('Tiempo', S.line === 'C9' ? [['dry','Despejado'],['rain','Lluvia'],['snow','Nieve']] : [['dry','Despejado'],['rain','Lluvia']], S.line === 'C9' && S.snow ? 'snow' : S.rain ? 'rain' : 'dry', v => { S.rain = v === 'rain'; S.snow = v === 'snow'; })]),
    seg('Incidencias', [[false, 'No'], [true, 'Sí']], S.trouble, v => (S.trouble = v)),
    seg('Conducción', [[0, 'Listo'], [1, 'En frío'], [3, 'Tutorial'], [2, 'Automática']], S.auto ? 2 : S.learn ? 3 : S.cold ? 1 : 0, v => { S.auto = v === 2; S.learn = v === 3; S.cold = v === 1; }),
    seg('Gráficos', [['low', 'Baja'], ['medium', 'Media'], ['high', 'Alta']], S.quality, v => (S.quality = v)),
    seg('Texturas', [['low', 'Baja'], ['medium', 'Media'], ['high', 'Alta']], S.textures, v => (S.textures = v)),
    seg('Resolución', [['auto', 'Auto'], ['720', '720p'], ['1080', '1080p']], S.res, v => (S.res = v)),
    seg('FPS', [[false, 'Ocultos'], [true, 'Visibles']], S.fps, v => (S.fps = v)),
    ...(S.train === 'm6000' ? [h('small', { class: 'muted' }, 'Serie 6000 · line 9 train, shortened to three cars for line 2.')] : []));
  page.append(settings,h('footer',{},h('b',{},TRAIN[S.train as TrainId]), h('span',{},`${r.stations.length-S.start} estaciones`),
    h('button',{class:'launch',onclick:()=>start()},'Conducir  →')));
  ui.replaceChildren(page);
  settings.scrollTop=scroll;
  list.querySelector('[aria-pressed=true]')?.scrollIntoView({block:'nearest'});
}
/** Authors of the optional private packs in this copy, if any. */
const credits: string[] = ['Aerial photography: PNOA © Instituto Geográfico Nacional, CC BY 4.0 scne.es.'], packs = Promise.all([['civia/credits.json', 'Civia model'], ['s102/credits.json', 'S-102 model'], ['m6000/credits.json', '6000 model'], ['m6000-sound/index.json', '6000 sounds'], ['s442-sound/index.json', 'Sonidos de la 442'], ['s446-sound/index.json', '446 sounds'], ['megafonia/index.json', 'Station announcements'], ['civia465-sound/index.json', 'Civia sounds']].map(async ([f, t]) => { try { const r = await fetch(`${import.meta.env.BASE_URL}private/${f}`); if (r.ok && (r.headers.get('content-type') ?? '').includes('json')) return `${t}: ${(await r.json()).credit}.`; } catch { /* none */ } return ''; })).then(l => { credits.push(...l.filter(Boolean)); has6000 = l.some(x => x.startsWith('6000 model')); });
/** Recorded announcements: files are matched to stations by their names. */
function voices(have: string[], draw: () => Promise<void>) {
  const n = have.filter(k => k.startsWith('voice/')).length, inp = h('input', { type: 'file', accept: 'audio/*', multiple: true, 'aria-label': 'Choose announcement recordings' }) as HTMLInputElement;
  inp.onchange = async () => {
    const names = new Set(['Puertas']); for (const id of ['C10F', 'C7F', 'C8F', 'C8SF', 'C8BF', 'MSF', 'L2F']) for (const s of (await getRoute(id)).stations) { names.add(s.name); names.add(`Destino ${s.name}`); } const keys = [...names].map(voiceKey).sort((a, b) => b.length - a.length), lost: string[] = [];
    for (const f of inp.files ?? []) { const w = voiceKey(f.name.replace(/\.[^.]+$/, '')), k = keys.find(k => k === w) ?? (w.length > 8 ? keys.filter(k => k.startsWith(w) || w.startsWith(k))[0] : undefined); if (!k) { lost.push(f.name); continue; } try { const c = new AudioContext(); await c.decodeAudioData(await f.arrayBuffer()); await c.close(); await recordings.save(k, f); } catch { lost.push(f.name); } }
    await draw(); if (lost.length) document.querySelector('dialog [role=alert]')!.textContent = `Couldn't match or read: ${lost.join(', ')}. Name each file after its station.`;
  };
  return h('div', { class: 'slot' }, h('span', {}, 'Announcements', h('small', {}, n ? `${n} recorded` : 'The game’s own announcer. To use yours, name each file after its station, for example “Atocha.mp3”, “Destino Villalba.mp3” or “Puertas.mp3”.')), ...(n ? [h('button', { class: 'btn', onclick: async () => { for (const k of have) if (k.startsWith('voice/')) await recordings.remove(k); await draw(); } }, 'Remove')] : []), h('label', { class: 'btn file' }, 'Choose files', inp));
}
function sounds() {
  const d = h('dialog', { 'aria-label': 'Your sounds' }) as HTMLDialogElement; let t: TrainId = S.train;
  const draw = async () => { let have: string[] = []; try { have = await recordings.list(); } catch { /* storage unavailable */ }
    d.replaceChildren(h('h2', {}, 'Sounds'), h('p', { class: 'muted' }, 'Pick audio files for each sound. They stay on this device. Your own files are used on trains that have no recorded sounds in this copy.'), h('div', { class: 'seg', style: 'width:max-content;margin:10px 0' }, ...(Object.keys(TRAIN) as TrainId[]).map(k => h('button', { 'aria-pressed': k === t, onclick: () => { t = k; void draw(); } }, TRAIN[k]))),
      ...(Object.entries(SLOTS) as [Slot, string][]).map(([s, name]) => { const k = recordings.key(t, s), on = have.includes(k), inp = h('input', { type: 'file', accept: 'audio/*', 'aria-label': `Choose a file for ${name}` }) as HTMLInputElement; inp.onchange = async () => { const f = inp.files?.[0]; if (!f) return; try { const c = new AudioContext(); await c.decodeAudioData(await f.arrayBuffer()); await c.close(); await recordings.save(k, f); await draw(); } catch { const m = d.querySelector('[role=alert]')!; m.textContent = `Couldn't use ${f.name}. Try an MP3, M4A or WAV file.`; } }; return h('div', { class: 'slot' }, h('span', {}, name, h('small', {}, on ? 'Your recording' : 'Built in')), ...(on ? [h('button', { class: 'btn', onclick: async () => { await recordings.remove(k); await draw(); } }, 'Remove')] : []), h('label', { class: 'btn file' }, on ? 'Replace' : 'Choose file', inp)); }), voices(have, draw), h('p', { role: 'alert', style: 'color:var(--warn);min-height:1.2em' }), h('h2', {}, 'Credits'), h('p', { class: 'muted' }, 'Map: © OpenStreetMap contributors, Overture Maps. Timetable: Renfe. ', credits.join(' ')), h('button', { class: 'btn', onclick: () => d.close() }, 'Close')); };
  d.onclose = () => d.remove(); document.body.append(d); void draw(); d.showModal();
}

async function start(test = false) {
  remember(); calm(); unlockAudio(); addEventListener('pointerdown', () => unlockAudio(), during());
  const L = LINES[S.line as LineKey], bar = h('i'), txt = h('p', { role: 'status' }, 'Loading'); ui.replaceChildren(h('div', { class: 'load', style: `--c:${L.color}` }, txt, h('div', {}, bar)));
  if (!test && !navigator.userAgent.includes('CabinaApp') && matchMedia('(pointer:coarse)').matches) { try { await document.documentElement.requestFullscreen?.(); await (screen.orientation as unknown as { lock(o: string): Promise<void> }).lock('landscape'); } catch { /* not supported, e.g. iPhone */ } }
  const setup: Setup = { route: routeId(), train: S.train, start: S.start, clock: S.hour * 3600, auto: S.auto, cold: S.cold || S.learn, rain: S.rain, snow: S.line === 'C9' && S.snow, quality: S.quality, textures: S.textures, res: S.res, double: S.line === 'C10' ? !S.weekend : S.line !== 'MS' && S.line !== 'C9' && S.double, weekend: S.line === 'C10' && S.weekend, trouble: S.trouble && !S.learn ? Date.now() % 1e9 : undefined }; const g = new Game(view(), S.quality, S.res); (window as unknown as { game: Game }).game = g;
  try { await g.load(setup, (p, t) => { bar.style.transform = `scaleX(${p})`; txt.textContent = t; }); } catch (e) { console.error(e); try { g.dispose(); } catch { /* partly built */ } ui.replaceChildren(h('div', { class: 'load' }, h('p', {}, "Couldn't start this journey. Check your connection or try lower graphics."), h('button', { class: 'btn', style: 'align-self:flex-start', onclick: () => location.reload() }, 'Back to menu'))); return; }
  let lock: { release(): Promise<void> } | undefined; const wake = async () => { try { lock = await (navigator as unknown as { wakeLock?: { request(t: string): Promise<typeof lock> } }).wakeLock?.request('screen'); } catch { /* optional */ } }; void wake(); hud(g, L); if (S.fps) { const e = h('div', { class: 'fps' }), i = setInterval(() => { if (!e.isConnected) return clearInterval(i); e.textContent = g.rate; }, 500); ui.append(e); } g.run();
  document.addEventListener('visibilitychange', () => { if (document.hidden) g.paused = true; else void wake(); void lock; }, during());
}

/** Leave this train and start another journey at the same station, a few minutes later. */
async function onward(g: Game, id: RouteId, from: string) {
  const next = await getRoute(id);
  const startIndex = next.d.stations.findIndex(x => x.name === from);
  if (startIndex < 0 || startIndex >= next.stations.length - 1) throw Error('Station unavailable');
  const time = g.sim.time; ui.replaceChildren(h('div', { class: 'load' }, h('p', { role: 'status' }, ONWARD[g.route.d.id as RouteId] === id ? `Continuing to ${LINES[id.slice(0, -1) as LineKey].ends[1]}` : 'Changing trains'))); over(); g.dispose(); const old = view(), fresh = old.cloneNode() as HTMLCanvasElement; g.renderer.forceContextLoss(); old.replaceWith(fresh); // a new canvas gives back all the graphics memory
  S.line = id.slice(0, -1) as LineKey; S.rev = id.endsWith('R'); S.cold = S.learn = false; S.hour = (time / 3600 + .1) % 24; if (!offered(S.line).includes(S.train)) S.train = offered(S.line)[0];
  S.start = startIndex; await start();
}
function hud(g: Game, L: (typeof LINES)[LineKey]) {
  const name = h('strong'), sub = h('small'), clk = h('div', { class: 'clk' }), spd = h('b'), lim = h('span', { class: 'lim' }), sd = h('small', { class: 'sd' }), gs = h('b'), sig = h('span', { class: 'sig', role: 'img' }), sp = h('div', { class: 'spd' }, sig, sd, h('span', {}, spd, ' ', h('small', {}, 'km/h')), lim, h('span', { class: 'gs' }, h('small', {}, 'Guía'), gs)), msg = h('div', { class: 'msg', role: 'status' });
  /** Hold to act, let go to coast. Works with both thumbs at once; the last one pressed wins. */
  const held: number[] = [], drive = () => { g.sim.pedal = g.sim.auto ? null : held.length ? held[held.length - 1] : 0; }, press = (k: number, on: boolean) => { const i = held.indexOf(k); if (on && i < 0) held.push(k); else if (!on && i >= 0) held.splice(i, 1); pw.classList.toggle('on', held.includes(1)); bk.classList.toggle('on', held.includes(-1)); drive(); }, letGo = () => { for (const f of lets) f(); press(1, false); press(-1, false); };
  /** The pedal and a wider corner around it, so the thumb need not look for it. */
  const lets: (() => void)[] = [], hold = (k: number, t: string, path: string) => { const off = () => press(k, false), b = h('button', { class: `pedal ${k > 0 ? 'pw' : 'bk'}`, onkeydown: (e: KeyboardEvent) => { if (e.key === 'Enter') press(k, true); }, onkeyup: off, onblur: off }, h('i'), icon(path), h('span', {}, t)), z = h('div', { class: `zone ${k > 0 ? 'pw' : 'bk'}`, 'aria-hidden': 'true' }); for (const e of [z, b]) lets.push(holding(e, on => { press(k, on); if (on) haptics.tap(); })); zones.push(z); return b; }, zones: HTMLElement[] = [];
  const pw = hold(1, 'Tracción', '<path d="M6 12l6-6 6 6M6 18l6-6 6 6"/>'), bk = hold(-1, 'Freno', '<path d="M6 6l6 6 6-6M6 12l6 6 6-6"/>'); addEventListener('blur', letGo, during()); document.addEventListener('visibilitychange', letGo, during());
  // Stopping guide: the arrow is where the train would stop with the brake held from now, against the mark on the platform.
  const gd = h('b'), gt = h('span'), ga = h('u'), guide = h('div', { class: 'guide', hidden: true }, h('div', {}, gd, gt), h('div', { class: 'trk', 'aria-hidden': 'true' }, h('i'), ga)), pin = h('div', { class: 'pin', hidden: true, 'aria-hidden': 'true' });
  const btn = (a: Record<string, unknown>, f: () => void, ...k: (Node | string)[]) => tap(h('button', a, ...k), () => { haptics.tap(); f(); }) as HTMLButtonElement; const doors = btn({}, () => g.doors(), 'Doors'); let mt = 0; const say = (t: string, s = 3.5) => { msg.textContent = t; msg.classList.add('on'); mt = s; };
  g.onSay = t => say(t); const Y = g.sim.sys, onOff = (v: boolean) => (v ? 'On' : 'Off'), T: [HTMLElement, () => [string, boolean, boolean?]][] = [];
  /** A control tile: tap to work it, shows its present position. The third state value marks something that needs attention. */
  const tile = (t: string, f: () => void, st: () => [string, boolean, boolean?], hold?: () => void) => { const e = hold ? h('button', { class: 'tile' }, h('span', {}, t), h('small')) : btn({ class: 'tile' }, () => { f(); paint(); }, h('span', {}, t), h('small')); if (hold) holding(e, on => (on ? f() : hold())); T.push([e, st]); { const a = (f as { act?: string }).act; if (a) e.dataset.act = a; } return e; }, act = (a: CabAction) => { const f = () => g.action(a); f.act = a as string; return f; };
  const paint = () => { for (const [e, st] of T) { const [t, on, hot] = st(); e.lastChild!.textContent = t; e.classList.toggle('on', on); e.classList.toggle('hot', !!hot); } };
  const group = (t: string, ...c: HTMLElement[]) => h('section', {}, h('h3', {}, t), h('div', {}, ...c)), dir = (t: string, w: 1 | 0 | -1, a = '') => { const e = tile(t, () => { const no = Y.setWay(w); if (no) say(no); }, () => [Y.reverser === w ? 'Selected' : '', Y.reverser === w]); if (a) e.dataset.act = a; return e; }, door = (i: 0 | 1) => (): [string, boolean] => [g.sim.doors[i] === 0 ? 'Closed' : g.sim.doors[i] === 1 ? 'Open' : 'Moving', g.sim.doors[i] > 0];
  const three = (v: number, a: string[]): [string, boolean] => [a[v], v > 0];
  const panel = h('div', { class: 'panel', id: 'panel', hidden: true },
    ...(g.cabPanel && !S.learn ? [group('Cab view', tile('Civia', () => {
      g.cabPanel!.enabled = !g.cabPanel!.enabled;
      g.setView(0);
    }, () => [g.cabPanel!.enabled ? 'Open Rails' : '3D', g.cabPanel!.enabled]))] : []),
    group('Power', tile('Battery', act('battery'), () => [onOff(Y.battery), Y.battery]), tile('Pantograph', act('panto'), () => [Y.pantoUp > .98 ? 'Raised' : Y.pantoUp < .02 ? 'Lowered' : 'Moving', Y.panto]), tile('Main breaker', act('breaker'), () => [Y.breaker ? 'Closed' : 'Open', Y.breaker]), tile('Compressor', act('compressor'), () => [`${Y.mainRes.toFixed(1)} bar${Y.compressorRunning ? ', filling' : ''}`, Y.compressor, Y.mainRes < 5])),
    group('Direction', dir('Forward', 1, 'reverser'), dir('Neutral', 0), dir('Reverse', -1), tile('Parking brake', act('parking'), () => [Y.parking ? 'Applied' : 'Released', Y.parking])),
    group('Driving', tile('Hold speed', act('cruise'), () => [Y.cruise === null ? 'Off' : `${Y.cruise} km/h`, Y.cruise !== null]), tile('Electric brake', act('dynamic'), () => [onOff(Y.dynamic), Y.dynamic]), tile('Sand', () => (Y.sand = true), () => [Y.slipping ? 'Wheels slipping' : 'Hold to use', Y.sand, Y.slipping], () => (Y.sand = false)), tile('Emergency brake', act('emergency'), () => [g.sim.emergency || Y.tripped ? 'Applied' : 'Ready', false, g.sim.emergency || Y.tripped])),
    group('Protection', tile('ASFA', act('asfa'), () => [onOff(Y.asfa), Y.asfa]), tile('ASFA braking', () => { feel.asfaBrakes = g.sim.asfa.brakes = !g.sim.asfa.brakes; saveFeel(); say(g.sim.asfa.brakes ? 'ASFA will brake the train if you miss a signal' : 'ASFA only warns'); }, () => [g.sim.asfa.brakes ? 'Can stop the train' : 'Warns only', g.sim.asfa.brakes]), tile('Pass at danger', act('override'), () => [g.sim.asfa.override > 0 ? `${Math.ceil(g.sim.asfa.override)} s left` : 'Ask permission', g.sim.asfa.override > 0]), tile('Acknowledge', act('asfaAck'), () => [Y.asfaAlert ? 'Press now' : 'Nothing to confirm', false, Y.asfaAlert]), tile('Rearmar freno', act('rearm'), () => [Y.tripped ? 'Needed' : 'Not needed', false, Y.tripped]), tile('Dead-man check', act('vigilance'), () => [onOff(Y.vigilance), Y.vigilance]), tile('Dead-man pedal', act('pedal'), () => [Y.vigilanceAlert ? 'Press now' : 'Tap to reset', false, Y.vigilanceAlert])),
    group('Doors', tile('Left', act('doorsL'), door(0)), tile('Right', act('doorsR'), door(1)), tile('Close all', act('doorsClose'), () => ['', false]), tile('Aislar puerta', act('isolate'), () => [g.sim.incidents.door === 'isolating' ? 'Working' : g.sim.incidents.door ? 'Needed' : g.sim.incidents.isolated ? 'Out of use' : 'Not needed', false, !!g.sim.incidents.door])),
    group('Lights', tile('Headlights', act('lights'), () => three(Y.head, ['Off', 'Dipped', 'Full'])), tile('Tail lights', act('tail'), () => [onOff(Y.tail), Y.tail]), tile('Cab', act('cabLight'), () => [onOff(Y.cabLight), Y.cabLight]), tile('Desk', act('deskLight'), () => [onOff(Y.deskLight), Y.deskLight]), tile('Passenger area', act('saloon'), () => three(Y.saloon, ['Off', 'Half', 'Full']))),
    group('Comfort and sound', tile('Wipers', act('wipers'), () => three(Y.wipers, ['Off', 'Slow', 'Fast'])), tile('Air conditioning', act('climate'), () => [onOff(Y.climate), Y.climate]), tile('Announce stop', act('announce'), () => ['', false]), tile('Announce doors', act('announceDoors'), () => ['', false])));
  const ctl = btn({ class: 'ic', 'aria-label': 'Train controls', 'aria-expanded': 'false', 'aria-controls': 'panel' }, () => { panel.hidden = !panel.hidden; ctl.setAttribute('aria-expanded', String(!panel.hidden)); root.classList.toggle('open', !panel.hidden); paint(); }, icon('<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.6"/><circle cx="8" cy="17" r="2.6"/>')); const need = btn({ class: 'need', hidden: true }, () => g.action(ask()[0]));
  const ask = (): [CabAction, string] => (Y.asfaAlert ? ['asfaAck', 'Reconocer señal'] : Y.vigilanceAlert ? ['pedal', 'Pisar pedal'] : Y.tripped && g.sim.v < .05 ? ['rearm', 'Rearmar freno'] : g.sim.incidents.door === 'stuck' && g.sim.doors[0] + g.sim.doors[1] === 0 ? ['isolate', 'Aislar puerta'] : Y.live && !Y.breaker ? ['breaker', 'Cerrar disyuntor'] : g.sim.incidents.motors < 1 ? ['breaker', 'Abrir disyuntor'] : g.sim.incidents.air ? ['compressor', 'Activar compresor'] : Y.slipping ? ['sand', 'Arenero'] : ['pedal', '']); const veil = h('div', { class: 'veil' });
  const cam = () => { veil.classList.remove('go'); void veil.offsetWidth; veil.classList.add('go'); g.setView(g.viewing + 1); say(`${VIEWS[g.viewing][0]} view`, 1.4); };
  const pause = () => { g.paused = true; letGo(); haptics.stop(); const d = h('dialog', { 'aria-label': 'Paused' }) as HTMLDialogElement, b = (t: string, f: () => void) => h('button', { class: 'btn', onclick: () => { f(); d.close(); } }, t); d.append(h('h2', {}, 'Paused'), h('div', { class: 'row', style: 'flex-wrap:wrap' }, b('Resume', () => {}), b(g.sim.auto ? 'Drive yourself' : 'Use autopilot', () => { g.sim.auto = !g.sim.auto; letGo(); root.classList.toggle('auto', g.sim.auto); }), b(g.audio?.muted ? 'Turn sound on' : 'Turn sound off', () => { if (g.audio) g.audio.muted = !g.audio.muted; }), b(root.classList.contains('clean') ? 'Show controls' : 'Hide controls', () => root.classList.toggle('clean')), b(feel.motion ? 'Turn cab movement off' : 'Turn cab movement on', () => { feel.motion = !feel.motion; saveFeel(); }), b(feel.haptics ? 'Turn phone vibration off' : 'Turn phone vibration on', () => { feel.haptics = !feel.haptics; if (!feel.haptics) haptics.stop(); saveFeel(); }), b('Emergency brake', () => g.sim.setEmergency()), h('button', { class: 'btn', onclick: () => { d.onclose = () => d.remove(); d.close(); summary(); } }, 'End journey')), h('p', { class: 'muted' }, 'Drag to look around and pinch to zoom. In the cab, tap switches on the desk, or open the train controls at the top. Keyboard: T opens the train controls, hold W to accelerate and S to brake, D doors, H horn, C view, P pause.')); d.onclose = () => { d.remove(); g.paused = false; }; document.body.append(d); d.showModal(); };
  /** The journey in figures, and each stop of it. */
  let watching = false, endTimer = 0;
  const outside = VIEWS.findIndex(v => v[1] === 1);
  const watch = () => {
    watching = true;
    root.classList.remove('clean', 'open');
    root.classList.add('watching');
    panel.hidden = true;
    g.setView(outside);
    g.paused = false;
  };
  const summary = () => {
    clearTimeout(endTimer);
    g.paused = true; letGo(); haptics.stop(); const r = report(g.sim), n = (v: string, t: string) => h('div', {}, h('b', {}, v), h('small', {}, t)), d = h('dialog', { class: 'sum', 'aria-label': 'Journey summary' }) as HTMLDialogElement, end = g.route.stations[g.route.stations.length - 1].name;
    const station = g.route.d.stations[g.route.stations.length - 1].name;
    const id = g.route.d.id as RouteId, back = (id.slice(0, -1) + (id.endsWith('R') ? 'F' : 'R')) as RouteId;
    const rank = (k: RouteId) => k === back ? 0 : k === ONWARD[id] ? 1 : 2;
    const on = r.done ? (__DEPARTURES__[station] ?? []).filter(k => k === back || open(k)).sort((a,b) => rank(a) - rank(b)) : [];
    const error = h('p', { role: 'alert', hidden: true });
    let changing = false;
    const choose = async (target: RouteId) => {
      if (changing) return;
      changing = true;
      d.querySelectorAll('button').forEach(b => b.disabled = true);
      try {
        await onward(g, target, station);
        d.onclose = null;
        d.remove();
      } catch {
        changing = false;
        d.querySelectorAll('button').forEach(b => b.disabled = false);
        error.hidden = false;
        error.textContent = 'Could not load this route. Try another departure.';
      }
    };
    d.append(h('h2', {}, r.done ? 'Fin de línea' : 'Journey summary'), h('div', { class: 'figs' }, n(String(r.score), 'score'), ...(r.punctual === null ? [] : [n(`${r.punctual}%`, 'on time, within 3 min')]), n(`${r.perfect} of ${r.stops}`, 'perfect stops'), ...(r.mean === null ? [] : [n(`${r.mean.toFixed(1)} m`, 'from the mark on average')]), n(`${r.km.toFixed(1)} km`, `in ${r.min} min`), n(String(r.carried), r.left ? `boarded, ${r.left} left behind` : 'passengers boarded'), ...(r.solved ? [n(String(r.solved), r.solved === 1 ? 'incident solved' : 'incidents solved')] : [])),
      r.rows.length ? h('div', { class: 'tab', tabindex: 0 }, h('table', {}, h('thead', {}, h('tr', {}, ...['Station', 'Due', 'Arrived', 'Punctuality', 'Stop'].map(t => h('th', { scope: 'col' }, t)))), h('tbody', {}, ...r.rows.map(x => h('tr', {}, h('td', {}, x.name), h('td', {}, x.due), h('td', {}, x.at || '–'), h('td', { class: x.late > 2 || x.state === 'Passed' ? 'bad' : '' }, x.state), h('td', { class: x.error !== null && Math.abs(x.error) < 1 ? 'good' : '' }, x.error === null ? '–' : `${Math.abs(x.error).toFixed(1)} m ${x.error >= 0 ? 'short' : 'long'}`)))))) : h('p', { class: 'muted' }, 'No stations reached yet.'),
      ...(r.done ? [
        h('button', { class: 'btn go outside', autofocus: true, onclick: () => d.close() }, 'Continue · Outside view'),
        h('h3', {}, `Next journey from ${end}`),
        h('div', { class: 'onward' }, ...on.map(target => {
          const line = LINES[target.slice(0, -1) as LineKey], to = line.ends[target.endsWith('R') ? 0 : 1];
          return h('button', { class: 'btn', 'data-route': target, onclick: () => void choose(target) },
            h('span', { class: 'badge', style: `--c:${line.color}` }, line.badge),
            target === back ? `Drive back to ${to}` : `To ${to}`);
        })), error,
      ] : []),
      h('div', { class: 'row' }, ...(r.done ? [] : [h('button', { class: 'btn', autofocus: true, onclick: () => d.close() }, 'Keep driving')]), h('button', { class: 'btn', onclick: () => location.reload() }, 'Back to menu')));
    d.oncancel = e => { if (changing) e.preventDefault(); };
    d.onclose = () => { d.remove(); if (r.done) watch(); else g.paused = false; };
    document.body.append(d);
    d.showModal();
  };
  const ct = h('span', { role: 'status' }), cn = h('small'), skip = h('button', { class: 'btn' }, 'Skip'), card = h('div', { class: 'card', hidden: true }, h('div', {}, cn, ct), skip), ring = h('div', { class: 'ring', hidden: true, 'aria-hidden': 'true' });
  const ib = h('span'), is = h('b'), info = h('div', { class: 'asfa', hidden: true, role: 'status' }, ib, is);
  const root = h('div', { class: 'hud' + (g.sim.auto ? ' auto' : ''), style: `--c:${L.color}` }, h('div', { class: 'next' }, h('span', { class: 'badge' }, L.badge), h('div', { style: 'min-width:0' }, name, sub)), info, h('div', { class: 'top' }, clk, ctl, btn({ class: 'ic', 'aria-label': 'Change view' }, () => cam(), icon('<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.4"/>')), btn({ class: 'ic', 'aria-label': 'Pause' }, () => pause(), icon('<path d="M9 5v14M15 5v14"/>'))), pin, guide, ...zones, bk, pw, sp, h('div', { class: 'act' }, need, doors), panel, msg, ring, card); root.append(h('div', { class: 'departures' },
    btn({ class: 'btn' }, () => g.setView(g.viewing === outside ? outside + 1 : outside), 'Change view'),
    btn({ class: 'btn go' }, summary, 'Next journey')));
  ui.replaceChildren(veil, root, h('div', { class: 'turn' }, 'Turn your phone sideways to drive.'));
  addEventListener('keydown', e => { if (document.querySelector('dialog') || e.repeat) return; const k = e.key.toLowerCase(); if (watching) {
      if (k === 'c') g.setView(g.viewing === outside ? outside + 1 : outside);
      if (k === 'escape' || k === 'p') summary();
      return;
    }
    if (k === 'd') g.doors(); else if (k === 't') ctl.click(); else if (k === ' ') g.action(Y.asfaAlert ? 'asfaAck' : 'pedal'); else if (k === 'c') cam(); else if (k === 'p' || k === 'escape') pause(); else if (k === 'h') g.setHorn(true); else if (k === 'arrowup' || k === 'arrowdown') { press(k === 'arrowup' ? 1 : -1, true); e.preventDefault(); } else if (k === 'w' || k === 's') press(k === 'w' ? 1 : -1, true); }, during()); addEventListener('keyup', e => { const k = e.key.toLowerCase(); if (k === 'h') g.setHorn(false); if (k === 'w' || k === 'arrowup') press(1, false); else if (k === 's' || k === 'arrowdown') press(-1, false); }, during()); drive();
  g.onEvent = e => { const n = e.stop?.st.name; if (e.type === 'doorsOpen') { const c = Math.abs(e.stop!.error ?? 0); const w = `${c.toFixed(1)} m ${e.stop!.error! > 0 ? 'short' : 'long'}`, k = g.sim.streak; say(`${n}. ${c < 1 ? `Perfect stop, ${w}${k > 1 ? `. ${k} in a row` : ''}` : c < 3 ? `Good stop, ${w}` : `Stopped ${w}`}`, 4.5); if (c < 1 && !g.sim.auto) haptics.tick(60); } else if (e.type === 'doorsReady' && !g.sim.auto) say('Cierra las puertas'); else if (e.type === 'doorHeld') say('Someone is holding a door'); else if (e.type === 'leftBehind') say(`${e.count} ${e.count === 1 ? 'passenger' : 'passengers'} left on the platform`, 4); else if (e.type === 'radio') say(e.text!, 6); else if (e.type === 'missed' && !g.sim.finished) say(`You passed ${n}`); else if (e.type === 'overspeed') say('Too fast. Brake now'); else if (e.type === 'emergency') say('Emergency brake'); else if (e.type === 'spad') say('Signal passed at danger'); else if (e.type === 'wrongSide') say('Doors opened away from the platform'); else if (e.type === 'end' || (e.type === 'missed' && g.sim.finished)) {
      say('Fin de línea', 4);
      const show = () => {
        if (!root.isConnected || watching) return;
        if (document.querySelector('dialog')) endTimer = window.setTimeout(show, 500);
        else summary();
      };
      endTimer = window.setTimeout(show, 3500);
    } };
  const teach = S.learn && !g.sim.auto ? lesson(g, { card, text: ct, count: cn, ring, tile: a => panel.querySelector<HTMLElement>(`[data-act=${a}]`) ?? undefined, power: pw, brake: bk, doors, panel: o => { if (panel.hidden === o) ctl.click(); }, panelOpen: () => !panel.hidden, said: () => haptics.tick(30) }) : null; root.classList.toggle('learning', !!teach); skip.onclick = () => { teach?.stop(); root.classList.remove('learning'); };
  if (S.cold && !S.learn && !g.sim.auto) { ctl.click(); say('Start with the battery', 5); } let stuck = 0;
  const coach = () => {
    const s = g.sim, d = s.distance, on = !s.auto && !s.leaving && !!s.stopNow && !s.finished && s.doorsClosed && s.dwell === 0, b = on ? s.brakingDistance() : 0, near = on && d < Math.max(220, b + s.v * 9); guide.hidden = !near; if (!near) return;
    const e = d - b, still = s.v < .05, braking = (s.pedal ?? 0) < 0, abs = Math.abs(d); // e: metres left over; positive stops short
    const cue = still ? (abs < 1 ? 'Perfect. Open the doors' : abs < 8 ? 'Close enough. Open the doors or edge closer' : d > 0 ? 'Move forward' : 'Too far. Set back in reverse') : s.sys.way < 0 ? 'Setting back' : e < -3 ? (braking ? 'Keep braking' : 'Brake now') : braking ? (e > s.v * .7 + 1 ? 'Ease off the brake' : 'Hold it there') : e < s.v * .5 + .3 ? 'Brake now' : e < s.v * 4 ? 'Get ready to brake' : 'Approaching';
    gd.textContent = `${abs < 10 ? d.toFixed(1) : Math.round(d)} m`; gt.textContent = cue; const x = -Math.sign(e) * Math.min(1, Math.sqrt(Math.abs(e) / 60)); ga.style.left = `${50 + x * 48}%`; guide.className = `guide${Math.abs(e) < 1 ? ' good' : cue === 'Brake now' || cue === 'Keep braking' ? ' hot' : ''}`;
  };
  let acc = 1; g.onFrame = (_, dt) => {
    const s = g.sim, v = s.v * 3.6; if (g.paused && !document.hidden && !document.querySelector('dialog')) { if (watching) g.paused = false; else pause(); }
    if (watching) return; if (mt > 0 && (mt -= dt) <= 0) msg.classList.remove('on');
    pw.style.setProperty('--f', String(Math.max(0, s.effort))); bk.style.setProperty('--f', String(Math.max(0, -s.effort)));
    { const at = guide.hidden || s.distance < 5 ? null : g.markAt(); pin.hidden = !at; if (at) { pin.style.transform = `translate(${at[0].toFixed(1)}px,${at[1].toFixed(1)}px)`; pin.textContent = `${Math.round(s.distance)} m`; } }
    teach?.frame(); if ((acc += dt) < .1) return; teach?.tick(acc); if (teach && !teach.live) root.classList.remove('learning'); acc = 0; const st = s.stopNow, d = s.distance; if (!panel.hidden) paint(); coach(); if (s.lever > .1 && s.v < .05 && !s.auto) { if ((stuck += .1) > .6 && Y.blocker) { say(Y.blocker, 1.2); } } else stuck = 0; const want = s.auto ? '' : ask()[1]; need.hidden = !want; need.textContent = want; { const f = s.asfa; info.hidden = s.auto || !f.info || f.info === 'Vía libre'; if (!info.hidden) { ib.textContent = f.info; is.textContent = f.control === null ? '' : `${Math.round(f.control)} km/h`; info.classList.toggle('over', f.control !== null && v > f.control + 3); } } name.textContent = st ? st.st.name : 'Fin de línea'; const late = st ? Math.round((s.time + Math.max(0, d) / Math.max(s.v, 14) - (st.due - 25)) / 60) : 0;
    sub.textContent = !st ? '' : s.atPlatform ? (s.incidents.door ? 'Puerta sin bloquear' : s.doorsClosed ? `Abre puertas · ${st.side < 0 ? 'izquierda' : 'derecha'}` : s.riders.off ? `${s.riders.off} bajan, ${s.riders.on} esperan` : s.riders.on ? `${s.riders.on} por subir` : s.ready ? 'Cierra las puertas' : 'Puertas abiertas') : `${d > 950 ? `${(d / 1000).toFixed(1)} km` : d < 0 ? `${Math.round(-d)} m de exceso` : `${Math.round(d)} m`}${late > 1 ? `, ${late} min de retraso` : ', en hora'}`;
    clk.textContent = g.clock; spd.textContent = String(Math.round(v)); lim.textContent = String(s.limit); { const x = s.signal, m = x ? Math.max(0, x.s - s.s) : -1; sd.textContent = m < 0 ? '' : m > 950 ? `${(m / 1000).toFixed(1)} km` : `${Math.round(m / 10) * 10} m`; const t = Math.max(0, Math.min(s.target, Math.floor(s.asfa.control ?? 999))); gs.textContent = s.atPlatform && !s.leaving ? '–' : String(t); gs.parentElement!.classList.toggle('slow', v > t + 3); } sp.classList.toggle('over', v > s.limit + 4); const a = s.aspect; sig.style.background = { green: '#4bd08b', yellow: '#a43620', red: '#ff4a3d' }[a]; sig.setAttribute('aria-label', `Next signal ${a}`);
    const open = Math.max(...s.doors) > 0; doors.disabled = !open && (!s.atPlatform || !Y.battery); doors.textContent = open ? 'Cerrar puertas' : 'Abrir puertas'; doors.classList.toggle('ready', s.atPlatform && Y.battery && (!open || s.ready));
  };
}
const qp = new URLSearchParams(location.search);
if (qp.has('line')) { Object.assign(S, { line: qp.get('line'), rev: qp.get('rev') === '1', start: Number(qp.get('start') ?? 0), train: qp.get('train') ?? S.train, hour: Number(qp.get('hour') ?? 13), auto: qp.get('auto') === '1', cold: qp.get('cold') === '1', learn: qp.get('learn') === '1', rain: qp.get('rain') === '1', snow: qp.get('snow') === '1', double: qp.get('double') === '1', weekend: qp.get('weekend') === '1', trouble: qp.get('trouble') === '1', quality: qp.get('q') ?? 'high', textures: qp.get('tex') ?? qp.get('q') ?? 'high', res: qp.get('res') ?? 'auto', fps: qp.get('fps') === '1' }); { const t = LINES[S.line as LineKey]?.trains; if (t && !t.includes(S.train)) S.train = t[0]; } void start(true); } else void menu();
