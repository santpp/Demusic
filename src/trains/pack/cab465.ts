import type { CabAction, CabState } from '../../types';

// Open Rails cab coordinates are specified on a 640 x 480 grid in Civia.cvf.
type Sprite = [
  string,
  CabAction | null,
  number,
  number,
  number,
  number,
  number,
  number,
  (s: CabState) => number,
];
const parts: Sprite[] = [
  ['regulador46X', 'lever', 403, 370, 86, 102, 5, 5, (s) => Math.round((1 + s.lever) * 11.5)],
  ['emergencia46X', 'emergency', 600, 437, 34, 42, 2, 1, (s) => +s.emergency],
  ['inversor46X', 'reverser', 383, 413, 34, 26, 3, 1, (s) => s.sys.reverser + 1],
  ['limpias46X', 'wipers', 194, 397, 24, 14, 2, 1, (s) => +s.wipers],
  ['faros46X', 'lights', 216, 410, 36, 8.5, 3, 1, (s) => s.sys.head],
  ['bocina46X', 'horn', 84, 444, 23, 17, 2, 1, (s) => +s.horn],
  ['pantografo46X', 'panto', 290, 395, 17, 10, 2, 1, (s) => +s.sys.panto],
  ['areneros46X', 'sand', 359, 395, 17, 10, 2, 1, (s) => +s.sys.sand],
  ['puertas46X', null, 414.5, 311.5, 39, 17, 1, 2, (s) => +!s.doorsLocked],
  ['cab46Xpuertasderechas', 'doorsR', 524, 462, 52, 18, 1, 2, (s) => +(s.doors[1] > 0.01)],
  ['cab46Xpuertasizquierdas', 'doorsL', 0, 462, 56, 18, 1, 2, (s) => +(s.doors[0] > 0.01)],
];

export class Cab465Panel {
  enabled = false;
  readonly canvas = document.createElement('canvas');
  private last = '';
  private constructor(private images: HTMLImageElement[]) {
    const c = this.canvas;
    c.width = 1280;
    c.height = 960;
    c.hidden = true;
    c.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none';
    c.getContext('2d')!.scale(2, 2);
  }

  static async load(view: HTMLCanvasElement) {
    const base = import.meta.env.BASE_URL + 'private/cab465/';
    async function read(name: string) {
      const img = new Image();
      img.src = base + name + '.png';
      await img.decode();
      return img;
    }
    try {
      const day = await read('cabciviafront');
      const panel = new Cab465Panel([
        day,
        ...(await Promise.all(['night-cabciviafront', ...parts.map((p) => p[0])].map(read))),
      ]);
      view.after(panel.canvas);
      return panel;
    } catch {
      return null;
    }
  }

  pick(x: number, y: number) {
    x *= 640 / innerWidth;
    y *= 480 / innerHeight;
    return (
      parts.find(
        ([, action, u, v, w, h]) => action && x >= u - 2 && x <= u + w + 2 && y >= v - 2 && y <= v + h + 2,
      )?.[1] ?? null
    );
  }

  paint(s: CabState) {
    const night = +(s.night > 0.48 && !s.cabLight);
    const frames = parts.map((p) => p[8](s));
    const key = [
      night,
      s.clock,
      Math.round(s.speed),
      s.sys.battery,
      s.sys.asfa,
      s.limit,
      s.sys.asfaAlert,
      ...frames,
    ].join('/');
    if (this.last === key) return;
    this.last = key;
    const c = this.canvas.getContext('2d')!;
    c.clearRect(0, 0, 640, 480);
    c.drawImage(this.images[night], 0, 0, 640, 480);
    parts.forEach(([, , x, y, w, h, cols, rows], i) => {
      const img = this.images[i + 2],
        sw = img.width / cols,
        sh = img.height / rows;
      const frame = frames[i];
      c.drawImage(img, (frame % cols) * sw, Math.floor(frame / cols) * sh, sw, sh, x, y, w, h);
    });
    if (!s.sys.battery) return;
    c.textAlign = 'center';
    c.font = 'bold 11px monospace';
    c.fillStyle = '#ffde53';
    c.fillText(String(Math.round(s.speed)), 224, 339);
    c.font = 'bold 7px monospace';
    c.fillStyle = '#b9ffcf';
    c.fillText(s.clock, 534, 325);
    if (s.sys.asfa) {
      c.fillStyle = '#11202b';
      c.fillRect(328, 301, 52, 40);
      c.fillStyle = s.sys.asfaAlert ? '#ffbf35' : '#d6f1e7';
      c.fillText('ASFA', 354, 312);
      c.font = 'bold 14px monospace';
      c.fillText(String(Math.round(s.limit)), 354, 331);
    }
  }
}
