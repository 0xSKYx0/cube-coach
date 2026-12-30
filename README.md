# Cube coach

A web app that solves a Rubik's Cube from a video or photos and teaches the turns.

**Open it:** https://0xskyx0.github.io/cube-coach/

1. Upload one short video showing all six faces, or six photos, in any order.
2. Check the colours it read, and tap any sticker to fix it.
3. Follow the turns on the 3D cube, either the short way (about 20 turns) or the beginner layer-by-layer method.

The Lessons tab teaches the method from zero, with animations, a formula sheet and a cube to practise on.

It works in Traditional and Simplified Chinese, English, Japanese, Korean, Spanish, German, Dutch, Thai, French and Italian. A spoken guide reads the lessons and turns aloud, with Cantonese or Mandarin for Chinese. It uses the voices installed on the device.

Videos and photos are read in your browser and are not uploaded.

## Files

- `index.html`: the page, the 3D cube and the controls
- `solver.js`: the cube model, the short solver (two-phase search) and the layer-by-layer solver
- `lessons.js`: the lessons, rules and formulas
- `lang/`: one file of text per language, plus `yue.js`, the spoken Cantonese script
- `vision.js`: finds the cube faces in a video or photo and reads their colours

There is no build step. To run it on your computer, use `python3 -m http.server` in this folder and open http://localhost:8000.
