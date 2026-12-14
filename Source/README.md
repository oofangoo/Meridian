# Meridian · The Glass Observatory

[Explore in 3D](https://oofangoo.github.io/Meridian/) · [Watch the 16-second film](https://oofangoo.github.io/Meridian/Meridian.mp4) · [Download the offline edition](https://github.com/oofangoo/Meridian/archive/refs/heads/offline.zip) · [Get the animated GLB](https://raw.githubusercontent.com/oofangoo/Meridian/offline/Meridian.glb)

[![Golden light falls across a brass orrery above a flooded observatory floor](docs/assets/first-light.webp)](https://oofangoo.github.io/Meridian/)

Sunlight passes through the iron ribs of a glasshouse and across a rotating map of the Earth. Follow the tour from the pool to the upper vault, or stop at **The Atlas** to inspect the dial and coastal engravings. Try the same view in rain or moonlight.

## Explore

| Action | Controls |
|---|---|
| Orbit and zoom | Drag and scroll, or drag and pinch |
| Look around | Right drag or Shift + drag |
| Move through the hall | W A S D, with E and Q for height |
| Change viewpoint | Arrows or 1–5 |
| Send ripples across the water | Tap or click the pool |
| Reset the camera | R |
| Hide the interface | H or double tap |
| Sound, fullscreen, photograph | M, F, P |

The sliders adjust exposure, clockwork speed and rendering quality. The speaker enables procedural audio. The live viewer uses WebGL 2 with floating-point render targets. On software renderers, Auto redraws on demand. Choose Performance for continuous motion.

The [offline edition](https://github.com/oofangoo/Meridian/tree/offline) includes a standalone HTML viewer, four 2560 × 1440 stills, the scored film, source and an animated model. Extract the archive and open `Meridian.html`. The GLB contains the orrery and pedestal with a 144-second loop. The architecture, atmosphere, water and custom shaders run in the browser. Orbital speeds are artistic.

## Run locally

With Node.js 22 or 24 and Python 3 installed, run these commands in a clone.

```sh
npm ci
npm run build
npm test
npm start
```

Open [the local viewer](http://127.0.0.1:3000/). Commit the updated `docs/bundle.js` with source changes. GitHub Pages serves the root of `gh-pages`, a snapshot of `main:docs`. The separate [offline branch](https://github.com/oofangoo/Meridian/tree/offline) holds the extracted download, including the film, model and stills.

## How the scene works

- [Geometry](src/geometry.js) batches repeated elements by material. The [hall](src/hall.js), [garden](src/garden.js) and [orrery](src/orrery.js) share a metre scale. Six drives update from absolute time.
- [Surface shaders](src/surface.js) combine normal and roughness maps with directional shadows and cached reflections for each lighting state. [Water](src/elements.js) samples a live mirrored view. The distant forest is a panorama.
- The [renderer](src/engine.js) separates moving shadows from static ones. [Postprocessing](src/post.js) adds light shafts, ambient occlusion, bloom and the display transform. [Camera controls](src/main.js) drive both the tour and exploration.

## Make new exports

- `npm run offline` embeds code, textures, fonts and credits in `Meridian.html`. Keep `Meridian.mp4` and `Meridian.glb` beside it for the companion links.
- `npm run model` builds the exporter. While the local server runs, open [the exporter](http://127.0.0.1:3000/export.html) and save the model.
- After changing lighting or the room, run `npm run probes` and then `python3 tools/bake.py` with the server running. The script needs Python Playwright and Chromium. Set `CHROMIUM_BIN` for a system installation. It replaces the three cached reflection maps after validating all faces.
- `python3 tools/score.py` synthesizes the stereo film score using NumPy and SciPy.

See [credits and licences](docs/Credits.txt) for Poly Haven imagery, Natural Earth coastline data, typefaces and software.
