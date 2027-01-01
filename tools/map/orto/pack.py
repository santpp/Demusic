"""Aerial photo of each 2 km square, cut for the game: pack.py <repo> <folder with x_y.jpg, 4096 px, from get.py> [x_y ...]
One file per square: u32 length, JSON index, then the pictures. Also holds roof colours and the trees seen in the photo."""
import sys, json, io, struct, os, base64
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
from concurrent.futures import ProcessPoolExecutor
R, J = sys.argv[1].rstrip('/'), sys.argv[2].rstrip('/'); D = R + '/public/data'; Image.MAX_IMAGE_PIXELS = None; Q = int(os.environ.get('Q', 24)) # 16 for the woods of the C-8b: everything has to fit in 256 MB
def rail():
    s = set()
    for r in ('C9F',) if os.environ.get('C9_ONLY') else ('C7F', 'C7R', 'C8F', 'C8R', 'C8BF', 'C8BR', 'C8SF', 'C8SR', 'MSF', 'MSR', 'C10F', 'C10R'):
        for x, y in line(json.load(open(f'{D}/{r}.json'))):
            for a in (-160, 0, 160):
                for b in (-160, 0, 160): s.add((int((x + a) // 512), int((y + b) // 512)))
    return s
def line(d): q = d['xyz']; return [(q[i] / 100, q[i + 1] / 100) for i in range(0, len(q), 24)]
def webp(im, q): b = io.BytesIO(); im.save(b, 'WEBP', quality=q, method=3 if os.environ.get('C9_ONLY') else 5); return b.getvalue()
def trees(a, house, seed):
    """Dark, rough, green spots of 2 to 9 m: [x, y, radius] in tile metres."""
    f = a.astype(np.float32); r, g, b = (nd.uniform_filter(f[..., i], 3) for i in range(3)); l = .3 * r + .59 * g + .11 * b
    rough = np.sqrt(np.maximum(nd.uniform_filter(f[..., 1] ** 2, 9) - nd.uniform_filter(f[..., 1], 9) ** 2, 0))
    m = (l < 104) & (g > r + 1) & (g - b > -1) & (rough > 3.5) & ~house; m = nd.binary_closing(m, iterations=1); m = nd.binary_opening(m, iterations=2) & ~house
    dt = nd.distance_transform_edt(m); s = nd.gaussian_filter(np.minimum(dt, 7), 1.5) - nd.gaussian_filter(l, 2) * .05 + np.random.default_rng(seed).random(dt.shape) * .02; pk = (s == nd.maximum_filter(s, 11)) & (dt >= 2)
    y, x = np.nonzero(pk); rr = np.clip(dt[y, x] * .5 + .7, 1.3, 4.6); return [(x[i] * .5, 512 - y[i] * .5, rr[i]) for i in range(len(x))]
def one(job):
    k, near = job; px, py = map(int, k.split('_')); im = Image.open(f'{J}/{k}.jpg').convert('RGB'); P = json.load(open(f'{D}/packs/{k}.json')); idx = {'t': {}}; blob = []; n = 0; cnt = [0, 0]
    def put(b):
        nonlocal n; blob.append(b); n += len(b); return [n - len(b), len(b)]
    idx['o'] = put(webp(im.resize((768, 768), Image.LANCZOS), 26))
    for t, d in P.items():
        tx, ty = map(int, t.split('_')); ox = (tx - px * 4) * 1024; oy = (3 - (ty - py * 4)) * 1024; c = im.crop((ox, oy, ox + 1024, oy + 1024)); a = np.asarray(c); H = Image.new('1', (1024, 1024)); dr = ImageDraw.Draw(H); roof = bytearray()
        for b in d['b']:
            q = [(b[i] / 5, 1024 - b[i + 1] / 5) for i in range(2, len(b) - 1, 2)]; dr.polygon(q, fill=1); X = [p[0] for p in q]; Y = [p[1] for p in q]; x0, x1, y0, y1 = max(0, int(min(X))), min(1023, int(max(X)) + 1), max(0, int(min(Y))), min(1023, int(max(Y)) + 1); col = (0, 0, 0)
            if x1 - x0 > 1 and y1 - y0 > 1:
                M = Image.new('1', (x1 - x0, y1 - y0)); ImageDraw.Draw(M).polygon([(p[0] - x0, p[1] - y0) for p in q], fill=1); v = a[y0:y1, x0:x1][np.asarray(M)]
                if len(v) > 5: L = v.sum(1); v = v[L >= np.median(L)]; col = tuple(int(z) for z in np.median(v, 0))
            roof += bytes(col)
        T = trees(a, nd.binary_dilation(np.asarray(H), iterations=1), abs(tx * 131 + ty)); g = np.random.default_rng(7); T.sort(key=lambda p: -p[2] - g.random() * 2.5); T = T[:1100]; g.shuffle(T); cnt[0] += len(T); cnt[1] += 1
        w = struct.pack(f'<{len(T) * 3}H', *[v for x, y, r in T for v in (int(x * 100), int(max(0, y) * 100), int(r * 100))])
        near_ = (tx, ty) in near; idx['t'][t] = {'i': put(webp(c, Q) if near_ else webp(c.resize((512, 512), Image.LANCZOS), Q)), 'r': base64.b64encode(bytes(roof)).decode(), 't': base64.b64encode(w).decode()}
    h = json.dumps(idx, separators=(',', ':')).encode(); h += b' ' * (-(len(h) + 4) % 4); os.makedirs(f'{D}/orto', exist_ok=True); open(f'{D}/orto/{k}.bin', 'wb').write(struct.pack('<I', len(h)) + h + b''.join(blob)); return k, 4 + len(h) + n, cnt[0] // max(1, cnt[1])
if __name__ == '__main__':
    near = rail(); K = sys.argv[3:] or sorted(f[:-4] for f in os.listdir(J) if f.endswith('.jpg') and not os.path.exists(f'{D}/orto/{f[:-4]}.bin')); tot = 0
    with ProcessPoolExecutor(4) as ex:
        for k, n, c in ex.map(one, [(k, near) for k in K]): tot += n; print(k, n // 1024, 'KB', c, 'trees per tile', flush=True)
    print('total MB', tot / 1048576, 'near tiles', len(near))
