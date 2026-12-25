"""Voice, sound effects and mix for every piece in calendar.json.

Everything you hear is generated here: the voice by Kokoro-82M (Apache-2.0),
plucks, ticks and drums by the synth functions below. No samples, no stock music.
Writes public/audio/<piece>.wav and data/<piece>.json (cues the templates animate to).
"""
import difflib, json, math, os, re, subprocess, sys
from pathlib import Path
import numpy as np, soundfile as sf

ROOT = Path(__file__).resolve().parent.parent
SR, FPS = 48000, 30
rng = np.random.default_rng(7)
brand = json.loads((ROOT / "brand/quarter-turn.json").read_text(encoding="utf8"))
calendar = json.loads((ROOT / "calendar.json").read_text(encoding="utf8"))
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

SPOKE = 293.66  # D4: every healthy spoke on this wheel
HARM = [1, 1.5, 2, 1.25, 1.5, 2, 1.25, 1.5]

def bed(m, t0, t1, bpm, kick=True, g=0.13):
    beat = 60 / bpm; i = 0; t = t0
    notes = {h: pluck(SPOKE / 2 * h, 0.9, damp=0.992) for h in set(HARM)}
    while t < t1:
        m.add("bed", notes[HARM[i % 8]], t, g)
        if kick and i % 4 == 0: m.add("bed", thump(), t, g * 3)
        if i % 2: m.add("bed", tick(5200, 0.006), t, g * 0.5)
        t += beat / 2; i += 1

def p1(piece):
    lines, end = lay(piece, {"tune": 0.22, "string": 0.45, "slack": 0.3, "turn": 0.45, "mm": 0.06, "paper": 0.3})
    by = {l["id"]: l for l in lines}; dur = end + 2.6; m = Mix(dur); c = {}
    for l in lines: m.add("v", l["_x"], l["start"])
    c["rub"] = [round(x, 3) for x in np.arange(0.12, by["tune"]["start"] - 0.05, 0.44)]
    for t in c["rub"]: m.add("fx", scrape(), t, 0.34)
    m.add("fx", pluck(SPOKE * 0.71, slack=True), by["tune"]["start"] - 0.1, 0.4)
    s = by["string"]; c["plucks"] = [round(s["start"] + i * (s["end"] - s["start"]) / 8, 3) for i in range(8)]
    for i, t in enumerate(c["plucks"]): m.add("fx", pluck(SPOKE * (1 + 0.004 * (i % 3 - 1))), t, 0.3)
    k = by["slack"]; c["slack"] = next((w["s"] for w in k["words"] if w["w"].startswith("slack")), k["start"] + 0.6)
    m.add("fx", pluck(SPOKE * 0.62, slack=True), c["slack"], 0.75)
    c["drift"] = c["slack"] + 0.35
    for t in np.arange(c["drift"], by["turn"]["start"], 0.36): m.add("fx", scrape(), t, 0.3)
    q, p = by["turn"], by["paper"]; c["turns"] = [round(x, 3) for x in np.linspace(q["start"] + 0.25, by["mm"]["end"] - 0.45, 5)]
    for i, t in enumerate(c["turns"]):
        for d in (0, 0.045, 0.09): m.add("fx", tick(2600 + 180 * i), t + d, 0.4)
        m.add("fx", pluck(SPOKE * (0.70 + 0.075 * i), 0.8), t + 0.13, 0.26)
    five = next((w["s"] for w in p["words"] if w["w"].startswith("five")), p["end"] - 1.2)
    c["sheets"] = [round(five + i * 0.17, 3) for i in range(5)]
    for t in c["sheets"]: m.add("fx", paper(), t, 0.6)
    c["end"] = round(end + 0.25, 3)
    for i, h in enumerate((1, 1.25, 1.5, 2)): m.add("fx", pluck(SPOKE * h, 2.0, damp=0.998), c["end"] + i * 0.07, 0.34)
    bed(m, by["string"]["start"], end + 0.1, 108, g=0.09)
    return m, dur, lines, c

def p2(piece):
    dur = 17.0; m = Mix(dur); slack = piece["slack"] - 1; c = {"slack": slack}
    good, bad = pluck(SPOKE, 1.6), pluck(SPOKE * 0.80, 1.2, damp=0.988)
    c["pass1"] = [round(2.1 + i * 0.44, 3) for i in range(8)]; c["pass2"] = [round(6.7 + i * 0.36, 3) for i in range(8)]
    for t in (0.1, 0.32, 0.54): m.add("fx", tick(2600), t, 0.3)
    for ps in ("pass1", "pass2"):
        for i, t in enumerate(c[ps]): m.add("fx", bad if i == slack else good, t, 0.62)
    c["count"] = [10.1, 10.8, 11.5]
    for t in c["count"]: m.add("fx", thump(160, 70, 0.08), t, 0.8); m.add("fx", tick(1800), t, 0.35)
    c["reveal"] = 12.2; m.add("fx", pluck(SPOKE * 0.62, 1.4, slack=True), 12.2, 0.95)
    c["turns"] = [13.2, 13.6, 14.0]
    for i, t in enumerate(c["turns"]):
        for d in (0, 0.045, 0.09): m.add("fx", tick(2600 + 200 * i), t + d, 0.42)
        m.add("fx", pluck(SPOKE * (0.86 + 0.07 * i), 0.7), t + 0.13, 0.42)
    c["run"] = [round(14.7 + i * 0.09, 3) for i in range(8)]
    for t in c["run"]: m.add("fx", good, t, 0.42)
    c["end"] = 15.5
    return m, dur, [], c

def p3(piece):
    lines, end = lay(piece, {"in": 0.35, "out": 0.3, "price": 0.35, "end": 0.45}, start=0.45)
    dur = end + 1.5; m = Mix(dur); c = {"hits": [round(l["start"] - 0.12, 3) for l in lines]}
    for l in lines: m.add("v", l["_x"], l["start"])
    for i, t in enumerate(c["hits"]):
        m.add("fx", thump(150, 44, 0.24), t, 0.75); m.add("fx", pluck(SPOKE * [1, 1.25, 1.5, 2, 1][i], 1.6), t, 0.3)
    for t in np.arange(0.05, dur - 0.4, 0.115): m.add("bed", tick(3900, 0.004), t, 0.05)  # freewheel
    bed(m, 0.05, end + 0.6, 112, g=0.12); c["end"] = c["hits"][-1]
    return m, dur, lines, c

MAKE = {"explainer": p1, "quiz": p2, "offer": p3}
only = set(sys.argv[1:])
for piece in calendar["pieces"]:
    if only and piece["id"] not in only: continue
    m, dur, lines, cues = MAKE[piece["template"]](piece)
    master(m.out(), ROOT / f"public/audio/{piece['id']}.wav")
    for l in lines: l.pop("_x")
    r = lambda o: round(o, 3) if isinstance(o, float) else {k: r(v) for k, v in o.items()} if isinstance(o, dict) else [r(v) for v in o] if isinstance(o, list) else o
    data = {"id": piece["id"], "fps": FPS, "durationInFrames": math.ceil(dur * FPS), "lines": r(lines), "cues": json.loads(json.dumps(cues, default=float))}
    (ROOT / f"data/{piece['id']}.json").write_text(json.dumps(data, indent=1), encoding="utf8")
    print(piece["id"], round(dur, 2), "s", "aligned:", [l["aligned"] for l in lines], {k: v for k, v in data["cues"].items() if not isinstance(v, list)})
