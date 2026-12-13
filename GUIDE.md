# Refrain user guide

[Overview](README.md) · [First flight](#first-flight) · [Music](#what-follows-the-music) · [Controls](#bottom-controls) · [Presets and worlds](#review-the-collection) · [Quest setup](#sound-and-immersion) · [Development](#implementation)

Open **index.html** in Edge or Chrome. The page contains the entire app and runs offline. No install is needed. Some embedded file previews block scripts or graphics.

You should see the moving Iris in Origin before starting audio. Both desktop modes draw a 3D scene into a 2D canvas. Refrain uses a background worker where available and keeps only one drawing request in flight. Switching modes requires no WebGL initialization.

**Display → Resolution** controls the pixel dimensions. Native uses the window's physical resolution up to 4096 × 2160 pixels or the equivalent pixel count, with a 4096-pixel maximum edge. Embedded previews are capped at the pixel count of 1080p. The 1440p, 1080p, 900p and 720p choices limit the short edge, preserve the window's proportions and never upscale a smaller window. The readout shows the actual drawing dimensions. Refrain remembers your choice when browser storage is available.

**Display → High detail** adds finer geometry and more particles. Select **HD on** to switch back. Detail changes leave resolution, music and camera position alone. On a busy PC, try 1080p with standard detail first. For the sharpest outlines use Native. If drawing is slow, Refrain adjusts geometry density while keeping your selected resolution.

## First flight

![Desktop render samples, including smooth mountains and Gaussian splats](Scenes.png)

The top row shows Ocean, Mountains and Velvet orbit. The middle row shows Jelly, Iris in Plasma and Iris in Ink. Below them are Binary in Particles, Whirlpool in Wire and Cogs in Facets.

Open **Presets → Ocean** and choose **Music → Play demo**. Open **Shape & style**. Move down the first column from Splats to Ink to see seven ways to draw the same wave. **Velvet orbit** is a good place to start with Gaussian splats. Drag between Splats and Particles to go from soft, overlapping clouds to points of light.

**Silk** blends the light and color on the slopes in Mountains. Move toward **Facets** for sharper planes. The desktop renderer checks depth at each pixel, smooths outlines and uses a denser mesh for filled surfaces. **High detail** adds more samples. **Resolution** controls the number of pixels.

The bottom row starts with **Presets**. Everything to the right of the divider changes what you see. Open **World** to see a check next to the current world. It follows the scene during a tour. Choose a world to keep your place on the maps and change which six shapes they use. For a starting view with its own camera and style, load the preset named after the world.

Scroll over **Presets** to cycle through saved setups. Scroll over **World** to cycle through worlds. The left and right arrow keys do the same when either button has focus.

Open **World → Background** to choose a sky or landscape. **Opacity** fades the background to black. At 0% you’ll see just the visualization on black. The background and its opacity stay in place when switching worlds or styles and during automatic travel. Loading a preset restores both settings. Presets saved before the opacity control was added use 100%. Older presets with an automatic sky start with their original world’s sky or Paper for Ink.

Try **Foundry** for interlocking brass gears over an industrial skyline, **Da Vinci** for ink studies of flying machines, **Black hole** for a glowing accretion disk, **Saturn** for a ringed planet or **Aurora** for lights above a fjord. The other choices are **Stars**, **Coast**, **Alpine**, **Sunrise** and **Paper**.

**Palette** controls the colors of the foreground. **World colors** follows the world or, in Origin, the style. Choose a specific swatch to keep those colors as you move between worlds.

Select a palette and click the pencil beside its name to change it in place. Pick any of its five colors to adjust hue, saturation and brightness, or type a six-digit hex value below it. **Save changes** updates the selected palette, including a starter palette. Previously saved presets keep their original colors. **Cancel** or Escape discards the preview.

With **World colors** or **Current colors** selected, click the pencil and choose **Use colors** to change the current view. Choose **New palette** to save a named copy of the colors on screen. Enter a name and choose **Save palette** to add it to the list. Switching menus while making a new palette keeps the preview on screen without adding a library entry.

**Palette → Manage** lists the 16 starters and your own palettes. Click a name to use it. Click the pencil to edit its name or colors. Bookmark a favorite or use **−** to set it aside. Shortlisted palettes appear first after World colors. Under **Set aside**, choose **Restore** or **Delete**. Presets keep their colors even if you delete a palette. An older Custom swatch carries over automatically.

Try **Presets → Tectonic engine** to travel from the ocean to the mountains, through circuitry and gears, then into an interference pattern. Click the down arrow beside a preset to see its route and settings before you load it. Press **F** for fullscreen.

After just over two seconds without input, the menus and messages fade away. By three seconds, the controls and pointer are hidden. Only the scene remains, even when playback is paused. Move the pointer, scroll, tap or press a key to return to the same panel. If you hide the controls with **H**, press **H** again or choose **Show controls** to bring them back.

Try these three routes next.

- **The brass kraken** turns a gear train into a deep-sea creature.
- **Ghost in the machine** carries translucent marine forms through a circuit and into a pair of wave patterns.
- **Tidal clock** turns a whirlpool into a turbine and back again.

[See the original WebGL studies for Abyss, Highlands, Silicon, Quantum and Clockwork](Worlds.png). The desktop renderer interprets these forms with a different shading style.

## What follows the music?

Sound already animates the scene. Bass expands the form, midrange energy speeds up its flow, and high frequencies light the particles. Open **Music** at the top right. **Sound response** adjusts the strength of that reaction, even when Follow music is off. At 0% the visuals stop reacting to sound. At 100% they respond normally. Raising the slider amplifies the visual response without changing playback volume.

Click **Follow music** or press **6** to open its controls. Tap the music notes in the center to turn following on or off. Pick what the music can change with the four surrounding marks. Selected marks have a bright dot at the top. Tap or drag along the arc to change sensitivity. For example, load Ocean and select only Flight to keep the wave and style you picked while the camera follows the music.

- **Sensitivity** adjusts how far music moves the selected controls. Higher values also shorten the wait between world changes. At zero the controls return to their base settings and automatic world changes stop. The scene still reacts to sound through **Sound response** in **Music**.
- **Drift speed** sets the rate of travel across the shape map, from 0× to 3×. **Shape & style → Shape speed** sets the pace of the surface animation and any loop you drew. At 0× both pause, while the camera and audio can keep going. **Camera speed** controls travel along the selected camera path. All three speeds are independent.
- Drag Shape & style or Flight to take manual control of that map. Its dot goes out and the other selected maps keep following. Starting drift or drawing a loop turns off Follow music.

## Bottom controls

![Refrain with the Shape and style map open](docs/controls.jpg)

| Key | Instrument | What to do |
| --- | --- | --- |
| L | Presets | Load, save or organize complete setups. |
| 5 | World | Pick a world or open Background to change the scenery. Choosing a world ends a multi-world tour or automatic world switching. |
| 1 | Shape & style | Move across six forms in the world. Move down through Splats, Particles, Silk, Facets, Wire, Plasma and Ink. Click an axis label for an exact choice. Adjust Shape speed, draw a loop or turn on Drift through shapes to reveal Drift speed. |
| 2 | Flight | Move across Still, Glide, Orbit, Swoop and Passage. Move down to fly closer. The speed slider is separate from keyboard flight and camera reset. |
| 3 | Mood | Move right for faster, stronger surface motion. Move down from Fluid to Rigid for fewer ripples. Your Shape & style settings stay put, and any drift or loop keeps running. When music steers Mood, the dot marks your setting and the ring follows the sound. |
| 4 | Palette | Pick a swatch. Click the pencil to edit the palette. The first swatch restores World colors. |
| 6 | Follow music | Choose what the music controls, adjust Sensitivity and tap the music notes in the center to turn following on or off. |

Click outside an instrument or select its name again to close it. You can drag past the top edge of a map to reach the first row. Use the arrow keys on a focused map, with Shift for larger steps. Touch Shape or Flight to take over from Follow music. Drawn paths follow their shape at a steady rate and close automatically. The last segment joins the first point.

Drag the sky to look around and release to glide back. Scroll to move closer or farther. Select **Fly with keys** or press W, A, S or D. Drag to turn, use Q and E to descend or rise, and hold Shift to accelerate. Select **Reset camera** or press **R** to recenter and return to Still. Passage flies through repeating geometry along the depth axis. Free flight can take you away from it.

## Review the collection

**L** opens **Presets**. A fresh list has 13 mixes and 20 loops. Presets capture the world, controls, and active animation mode. The 12 worlds each have six shapes. Each shape can use all seven styles.

| World | Shapes |
| --- | --- |
| Origin | Tide, Veil, Helix, Knot, Iris, Vortex |
| Cosmos | Eclipse, Disk, Binary, Nebula, Pulsar, Galaxy |
| Kaleidoscope | Mandala, Nave, Prism, Möbius, Echo, Lotus |
| Living reef | Reef, Jelly, Spore, Flock, Forest, Bloom |
| Architecture | City, Crystal, Temple, Transit, Citadel, Bridges |
| Sky | Lagoon, Aurora, Islands, Cirrus, Skyfall, Mirage |
| Mathematics | Lorenz, Clifford, Tesseract, Fractal, Shell, Klein |
| Ocean | Breaker, Vents, Kelp, Leviathan, Anemone, Whirlpool |
| Mountains | Summits, Caldera, Glacier, Needles, Canyon, Fault |
| Circuits | Traces, Memory, Bus, Core, Nodes, Socket |
| Quantum | Slits, Orbital, Twins, Phases, Spin, Tunneling |
| Clockwork | Cogs, Pistons, Turbine, Flywheel, Coils, Kraken |

The Quantum forms are artistic interpretations. The Lorenz ribbon samples a numerically integrated trajectory.

- Choose **Presets → Save** to keep your current setup. Enter a name or let Refrain name it after the world and shape.
- If a loop is playing, Save keeps the entire path, including any world changes. To keep one spot instead, stop the loop first. Use **Shape & style → Draw loop** to trace a new path. It starts repeating when you let go.
- If drift is running, the preset starts drifting from the saved spot at your chosen speed. Follow music presets keep the switch, selected controls, sensitivity and base settings, ready for the next track.
- Loading a preset restores its controls and resets manual flight. The audio source, resolution and detail mode stay as they are.
- Click the down arrow beside a preset and choose **Rename** to change its name. Bookmark your favorites or use **−** to set a preset aside. Under **Set aside**, choose **↶** to restore it or **×** to delete it. Even if you delete a starter, its world is still available from the world button.
- **Travel shortlist only** limits cycling to bookmarked presets. Music can switch between worlds used in those presets. A loop you load directly always follows its own path.
- **Export** saves presets, palettes and review choices together in one JSON file. **Import** also accepts older Refrain libraries. It merges by ID and keeps local renames. Make a backup before changing browser profiles or moving the folder.

## Sound and immersion

**Music** contains play and pause, the built-in demo, local audio, live microphone input, desktop audio and Sound response. Press Space to play or pause when the scene has focus. Audio analysis happens locally. The microphone and desktop sources are analyzed without being routed back to the speakers. Click Stop to disconnect.

Desktop audio uses the [browser sharing picker](https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getDisplayMedia). Choose a screen or tab and enable audio sharing. Refrain immediately stops the video track and reads only the audio. The available audio sources depend on the browser, sharing choice and OS.

For a Quest connected to the PC, establish the PC VR connection first. Choose audio and a world on the PC, then select **Display → Enter VR**. The browser must expose an [immersive WebXR session](https://developer.mozilla.org/en-US/docs/Web/API/XRSystem/requestSession) and hardware-accelerated WebGL 2. If the local file does not expose XR, serve the folder on the PC with `python -m http.server 8765 --bind 127.0.0.1` and open [localhost](http://127.0.0.1:8765/) in the PC browser. This uses a separate browser storage origin. Export and import your library if needed.

When streaming the desktop to a headset, use the same bottom controls with your pointer. In **Enter VR**, squeeze either controller’s grip to bring up Follow music. Point at a mark and pull the trigger to select it. Tap the sensitivity arc or hold the trigger and drag along it. The panel disappears after about three seconds of inactivity. Aim at it again to bring it back, or squeeze the grip while it’s hidden to recenter it. Squeeze the grip while the panel is visible to close it until you next use the grip. **Flight (PC)** changes the desktop camera setting only.

The headset wraps the selected scenery around the viewer and uses its own WebGL shading. Choose the background before entering VR. The Splats row uses Particles in immersive VR. VR uses tracked views for each eye and starts level and stationary. Desktop camera movements are suspended in the headset. The left thumbstick moves horizontally, and the right thumbstick adjusts the shape map. Exit using the headset session controls. Refrain does not include a separate video-streaming service.

## Implementation

For development, edit `index.template`, `sky.css` and the source scripts. Run `node build.cjs` from this folder to regenerate `index.html`. The visualizer itself needs no runtime installation.

Run `node tests/desktop.cjs` to check display behavior and camera dragging and `node tests/samples.cjs` to verify the seven styles and regenerate the preview. The optional `python tests/controls.py` uses Playwright and Chromium to check the seven menus, preset recall, custom colors, pointer controls and simulated headset input in a temporary profile.

- **scenes.js** names scenes, starting views, styles and backdrops, and describes preset settings.
- **gestures.js** draws the world illustrations and the controls shared by the desktop and headset.
- **light.js** projects and shades the animated forms for both desktop modes.
- **backdrops.js** paints the background scenery and its animated details for desktop and headset.
- **renderer.js** manages the desktop drawing worker, resolution preferences and recovery.
- **atlas.js** supplies the shared parametric surfaces and world names.
- **scene.js** provides the separate WebGL renderer for immersive VR.
- **flight.js** supplies the camera rig, controls and WebXR rendering loop.
- **sound.js** handles audio capture, the demo score, frequency bands and bass onsets.
- **collection.js** manages presets, persistence, shortlist and import/export.
- **palette.js** manages the palette collection, backup data and five-color editor.
- **follow.js** draws Follow music and handles pointer and headset selection.
- **studio.js** connects the audio, controls, automatic navigation and drawing.
