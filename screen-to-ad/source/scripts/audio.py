"""Voice, effects and music for the ad. All of it is generated here: Kokoro-82M (Apache-2.0) for the voice, numpy for the rest."""
import difflib, json, math, os, re, subprocess, sys
from pathlib import Path
import numpy as np, soundfile as sf

ROOT = Path(__file__).resolve().parent.parent
SR, FPS = 48000, 30
rng = np.random.default_rng(7)
brand = json.loads((ROOT / "script.json").read_text(encoding="utf8"))
MODELS = Path(os.environ.get("KOKORO_DIR", Path.home() / ".cache/hyperframes/tts"))

# ---------- synth ----------
def env(n, a=0.002, d=0.2):
    t = np.arange(n) / SR
    return np.minimum(1, t / a) * np.exp(-t / d)

def pluck(freq, dur=1.4, bright=0.5, damp=0.996, slack=False):
    """Karplus-Strong string. A slack spoke loses energy fast and wobbles in pitch."""
    n, p = int(dur * SR), int(SR / freq)
    buf = rng.uniform(-1, 1, p)
    for _ in range(1 if bright > 0.6 else 3):
        buf = (buf + np.roll(buf, 1)) / 2
    out = np.empty(n)
    if slack:
        damp = 0.975
    for i in range(n):
        j = i % p
        out[i] = buf[j]
        buf[j] = damp * 0.5 * (buf[j] + buf[(j + 1) % p])
    if slack:  # buzz against the crossing spoke
        t = np.arange(n) / SR
        out += 0.25 * np.sign(np.sin(2 * np.pi * freq * 0.5 * t)) * np.exp(-t / 0.09)
    out *= np.minimum(1, np.arange(n) / (0.001 * SR))
    return out / (np.abs(out).max() + 1e-9)

def tick(freq=3200, d=0.012):
    n = int(0.08 * SR); t = np.arange(n) / SR
    return (rng.uniform(-1, 1, n) * 0.5 + np.sin(2 * np.pi * freq * t)) * env(n, 0.0004, d)

def scrape(dur=0.16):
    n = int(dur * SR); x = np.diff(rng.uniform(-1, 1, n + 1))
    return x * np.hanning(n) * 0.6

def thump(f0=120, f1=46, d=0.16):
    n = int(0.5 * SR); t = np.arange(n) / SR
    f = f1 + (f0 - f1) * np.exp(-t / 0.03)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, 0.001, d)

def paper():
    n = int(0.09 * SR); x = np.convolve(rng.uniform(-1, 1, n), np.ones(5) / 5, "same")
    return x * env(n, 0.001, 0.022) * 1.6

# ---------- voice ----------
_k = None
def speak(text):
    global _k
    if _k is None:
        from kokoro_onnx import Kokoro
        m = next(MODELS.rglob("kokoro*.onnx")); v = next(MODELS.rglob("voices*.bin"))
        _k = Kokoro(str(m), str(v))
    a, sr = _k.create(text, voice=brand["voice"]["id"], speed=brand["voice"]["speed"], lang="en-us")
    x = np.interp(np.arange(int(len(a) * SR / sr)) * sr / SR, np.arange(len(a)), a)
    loud = np.flatnonzero(np.abs(x) > 0.012)
    return x[max(0, loud[0] - 480): loud[-1] + 1900]

_w = None
def word_times(x, text):
    """Real word timings from Whisper, mapped onto the approved script text."""
    global _w
    words, dur = text.split(), len(x) / SR
    if _w is None:
        from faster_whisper import WhisperModel
        _w = WhisperModel("base.en", device="cpu", compute_type="int8", cpu_threads=2)
    x16 = np.interp(np.arange(int(dur * 16000)) / 16000, np.arange(len(x)) / SR, x).astype("float32")
    segs, _ = _w.transcribe(x16, word_timestamps=True, initial_prompt=text)
    heard = [w for s in segs for w in s.words]
    norm = lambda w: re.sub(r"[^a-z0-9]", "", w.lower())
    t = [None] * len(words)
    for i, j, n in difflib.SequenceMatcher(None, [norm(w) for w in words], [norm(h.word) for h in heard], autojunk=False).get_matching_blocks():
        for k in range(n): t[i + k] = [float(heard[j + k].start), float(heard[j + k].end)]
    matched = sum(x is not None for x in t) / len(words)
    i = 0
    while i < len(words):  # words Whisper spelled differently ("30" for "Thirty") share the gap by length
        if t[i] is not None: i += 1; continue
        k = i
        while k < len(words) and t[k] is None: k += 1
        a, b = (t[i - 1][1] if i else 0.0), (t[k][0] if k < len(words) else dur)
        c = np.cumsum([0] + [len(w) + 1 for w in words[i:k]]); c = a + (b - a) * c / c[-1]
        for q in range(i, k): t[q] = [float(c[q - i]), float(c[q - i + 1])]
        i = k
    return [{"w": w, "s": x[0], "e": x[1]} for w, x in zip(words, t)], round(matched, 2)

