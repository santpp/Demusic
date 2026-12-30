"""Reads the messages with a generic synthetic voice and packs them: voz.py <model folder> <frases.json> <out folder>
The model is Supertonic 3 (OpenRAIL-M) through sherpa-onnx, speaker 0, picked for clarity alone. It is nobody's cloned voice: no recording of a real announcer goes in."""
import json, os, subprocess, sys, tempfile, wave
import numpy as np, sherpa_onnx as s
M, F, O = sys.argv[1:4]; msgs = json.load(open(F)); texts = sorted({p[0] for m in msgs.values() for p in m})
k = s.OfflineTtsSupertonicModelConfig(*[f'{M}/{f}' for f in ('duration_predictor.onnx', 'text_encoder.onnx', 'vector_estimator.onnx', 'vocoder.onnx', 'tts.json', 'unicode_indexer.bin', 'voice.bin')])
tts = s.OfflineTts(s.OfflineTtsConfig(model=s.OfflineTtsModelConfig(supertonic=k, num_threads=3)))
# the small ceiling loudspeakers of the train: no bass, a forward middle, soft top
PA = 'highpass=f=260:p=2,equalizer=f=1900:t=q:w=0.9:g=4,lowpass=f=6500,acompressor=threshold=0.1:ratio=2.5:attack=6:release=120,alimiter=limit=0.8'
blob, parts = b'', []
with tempfile.TemporaryDirectory() as t:
    for x in texts:
        g = s.GenerationConfig(); g.sid = 0; g.speed = .95; g.num_steps = 12; g.extra = {'lang': 'es'}; a = tts.generate(x, g); d = np.array(a.samples)
        on = np.flatnonzero(abs(d) > .012); d = d[max(0, on[0] - 900):on[-1] + 2600]; e = min(1200, len(d)); d[-e:] *= np.linspace(1, 0, e); d *= .11 / np.sqrt((d ** 2).mean())
        w = wave.open(f'{t}/a.wav', 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(a.sample_rate); w.writeframes((np.clip(d, -1, 1) * 32767).astype('<i2').tobytes()); w.close()
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f'{t}/a.wav', '-af', PA, '-ar', '32000', '-b:a', '80k', f'{t}/a.mp3'], check=True); b = open(f'{t}/a.mp3', 'rb').read(); parts.append([len(blob), len(b)]); blob += b; print(x, round(len(d) / a.sample_rate, 1), flush=True)
json.dump({'parts': parts, 'says': {k: [[texts.index(p), q] for p, q in m] for k, m in msgs.items()}}, open(f'{O}/voz.json', 'w'), ensure_ascii=False, separators=(',', ':')); open(f'{O}/voz.bin', 'wb').write(blob)
