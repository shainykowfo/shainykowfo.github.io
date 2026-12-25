# One idea, six cuts

**[Watch the videos](https://shainykowfo.github.io/one-idea-six-cuts/)**

A small content pipeline in Remotion and three.js. One master idea becomes three short videos, each in 9:16 and 16:9, from one brand file and one calendar.

| Path | What it is |
|---|---|
| `brand/quarter-turn.json` | Colours, fonts, voice, loudness target, safe areas per format |
| `calendar.json` | The week: template, script, facts and their sources |
| `src/templates/` | Explainer, quiz and offer. Each lays itself out for both formats |
| `scripts/audio.py` | Speaks the script, times every word, synthesises effects and music, masters to -14 LUFS |
| `scripts/check.mjs` | Tests finished files: size, loudness, safe areas, text size, fonts, captions, AI label, sources |
| `assets.csv` | Every asset with its source, licence and how it was made |

## Run it

Needs Node 20+, Python 3.12, ffmpeg, and the Kokoro-82M ONNX files in the folder named by `KOKORO_DIR`.

```
npm install
pip install kokoro-onnx faster-whisper soundfile numpy
npm run all
```

## What is AI here

The narration is an AI voice (Kokoro-82M, Apache-2.0). Claude Code did the hands-on work: storyboard, code, sound, renders and checks. The brand, prices and opening hours are fictional. Nothing was filmed.

Code: MIT. Remotion has its own [licence](https://www.remotion.dev/license): free for individuals and companies of up to three people.