# ---------- mix ----------
class Mix:
    def __init__(self, dur): self.v = np.zeros(int(dur * SR)); self.fx = self.v.copy(); self.bed = self.v.copy()
    def add(self, bus, x, t, g=1.0):
        b = getattr(self, bus); i = int(t * SR); n = min(len(x), len(b) - i)
        if n > 0 and i >= 0: b[i:i + n] += x[:n] * g
    def out(self):
        w = int(0.12 * SR); e = np.convolve(np.abs(self.v), np.ones(w) / w, "same")
        duck = 1 - 0.62 * np.clip(e / 0.05, 0, 1)
        m = self.v * 1.0 + self.fx * (0.55 + 0.45 * duck) + self.bed * duck
        k = int(0.25 * SR); m[-k:] *= np.linspace(1, 0, k)
        return np.tanh(m * 1.1)

def master(x, path):
    tmp = path.with_suffix(".raw.wav"); sf.write(tmp, np.stack([x, x], 1) / max(1, np.abs(x).max()), SR)
    L = brand["loudness"]["integrated"]; base = f"loudnorm=I={L}:TP=-1.5:LRA=11"
    r = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(tmp), "-af", base + ":print_format=json", "-f", "null", "-"], capture_output=True, text=True).stderr
    j = json.loads(r[r.rindex("{"): r.rindex("}") + 1])
    f = f"{base}:measured_I={j['input_i']}:measured_TP={j['input_tp']}:measured_LRA={j['input_lra']}:measured_thresh={j['input_thresh']}:offset={j['target_offset']}:linear=true"
    subprocess.run(["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", "-i", str(tmp), "-af", f, "-ar", str(SR), str(path)], check=True)
    tmp.unlink()

def lay(piece, gaps, start=0.25):
    t, lines = start, []
    for l in piece["vo"]:
        t += gaps.get(l["id"], 0.2)
        x = speak(l["text"]); w, ok = word_times(x, l["text"])
        lines.append({"id": l["id"], "text": l["text"], "start": t, "end": t + len(x) / SR, "aligned": ok,
                      "words": [{"w": q["w"], "s": t + q["s"], "e": t + q["e"]} for q in w], "_x": x})
        t += len(x) / SR
    return lines, t


NOTE = lambda n: 440 * 2 ** ((n - 69) / 12)
CHORDS = [[50, 57, 62, 66], [47, 54, 62, 66], [43, 55, 59, 62], [45, 57, 61, 64]]  # D, Bm, G, A

lines, end = lay(brand, {"hook": 0.55, "walk": 0.5, "ring": 0.45, "tour": 0.85, "desk": 0.45, "end": 0.5}, start=0.1)
L = {l["id"]: l for l in lines}; W = lambda i, w: next(q for q in L[i]["words"] if q["w"].lower().startswith(w))
dur = end + 1.5; m = Mix(dur)
c = {"walk": L["walk"]["start"] - 0.35, "sort": W("walk", "sorts")["s"] + 0.1, "ring": L["ring"]["start"] - 0.15, "six": W("ring", "six")["s"],
     "tour": L["tour"]["start"] - 0.6, "pick": W("tour", "time")["e"] - 0.05, "tap": W("tour", "tap")["e"] + 0.05, "booked": W("tour", "booked")["s"],
     "desk": L["desk"]["start"] - 0.2, "sees": W("desk", "sees")["s"], "end": L["end"]["start"] - 0.2}
for l in lines: m.add("v", l["_x"], l["start"])
for k in ("walk", "ring", "tour", "desk", "end"): m.add("fx", thump(110, 46, 0.22), c[k], 0.6)
for i in range(5): m.add("fx", tick(1500 + 160 * i, 0.012), c["sort"] + i * 0.055, 0.25)
for k in ("pick", "tap"): m.add("fx", tick(2100, 0.02), c[k], 0.5)
for i, n in enumerate((74, 78, 81)): m.add("fx", pluck(NOTE(n), 1.4), c["booked"] + i * 0.07, 0.28)
for i, n in enumerate((81, 86)): m.add("fx", pluck(NOTE(n), 1.4), c["sees"] + 0.1 + i * 0.09, 0.28)
beat = 60 / 104; t = 0.05; i = 0
while t < end + 0.9:
    ch = CHORDS[(i // 8) % 4]
    m.add("bed", pluck(NOTE(ch[[0, 2, 3, 1, 2, 3, 1, 2][i % 8]] + 12), 1.1, 0.35), t, 0.16)
    if i % 8 == 0: m.add("bed", pluck(NOTE(ch[0]), 1.8, 0.2), t, 0.26)
    if t > c["walk"] and i % 2 == 0: m.add("bed", thump(96, 48, 0.12), t, 0.24)
    if t > c["walk"] and i % 2: m.add("bed", tick(6200, 0.008), t, 0.05)
    t += beat / 2; i += 1
master(m.out(), ROOT / "public/audio/ad.wav")
r = lambda o: round(o, 3) if isinstance(o, float) else {k: r(v) for k, v in o.items() if k != "_x"} if isinstance(o, dict) else [r(v) for v in o] if isinstance(o, list) else o
(ROOT / "data/ad.json").write_text(json.dumps({"durationInFrames": math.ceil(dur * FPS), "lines": r(lines), "cues": r({k: float(v) for k, v in c.items()})}, indent=1), encoding="utf8")
print(round(dur, 2), "s", [l["aligned"] for l in lines], r({k: float(v) for k, v in c.items()}))
