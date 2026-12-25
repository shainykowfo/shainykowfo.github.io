# Screen to ad

**[Watch the ad](https://shainykowfo.github.io/screen-to-ad/)**

Two screen recordings go in, a 15-second app ad comes out in 9:16 and 16:9. Built with Remotion and three.js.

- `script.json`: the spoken lines
- `scripts/audio.py`: AI voice (Kokoro-82M, Apache-2.0), word timing, effects and music, mastered to -14 LUFS
- `src/Scene.tsx`: the 3D city, devices and cameras. `public/rec/phone.mp4` and `public/rec/desk.mp4` are played on the devices as they are
- `src/Recordings.tsx`: the stand-in recordings of a fictional app
- `npm run render`: recordings first, then the ad

Walkup is a fictional app. Claude Code did the hands-on work. Code: MIT. Remotion has its own [licence](https://www.remotion.dev/license).
