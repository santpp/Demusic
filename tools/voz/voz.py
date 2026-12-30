"""Reads the messages with a generic synthetic voice and packs them: voz.py <model folder> <frases.json> <out folder> <folder for the raw phrases>
The model is Supertonic 3 (OpenRAIL-M) through sherpa-onnx, speaker 0, picked for clarity alone. It is nobody's cloned voice: no recording of a real announcer goes in."""
import hashlib, json, os, re, subprocess, sys, wave
import numpy as np
M, F, O, RAW = sys.argv[1:5]; msgs = json.load(open(F)); texts = sorted({p[0] for m in msgs.values() for p in m}); os.makedirs(RAW, exist_ok=True); R = 44100
raw = lambda x: f'{RAW}/{hashlib.sha1(x.encode()).hexdigest()[:12]}'
todo = [x for x in texts if not os.path.exists(raw(x) + '.npy')]
if todo:
    import sherpa_onnx as s
    k = s.OfflineTtsSupertonicModelConfig(*[f'{M}/{f}' for f in ('duration_predictor.onnx', 'text_encoder.onnx', 'vector_estimator.onnx', 'vocoder.onnx', 'tts.json', 'unicode_indexer.bin', 'voice.bin')])
    tts = s.OfflineTts(s.OfflineTtsConfig(model=s.OfflineTtsModelConfig(supertonic=k, num_threads=3)))
    for x in todo: g = s.GenerationConfig(); g.sid = 0; g.speed = .9; g.num_steps = 10; g.extra = {'lang': 'es'}; a = tts.generate(x, g); assert a.sample_rate == R; np.save(raw(x), np.array(a.samples, np.float32)); print(x, flush=True)

SIB = re.compile(r'ch|x|s(?! r)|z|c(?=[eiéí])|\bc\b'); SOFT = re.compile(r'z|c')  # an s before r is not heard; a lone C is the letter's name
def hisses(d):
    """Stretches where the energy above 4.5 kHz stands out: the s, z, ch and x of the phrase, in order."""
    n, h = 1024, 128; f = np.fft.rfftfreq(n, 1 / R); w = np.hanning(n); P = np.array([abs(np.fft.rfft(d[a:a + n] * w)) ** 2 for a in range(0, len(d) - n, h)]); hi = 10 * np.log10(P[:, f > 4500].sum(1) + 1e-9); lo = 10 * np.log10(P[:, (f > 150) & (f < 3500)].sum(1) + 1e-9)
    on = (hi > np.percentile(hi, 98) - 15) & (hi - lo > -9); out = []; a = None
    for i, v in enumerate([*on, False]):
        if v and a is None: a = i
        if not v and a is not None:
            if out and a - out[-1][1] < 6: out[-1][1] = i
            else: out.append([a, i])
            a = None
    return [(a * h + n // 2 - h, b * h + n // 2) for a, b in out if (b - a) * h > .03 * R]
def castilian(x, d):
    """The model says z as s. Between the two the ear goes by the hiss: a z is the same breath, weaker and without the whistle."""
    t = x.lower(); m = list(SIB.finditer(t)); H = hisses(d)
    if not SOFT.search(''.join(q[0] for q in m if q[0] != 'ch')): return d, 0
    # where each sound should fall: letters take their time and commas a pause; then the best pairing in order, either side may leave some out
    c = np.cumsum([0] + [{' ': .25, ',': 3.2, ':': 3, '.': 0, 'h': .1}.get(q, 1) for q in t]); on = np.flatnonzero(abs(d) > .012); e = np.array([(c[q.start()] + c[q.end()]) / 2 for q in m]) / c[-1] * (on[-1] - on[0]) + on[0]; h = np.array([(a + b) / 2 for a, b in H])
    for _ in range(4):
        n, k = len(e), len(h); D = np.zeros((n + 1, k + 1)); D[:, 0] = np.arange(n + 1) * .16; D[0, :] = np.arange(k + 1) * .3; at = lambda i, j: abs(e[i] - h[j]) / R
        for i in range(n):
            for j in range(k): D[i + 1, j + 1] = min(D[i, j] + at(i, j), D[i, j + 1] + .16, D[i + 1, j] + .3)
        P = []; i, j = n, k
        while i and j:
            if np.isclose(D[i, j], D[i - 1, j - 1] + at(i - 1, j - 1)): i -= 1; j -= 1; P.append((i, j))
            elif np.isclose(D[i, j], D[i - 1, j] + .16): i -= 1
            else: j -= 1
        P.reverse(); worst = max((at(*p) for p in P), default=0); e = e + np.interp(e, [e[i] for i, _ in P], [h[j] - e[i] for i, j in P]) if P else e
    L = [False] * k
    for i, j in P: L[j] = m[i][0] in 'zc'
    got = {i for i, _ in P}
    for i, j in P:  # "líneas C": one long hiss holds both, and its second half is the C
        if m[i][0] == 's' and i + 1 < n and i + 1 not in got and m[i + 1][0] in 'zc' and m[i + 1].start() - m[i].end() < 2: a, b = H[j]; H.append((a + (b - a) * 2 // 5, b)); L.append(True)
    if '-v' in sys.argv: print(x, ' '.join(f'{m[i][0]}{i}@{h[j] / R:.2f}' for i, j in P), f'{len(P)} of {n}, {k} heard', f'{worst:.2f}')
    g = np.zeros(len(d))
    for z, (a, b) in zip(L, H):
        if z: g[max(0, a - 500):b + 500] = 1
    e = np.hanning(661); g = np.convolve(g, e / e.sum(), 'same'); X = np.fft.rfft(d); f = np.fft.rfftfreq(len(d), 1 / R); soft = np.fft.irfft(X * np.interp(f, [0, 1200, 3000, 5000, 9000, 22050], [1, .8, .3, .16, .14, .1]), len(d))
    return d * (1 - g) + soft * g, n - len(P)

# the small ceiling loudspeakers of the train: no bass, a forward middle, soft top
PA = 'highpass=f=260:p=2,equalizer=f=1900:t=q:w=0.9:g=4,lowpass=f=7500,acompressor=threshold=0.1:ratio=2.5:attack=6:release=120,alimiter=limit=0.8'
blob, parts, miss = b'', [], []
for x in texts:
    d, k = castilian(x, np.load(raw(x) + '.npy').astype(float)); miss += [x] if k > 1 else []
    on = np.flatnonzero(abs(d) > .012); d = d[max(0, on[0] - 900):on[-1] + 2600]; e = min(1200, len(d)); d[-e:] *= np.linspace(1, 0, e); d *= .11 / np.sqrt((d ** 2).mean())
    w = wave.open(raw(x) + '.wav', 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(R); w.writeframes((np.clip(d, -1, 1) * 32767).astype('<i2').tobytes()); w.close()
    b = subprocess.run(['ffmpeg', '-v', 'error', '-i', raw(x) + '.wav', '-af', PA, '-ar', '32000', '-b:a', '80k', '-f', 'mp3', '-'], check=True, capture_output=True).stdout; parts.append([len(blob), len(b)]); blob += b
json.dump({'parts': parts, 'says': {k: [[texts.index(p), q] for p, q in m] for k, m in msgs.items()}}, open(f'{O}/voz.json', 'w'), ensure_ascii=False, separators=(',', ':')); open(f'{O}/voz.bin', 'wb').write(blob)
print(len(texts), 'phrases; two or more sounds not found in:', miss)
