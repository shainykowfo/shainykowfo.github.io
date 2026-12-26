# Quarter Turn

**[Watch the film](https://shainykowfo.github.io/quarter-turn/)**

A 10-second product film for a bicycle workshop. Every model, light, camera move and sound is written in code and rendered in Blender.

- `scene.py`: the wheel, the spokes, the threads and the key, plus materials and render settings
- `shots.py`: the six shots, with light and camera for each
- `sound.py`: effects and music. It uses the synth from `one-idea-six-cuts/scripts/audio.py`
- `titles.py`, `cut.sh`: end card, edit, glow and grain
- `anim.sh "1 2 3 4 5 6" 48 100 f`, then `cut.sh f out/quarter-turn.mp4`: the full render

Quarter Turn is a fictional brand. Claude Code did the hands-on work. Code: MIT.
