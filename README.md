<h1 align="center">Refrain</h1>

<p align="center">A music visualizer you can fly through.</p>

<p align="center">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="docs/refrain.png">
    <img src="docs/refrain.webp" width="100%" alt="Refrain morphs a violet and blue wire surface from a rippling veil into a helix.">
  </picture>
</p>

<p align="center">
  <a href="#first-flight"><strong>Get started</strong></a> &nbsp; · &nbsp;
  <a href="GUIDE.md">User guide</a> &nbsp; · &nbsp;
  <a href="GUIDE.md#review-the-collection">All 72 shapes</a> &nbsp; · &nbsp;
  <a href="#meta-quest">Meta Quest</a>
</p>

Fly low over a wave, pull it into a whirlpool, then let the bass steer the camera. Refrain turns sound into moving 3D forms in your browser. You can play a track, use a microphone, or listen to audio from another app. The built-in demo works offline.

## First flight

1. Open [**index.html**](index.html) on GitHub and choose **Download raw file**. That one file contains the entire app.
2. Open the downloaded file in **Chrome** or **Edge** on your PC. Choose **Music → Play demo**.
3. Load **Presets → Tectonic engine** for a continuous flight from ocean swells through mountains, circuits, gears, and quantum waves.

Press <kbd>F</kbd> for fullscreen. Leave the mouse still for three seconds and the controls fade away. Move it to bring them back.

## Three scenes to try

| Ocean | Living reef | Origin |
| :---: | :---: | :---: |
| ![Rose-colored surf beneath a rising sun](docs/ocean.jpg) | ![A luminous jellyfish above a fjord under the northern lights](docs/reef.jpg) | ![An iris drawn in black ink on a page of flying machine sketches](docs/iris.jpg) |
| Choose the **Rosewater** palette and **Sunrise** background. | Keep the **Jelly** shape and switch the background to **Aurora**. | Move **Iris** down to **Ink** and choose **Da Vinci** as the background. |

Start with the named **preset** in each column. Change the scenery under **World → Background**. Set **Opacity** to 0% for pure black.

## Make it yours

- **Shape & style** blends six shapes in each of 12 worlds. Drag across the map to change form and down to change how it’s drawn. Stop between points, or choose **Draw loop** and trace a path to repeat.
- **Flight** moves between Still, Glide, Orbit, Swoop, and Passage. Drag the scene to look around, scroll to move closer, or use <kbd>W</kbd> <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd> to fly. Press <kbd>R</kbd> to recenter.
- **Follow music** lets the track steer the controls. To keep a favorite shape, select only **Flight** and tap the notes in the center. The sound still animates the surface.
- **Presets → Save** keeps the world, background, colors, camera, and any active loop or drift. **Export** backs up your presets and palettes in one JSON file.

<details>
<summary>See the shape map and keyboard shortcuts</summary>

![The Shape and style map with Iris and Plasma selected](docs/controls.jpg)

| Keys | Action |
| --- | --- |
| <kbd>Space</kbd> | Play or pause with the scene in focus |
| <kbd>L</kbd> | Browse and save presets |
| <kbd>1</kbd> – <kbd>3</kbd> | Shape & style, Flight, Mood |
| <kbd>4</kbd> – <kbd>6</kbd> | Palette, World, Follow music |
| <kbd>Q</kbd> / <kbd>E</kbd> | Descend or rise in free flight |
| <kbd>Shift</kbd> | Fly faster |
| <kbd>H</kbd> / <kbd>F</kbd> | Toggle controls or fullscreen |

</details>

## Audio and performance

Use **Music → Open track** for a local file, **Live input** for a microphone, or **Desktop audio** to share sound from a tab or screen. Enable audio in the browser’s sharing dialog. Availability depends on your browser and operating system. Refrain analyzes audio locally.

For smoother playback on a busy PC, start with **Display → Resolution → 1080p**. **High detail** adds geometry and particles independently of resolution.

## Meta Quest

Stream the desktop to use the full PC controls, or connect a Quest to a PC with a compatible WebXR browser and WebGL 2. Pick the music and scenery on the PC, then choose **Display → Enter VR**. Squeeze a controller grip to bring up **Follow music**.

[Headset setup, local serving, and controller guide](GUIDE.md#sound-and-immersion)

## Development

Edit [index.template](index.template), [sky.css](sky.css), and the JavaScript modules. From the repository root, run the following with Node.js.

```sh
node build.cjs
node tests/desktop.cjs
node tests/samples.cjs
```

The build regenerates the standalone `index.html`. The sample test also updates [the render gallery](Scenes.png). See the [implementation guide](GUIDE.md#implementation) for the module map and optional browser tests.
