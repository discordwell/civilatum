# Speech regions of a real recording, judged by voicing (independent of the meter's code): 40 ms frames every 10 ms
# at 16 kHz, rumble under 90 Hz removed; a frame is voiced when its normalized autocorrelation peaks over 0.5 at a lag of 75..400 Hz and it is
# within 35 dB of the loud frames. Voiced frames closer than 300 ms join into one region (a pause the meter's 400 ms
# hangover would bridge anyway), regions under 100 ms are dropped, and each is widened by 50 ms for the consonants
# at its edges. Prints JSON [[start, end], ...] in seconds.
#   python3 -I vad.py <file.wav>
import json, sys, wave
import numpy as np
w = wave.open(sys.argv[1]); sr = w.getframerate(); n = w.getnframes()
x = np.frombuffer(w.readframes(n), dtype=np.int16).astype(np.float64) / 32768
if w.getnchannels() > 1: x = x.reshape(-1, w.getnchannels()).mean(1)
k = sr // 16000
x = np.convolve(x, np.ones(k) / k, mode='same')[::k]; sr = 16000
X = np.fft.rfft(x); X[: int(90 * len(x) / sr)] = 0; x = np.fft.irfft(X, len(x))  # rumble and hum out
win, hop = 640, 160
f = (len(x) - win) // hop
idx = np.arange(win)[None, :] + hop * np.arange(f)[:, None]
fr = x[idx] * np.hanning(win)
db = 10 * np.log10(np.mean(fr ** 2, 1) + 1e-12)
spec = np.fft.rfft(fr, 2 * win)
ac = np.fft.irfft(np.abs(spec) ** 2)[:, :win]
ac = ac / (ac[:, :1] + 1e-12)
lo, hi = sr // 400, sr // 75
r = ac[:, lo:hi].max(1)
edge = ac[:, lo:hi].argmax(1) == 0  # a peak at the shortest lag is low noise, not a pitch
voiced = (r > 0.5) & ~edge & (db > np.percentile(db, 95) - 35)
regs = []
i = 0
while i < f:
    if voiced[i]:
        j = i
        while j < f and voiced[j]: j += 1
        if regs and i - regs[-1][1] < 30: regs[-1][1] = j
        else: regs.append([i, j])
        i = j
    else: i += 1
dur = len(x) / sr
out = [[max(0, (a - 5) / 100 + 0.02), min(dur, (b + 5) / 100 + 0.02)] for a, b in regs if b - a >= 10]
print(json.dumps([[round(a, 2), round(b, 2)] for a, b in out]))
