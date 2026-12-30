"""Lifts the inverter's own voice out of a recording of the train and leaves the cab, the hiss and everything else behind.
voice.py <in.wav> <out.wav> pull|brake   (numpy, scipy; 16 bit mono or stereo in, mono out)"""
import sys, numpy as np
from scipy.io import wavfile
from scipy.signal import stft, istft
from scipy.ndimage import median_filter, uniform_filter1d
# pulse frequency along each recording, as in src/audio/inverter.ts
LAW = {'pull': ([0, .25, .45, .62, .8, 1.05, 1.2, 1.3, 3, 5.2, 6, 10.1, 14], [300, 322, 368, 430, 516, 645, 750, 828, 880, 945, 1000, 1003, 1003]), 'brake': ([0, 1.4, 6.4, 10.05, 11.2, 12], [1000, 957, 897, 828, 300, 300])}[sys.argv[3]]
PART = [1, 1.5, 2, 2.38, 2.57, 2.83, 3, 3.5, 4, 4.5, 5, 5.5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16]
r, x = wavfile.read(sys.argv[1]); x = x / 32768.; x = x if x.ndim == 1 else x.mean(1)
def lift(n):
    F, T, Z = stft(x, r, nperseg=n, noverlap=n * 7 // 8); A = abs(Z); f0 = np.interp(T, *LAW); slope = abs(np.gradient(f0, T))
    comb = np.zeros_like(A)
    for q in PART: # a tone and the shoulders that make it a machine and not a flute
        w = np.maximum(22 + .008 * f0 * q, slope * q * n / r * .6); comb = np.maximum(comb, np.exp(-.5 * ((F[:, None] - f0 * q) / w) ** 2))
    floor = uniform_filter1d(median_filter(A, (max(9, int(260 / F[1])) | 1, 1)), 9, axis=1); keep = np.clip((A / (floor + 1e-9) - 1.25) / 1.6, 0, 1); keep = uniform_filter1d(keep, 3, axis=1)
    return istft(Z * comb * keep, r, nperseg=n, noverlap=n * 7 // 8)[1][:len(x)]
long, short = lift(1024), lift(320); t = np.arange(len(x)) / r; n = min(len(long), len(short), len(x)); fast = np.clip((1.35 - t) / .1, 0, 1) if sys.argv[3] == 'pull' else np.clip((t - 10) / .1, 0, 1)
y = long[:n] * (1 - fast[:n]) + short[:n] * fast[:n] # the quick sweep needs the shorter window
wavfile.write(sys.argv[2], r, (np.clip(y, -1, 1) * 32767).astype('int16'))
print(sys.argv[3], 'peak', abs(y).max(), 'rms dB in/out', *(round(20 * np.log10(np.sqrt((q ** 2).mean())), 1) for q in (x, y)))
