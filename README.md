<h1 align="center">Meridian</h1>

<p align="center">
  A clockwork Earth turns above a lily pond in <strong>The Glass Observatory</strong>.<br>
  An interactive 3D scene rendered in real time with Three.js, WebGL 2 and GLSL.
</p>

<p align="center">
  <strong><a href="https://oofangoo.github.io/Meridian/">Explore in 3D</a></strong>
  · <a href="https://oofangoo.github.io/Meridian/Meridian.mp4">Watch film</a>
  · <a href="https://github.com/oofangoo/Meridian/archive/refs/heads/offline.zip">Offline ZIP</a>
</p>

[![Enter Meridian at golden hour. Sunbeams cross the iron roof and a brass orrery casts a reflection in the pool.](media/observatory.jpg)][live]

**Start at the water’s edge.** Drag to orbit the brass rings, then tap a lantern’s reflection to send ripples across the pool. Turn on sound to hear the glass chimes. For a hands-free visit, choose **Play tour**.

## Choose your view

Select a frame to step into the **live scene**. Switch between **Golden hour**, **Rain** and **Moonlight** to see how the same shot changes.

<table>
  <tr>
    <td width="50%" valign="top">
      <a href="https://oofangoo.github.io/Meridian/?view=2&amp;light=rain"><img src="media/garden.webp" alt="Water lilies and the pedestal seen from the surface of the pool in rain" width="100%"></a>
      <br>
      <strong><a href="https://oofangoo.github.io/Meridian/?view=2&amp;light=rain">02 · Water Garden</a></strong> · Rain
      <br>
      Watch raindrops scatter the lantern light.
    </td>
    <td width="50%" valign="top">
      <a href="https://oofangoo.github.io/Meridian/?view=3"><img src="media/atlas.webp" alt="The engraved Atlantic coastline behind a brass dial marked in Roman numerals" width="100%"></a>
      <br>
      <strong><a href="https://oofangoo.github.io/Meridian/?view=3">03 · The Atlas</a></strong> · Golden hour
      <br>
      Set Clockwork to 0× to trace the coastlines.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <a href="https://oofangoo.github.io/Meridian/?view=4&amp;light=moonlight"><img src="media/gallery.webp" alt="Lanterns lighting the far side of the globe under a deep blue glass roof" width="100%"></a>
      <br>
      <strong><a href="https://oofangoo.github.io/Meridian/?view=4&amp;light=moonlight">04 · West Gallery</a></strong> · Moonlight
      <br>
      Look through the rings at the moonlit roof.
    </td>
    <td width="50%" valign="top">
      <a href="https://oofangoo.github.io/Meridian/?view=5"><img src="media/vault.webp" alt="The tilted axis and nested orbits seen from the rafters above the pool" width="100%"></a>
      <br>
      <strong><a href="https://oofangoo.github.io/Meridian/?view=5">05 · Upper Vault</a></strong> · Golden hour
      <br>
      Follow the orbits from the rafters.
    </td>
  </tr>
</table>

