"""Soundtrack for the 10-second cut. Every sound is synthesised, no samples."""
import numpy as np, sys
from pathlib import Path
src = Path(__file__).resolve().parent.parent / "one-idea-six-cuts/scripts/audio.py"
code = src.read_text(encoding="utf8"); g = {"__file__": str(src), "__name__": "lib"}
exec(compile(code[:code.index("# ---------- voice")] + code[code.index("class Mix"):code.index("def lay(")], "lib", "exec"), g)
SR, pluck, tick, thump, scrape, Mix, master, env = (g[k] for k in "SR pluck tick thump scrape Mix master env".split())
D = 146.83; DUR = 10.0; m = Mix(DUR); fx = lambda x, t, v=1: m.add("fx", x, t, v)
S = [0, 1.5, 3.0, 4.25, 6.25, 8.0]                       # shot starts, same as shots.py
def low(x, n): return np.convolve(x, np.ones(n) / n, "same")
def verb(x, d=1.6, mix=.35):
    r = np.random.default_rng(3); n = int(d * SR); ir = r.normal(size=n) * np.exp(-np.arange(n) / SR / (d / 4)); ir = low(ir, 6); L = len(x) + n
    w = np.fft.irfft(np.fft.rfft(x, L) * np.fft.rfft(ir, L), L); w /= np.abs(w).max() + 1e-9; y = np.zeros(L); y[:len(x)] = x; return y * (1 - mix) + w * mix
def sweep(dur, up=True):
    n = int(dur * SR); x = np.random.default_rng(5).normal(size=n); a, b = low(x, 90), low(x, 8); k = np.linspace(0, 1, n) ** 2; k = k if up else k[::-1]; return (a * 4 * (1 - k) + b * k) * k * .5
t = np.arange(int(DUR * SR)) / SR
m.bed += .055 * (np.sin(2 * np.pi * 36.7 * t) + .6 * np.sin(2 * np.pi * 73.4 * t + np.sin(t * .8))) * np.minimum(1, t / 1.2) * (1 - .8 * ((t > S[2]) & (t < S[3] + 1.1)))
fx(verb(pluck(D, 2.4, damp=.998), 2.2, .45), .12, .62); fx(verb(pluck(D * 2, 1.6), 2, .5), .85, .22)
for i, h in enumerate((2, 2.5, 3, 4, 5, 6)): fx(verb(pluck(D * h, 1.2, damp=.997), 1.6, .4), S[1] + .04 + i * .22, .34)
fx(thump(90, 38, .3), S[2], .5); fx(pluck(D * 1.18, 1.3, slack=True), S[2] + .03, .75); fx(pluck(D * 1.13, 1, slack=True), S[2] + .06, .4)
k0, k1 = S[3] + .35, S[3] + 1.17                         # the key turns between these two moments
for i in range(9): fx(tick(1500 + 90 * i, .008), k0 + .06 + (k1 - k0 - .12) * (i / 8) ** .85, .16 + .02 * i)
fx(scrape(.7) * .5, k0, .35); fx(tick(2300, .02), k1, 1.0); fx(thump(210, 90, .05), k1, .8)
n = int(1.2 * SR); u = np.arange(n) / SR; f = D * 2 * (1 - .13 * np.clip(1 - u / .62, 0, 1) ** 1.5); ph = 2 * np.pi * np.cumsum(f) / SR
fx(sum(np.sin(ph * h) / h ** 1.4 for h in range(1, 7)) * np.minimum(1, u / .02) * np.exp(-u / 1.1) * .2, k0 + .1, .5)
fx(verb(pluck(D * 2, 1.4, damp=.9985), 1.8, .4), k1 + .02, .8); fx(sweep(.55), S[4] - .55, .5)
b = .25
for i in range(8): 
    q = S[4] + i * b; 
    if q >= S[5] - .1: break
    if i % 2 == 0: fx(thump(140, 42, .22), q, 1.0)
    fx(pluck(D * (2, 3, 4, 3, 5, 4, 6, 5)[i], .7), q, .38); fx(tick(5200, .006), q + b / 2, .25)
q, gap = S[4], .15
while q < S[5]: fx(tick(3900, .004), q, .13); q += gap; gap = max(.028, gap * .93)   # freewheel speeding up
fx(thump(120, 34, .5), S[5], 1.1)
for i, h in enumerate((1, 2, 2.5, 3, 4)): fx(verb(pluck(D * h, 2.0, damp=.9988), 2.2, .45), S[5] + i * .035, .42)
fx(tick(2300, .02), S[5] + .62, .5)
x = m.out(); x[-int(.5 * SR):] *= np.linspace(1, 0, int(.5 * SR)); master(x, Path(__file__).parent / "out/sound.wav"); print("sound ok")