[Controls](#controls) · [Downloads](#downloads) · [How it works](#how-it-works) · [Run locally](#run-locally) · [Troubleshooting](#troubleshooting)

## Controls

On a phone, drag with one finger to orbit, pinch to zoom and use the arrows to change views. Double-tap the scene to hide or restore the interface. The camera button saves a clean PNG without the controls.

| Action | Mouse or keyboard |
| --- | --- |
| Orbit or zoom | Drag to orbit and scroll to zoom. |
| Look around | Right-drag or Shift + drag |
| Move through the hall | `W` `A` `S` `D` to move, `E` to rise and `Q` to descend. Hold Shift to move faster. |
| Choose a camera | `1`–`5` or `←` / `→`. Press `R` to return to the selected view. |
| Start or pause the tour | Space with the scene in focus, or **Play tour** |
| Toggle sound, fullscreen or the interface | `M` for sound, `F` for fullscreen, `H` for the interface |
| Take a photograph | `P` |

Open **Scene controls** to change clockwork speed (0–3×), exposure (±1.5 EV) or graphics quality. **Reset scene** returns to The Orrery at golden hour.

<details>
<summary><strong>Share a particular camera and atmosphere</strong></summary>

Combine a view number (`1`–`5`) with `light=golden-hour`, `light=rain` or `light=moonlight`. For example, [The Atlas by moonlight](https://oofangoo.github.io/Meridian/?view=3&light=moonlight) opens at the globe with the lanterns lit.

```text
https://oofangoo.github.io/Meridian/?view=3&light=moonlight
```

The link selects the starting preset. Free camera moves and slider adjustments stay local to your visit.

</details>

## Downloads

| Edition | What you get |
| --- | --- |
| [Offline ZIP][offline]<br>66 MB | Extract it and open `Meridian.html` in a desktop browser. Includes the viewer, source, film, animated model and four 2560 × 1440 stills. |
| [Animated GLB][model]<br>14 MB | The orrery and stone plinth with a 144-second loop. Import into Blender or a glTF viewer and use environment lighting for the metals. |
| [Short film][film]<br>16 seconds | Four camera moves with an original stereo score. Plays without WebGL. |
| [Full-resolution stills][stills] | Golden hour, The Atlas, Rain and Moonlight as individual JPEGs. |

The HTML viewer renders the hall, weather, water and custom shaders. The model isolates the mechanism. Its orbital speeds are artistic, so it won’t predict planetary positions.

## How it works

**Try tapping the pool, then orbit while the ripple spreads.** The ring stays where you tapped because the [water shader](src/elements.js) stores the impact in the coordinates of the hall. Each frame, the [renderer](src/engine.js) draws the room from a second camera mirrored across the water. Ripples distort that reflection.

The brass uses a different technique. A precomputed cube map captures the room in six directions for each atmosphere. The [surface shaders](src/surface.js) use it to reflect the windows and lanterns across the curved rings without rendering six extra views per frame.

| Look for | Where to start in the code |
| --- | --- |
| The iron ribs and hanging foliage | [Geometry](src/geometry.js) groups repeated parts by material. The [hall](src/hall.js) and [garden](src/garden.js) share a metre scale and a seeded random generator. |
| Six moving assemblies | The [orrery](src/orrery.js) computes each rotation from elapsed clockwork time. The [atlas](src/atlas.js) draws coastlines onto a 4096 × 2048 canvas. |
| Light streaming through the roof | The [engine](src/engine.js) separates static and moving shadows. [Postprocessing](src/post.js) adds volumetric light, ambient occlusion, bloom and tone mapping. |
| The guided camera tour | The [camera controller](src/main.js) takes the shorter path around the globe between [five presets](src/presets.js) and adjusts the lens for portrait screens. |
| Chimes and rainfall | [Web Audio](src/audio.js) synthesizes the soundscape in the browser. Sound starts muted. |

The architecture and plants are generated in 3D. The forest beyond the glass is a panoramic backdrop.

## Run locally

**Just want to look around?** The [offline edition][offline] needs no build tools. For development, install Node.js 22 or 24 and Python 3, then run the following in a terminal.

```sh
git clone https://github.com/oofangoo/Meridian.git
cd Meridian
npm ci
npm run build
npm test
npm start
```

Open [the local viewer](http://127.0.0.1:3000/). After editing JavaScript, run `npm run build` in a second terminal to update `docs/bundle.js`, then refresh the page.

**Try a tighter shot.** In [src/presets.js](src/presets.js), find **The Atlas** and change the final value from `43` to `32`. Rebuild and open [view 3 locally](http://127.0.0.1:3000/?view=3). The narrower field of view fills more of the frame with the dial without moving the camera.

<details>
<summary><strong>Build the offline viewer, model, reflection maps or film score</strong></summary>

- **Standalone HTML** — `npm run offline` creates `Meridian.html` with embedded code, textures, fonts and credits. Keep `Meridian.mp4` and `Meridian.glb` beside it for the companion links.
- **Animated model** — Run `npm run model` while the server is running. Open [the local exporter](http://127.0.0.1:3000/export.html) and select **Save the animated orrery**. The [exporter](src/export.js) uses standard glTF materials and loops all six drives.
- **Reflection maps** — After editing the room or its lighting, run `npm run probes` and then `python3 tools/bake.py` while the server is running. The [bake script](tools/bake.py) needs Python Playwright and Chromium. Set `CHROMIUM_BIN` to use an installed browser. It checks all six faces of each capture before replacing the three maps.
- **Stereo score** — With NumPy and SciPy installed, `python3 tools/score.py` writes `score.wav` for the 16-second film.

Commit the rebuilt `docs/bundle.js` alongside source changes. GitHub Pages serves the root of [gh-pages](https://github.com/oofangoo/Meridian/tree/gh-pages), a snapshot of `main:docs`. The [offline branch](https://github.com/oofangoo/Meridian/tree/offline) contains the separate download.

</details>

## Troubleshooting

- **The viewer offers the film.** Live rendering needs WebGL 2 and floating-point render targets (`EXT_color_buffer_float`). Enable hardware acceleration and restart the browser, or [watch the film][film].
- **The scene is still.** Auto renders on demand on software renderers. Try **Scene controls → Graphics → Performance**. With reduced motion enabled, use **Play tour** to start the camera.
- **The frame rate drops.** Choose **Performance** and try a smaller window. The photograph button renders a separate high-quality frame.

[Report a problem](https://github.com/oofangoo/Meridian/issues/new) with the browser, device, starting view and steps to reproduce it. A screenshot helps with lighting or rendering issues.

## Credits

Meridian is an original scene inspired by [Sculta](https://github.com/wrong-nebula/sculta) and [Tokyo Platform](https://github.com/norio/tokyo-platform). Textures, foliage and the panorama come from [Poly Haven](https://polyhaven.com/). The globe uses public-domain [Natural Earth](https://www.naturalearthdata.com/) land data. See [asset credits and third-party licences](docs/Credits.txt) for the artists, fonts and software.

For the process behind the project, see the [companion skill for building cinematic 3D showcases](https://github.com/oofangoo/awesome-ai-skills/tree/main/skills/build-cinematic-3d-showcase).

[live]: https://oofangoo.github.io/Meridian/
[film]: https://oofangoo.github.io/Meridian/Meridian.mp4
[offline]: https://github.com/oofangoo/Meridian/archive/refs/heads/offline.zip
[model]: https://raw.githubusercontent.com/oofangoo/Meridian/offline/Meridian.glb
[stills]: https://github.com/oofangoo/Meridian/tree/offline/Stills
