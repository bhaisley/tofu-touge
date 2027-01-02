# Tofu Touge · picture and sound in v0.9.0

This build keeps the six playable cars, four lighting setups, 120 Hz driving model, controls, records and radio library. The renderer and sound engine read the simulation. The only extra driving preference is **Pause → Motion blur** on devices with the HDR path. It remembers the setting locally and respects the operating system’s reduced-motion preference.

## What to try

- In **Garage**, choose **Interior** and drag to look at the seats and dash. Switch to **Exterior** and move from the rear corner to the side of the NEO86. Check the flat spoiler, low glass, black lower bumper, wheel clearance and reflections over the rear arch.
- In **Hairpin school**, try a clean slide in the AE86. Compare Low Chase, Bonnet and Cockpit. Listen for the change from exhaust behind the car to intake near the bonnet and a more muted engine inside.
- On **Haruna Reverse**, look for the tail lamps illuminating the paint and the plate lamps picking out the registration. The headlight beams should remain visible across puddles.
- On **Mikuni Pass**, look across Lake Yamanaka on the descent. Switch to **Mikuni Ascent** for the blue-hour sky, illuminated edge lines and the uphill benchmark.

## Vehicle surfaces

The models use procedural geometry in metres. The dimensions below refer to the visible shells at rest, measured across the fenders and up to the roof. Mirrors and aerials sit outside those envelopes. The NEO86 is a custom GR86 with styling adapted from Result Japan’s earlier 86 show car. Its arches and track are wider than a production GR86. The body dimensions do not retune the game’s handling or collision model.

| Model | Length × fender width × roof height | Wheelbase | Visible details |
| --- | --- | --- | --- |
| Toyota NEO86 | 4,345 × 2,067 × 1,280 mm | 2,575 mm | Flat trunk blade, hooked lamps, black apron, twin outlets, stepped wheel rims |
| Toyota Sprinter Trueno GT Apex | 4,205 × 1,625 × 1,335 mm | 2,400 mm | Long tinted hatch, wiper, retractable lamps, period bumper and side trim |
| Mazda RX-7 FD3S | 4,295 × 1,760 × 1,230 mm | 2,425 mm | Rounded front fenders, wraparound glass, smoked light panel and high wing |
| Mazda Savanna RX-7 FC3S | 4,335 × 1,690 × 1,270 mm | 2,430 mm | Squared nose, pop-up lamps, hatch and low wing |
| Subaru Impreza WRX Type R STi GC8 | 4,350 × 1,690 × 1,405 mm | 2,520 mm | Two-door roofline, scoop, gold wheels, tall wing and shaped rear light clusters |
| Nissan Skyline GT-R BNR32 | 4,545 × 1,755 × 1,355 mm | 2,615 mm | Boxed shoulders, long rear quarters, spoiler uprights and four circular tail lamps |

Toyota’s [Sprinter Trueno lineage](https://www.toyota-global.com/company/history_of_toyota/75years/vehicle_lineage/car/id60009032/index.html) and [1983 launch information](https://global.toyota/en/detail/3810541) informed the AE86. The NEO86 uses [Result Japan’s kit](https://result-japan.net/items/696f0367286e6359c84cba20), the [Tokyo Auto Salon entry](https://www.tokyoautosalon.jp/2026/clist02/91001) and [show photographs](https://response.jp/article/img/2026/01/10/405853/2175438.html). See [the four rival cars and their reference photographs](akina-rivals.md) for the other bodies. The models use hand-shaped surfaces between the measured points.

## Cabins and driver view

[![The six dashboards in daylight](media/garage-interiors.jpg)](https://bhaisley.github.io/tofu-touge/docs/garage/)

Each right-hand-drive interior has its own steering column, wheel centre, seat, instrument panel and eye position. See the [Trueno trim notes](ae86.md), [four rival cars](akina-rivals.md) and [Toyota’s GR86 interior](https://toyota.jp/gr86/usability/). The GR86 has a digital speed display and a segmented rev band. The five older cars have analog road speed and engine speed needles. The map, radios and secondary displays are trim details.

The parked view hides the driver and lets you pan and zoom. In a run, the camera follows the driver’s eye as the body pitches and rolls. It looks partway through a slide unless reduced motion is enabled. A mouse drag takes priority over that motion. Only the driving camera omits the helmet from its own view. The arm solver bends shoulders and elbows toward two grips on the rotating rim. It allows the hands to slide at large steering angles and updates the existing vertex buffers.

Curved windows draw their inner surfaces first. At a shallow angle the dark reverse face can otherwise cover the sky reflection on alternating triangles. The glass, seals and interior trim share boundaries. The garage test checks for holes in six directions from each cabin.

The three mirrors share a rear-facing view from just behind the bumper. The door mirrors show wider angles than the centre glass. The renderer updates the texture only when a mirror is in view in Cockpit. It reprojects the last image through a turn between captures. At normal speeds the full setting targets about 20 updates per second at 432 × 144. The lighter setting targets about 11 at 240 × 80. When the frame budget tightens, the mirrors fall back to the environment reflection. This shared camera cannot show an exact reflection of the car’s flanks or cabin.

## How a frame is built

1. **Light and materials.** Four HDR environments supply the upper sky. The game decodes logarithmic radiance into linear light, blends it into each course’s photographic horizon and prefilters it with Three.js PMREM. A separate directional light casts shadows. A packed surface texture uses red and green for normal direction and blue for roughness. Paint has a second, clear dielectric coat. Rubber, metal, lenses, upholstery, wood, road markings, vegetation, rock and asphalt use different response curves. The lamps, transparent effects, sky and distant tree cards use specialized shaders. The HUD is composited separately.
2. **Shadows and depth.** Each car has occlusion baked from its geometry, plus contact patches under the tires and chassis that follow the local road. A half-resolution desktop pass traces short rays against scene depth and estimates occlusion. It filters the result against the full-resolution depth so a wheel’s shadow stays on the pavement. Canopy visibility, light through leaves, height-dependent haze and directional scattering separate the forest from the distant ridge.
3. **Reflections.** Driving uses 95 stations on Haruna and 139 on Mikuni for each direction, 468 in total. Adjacent captures share one corrected lookup direction, with less positional correction near the zenith. Filtering uses a sharp lobe and a wider GGX lobe, with six directional averages for diffuse light. Inspection mode can render a fresh cube near the car. Wet pavement uses a clipped planar view, normal distortion and angle-dependent Fresnel reflectance. Lake Yamanaka reflects the horizon along moving wave normals. These are real-time approximations. A moving object between capture stations cannot appear in a static probe.
4. **Temporal reconstruction.** On capable WebGL 2 devices the main scene uses a half-float buffer and a depth texture. The scene is drawn at the quality setting’s render scale, and the history and the finished image stay at the output resolution. A centred Halton sequence of eight or more subpixel offsets covers the missing pixels, and each sample is weighed by the distance from its true position. A Catmull-Rom filter reads the history. Current and previous transforms reproject scenery, the sprung chassis and four independently spinning wheels. Transparent effects preserve the underlying surface ID. The resolve clips history in YCoCg color space and rejects depth discontinuities. Camera cuts, teleports, long frames and output resizing reset it. A new render scale does not. Materials that dither over time share one golden-ratio phase, `TougeFilm.noisePhase`, which stays at 0.5 where the resolve is unavailable. Supported desktop GPUs add two geometry samples per pixel at up to 2.65 megapixels in the ultra setting.
5. **Lens and display.** Three progressively smaller images isolate bright highlights for bloom. A short depth-aware shutter uses screen velocity after history is resolved, keeping blur out of the next frame. The final pass balances the light, recovers some detail, gently darkens the corners, applies ACES filmic tone mapping and converts to sRGB with low-level dithering. HDR refers to internal lighting. Output is standard dynamic range.

### The ground

`dist/js/surfaces.js` draws asphalt, gravel, forest floor, masonry, rock, grass and cast concrete on WebGL 2 devices with float targets and sixteen samplers. `dist/js/ground.js` holds the art: tints, moss, lichen, damp, cracks, paint wear and puddle edges. Other devices keep the original 1K materials.

- **Scans.** Seven CC0 Poly Haven materials with albedo, normal, roughness, occlusion and height. The asphalt tile is 8,192 texels wide over 4.04 m, or about 0.5 mm per texel. The other six are 4,096 texels wide. Quixel Megascans cannot be redistributed in an open repository, so none are used.
- **Neural texture compression.** Each scan is a pair of 4-bit latent grids and a 48-32-32-8 network. Any texel decodes alone from nearby latents. The asphalt takes 0.47 bits per texel for all eight channels and the others about 1.9. The codec is lossy: see the table below.
- **Sparse virtual texture.** The network does not run per screen pixel. A small feedback pass draws the scan, mip and page that each eighth pixel wants, along with the object that won the depth test. The answer returns through a fenced buffer. The GPU then decodes the missing 128-texel pages into one atlas, coarse pages first, and a page table points to them. A page that is not ready falls back to its parent, and finally to a resident 512-texel version. If a view wants more pages than fit, all of it asks for slightly coarser ones. The game downloads a neural scan only when the feedback asks for it. Browsers in data-saving mode stay on the resident version.
- **Stochastic sampling.** Every pixel picks one layer, one hexagonal tile offset and one mip, weighted by what a full blend would give. That costs one material fetch in place of up to nine. The temporal resolve averages the choices. Borders between two materials break up along world-space patches where a patch covers more than a pixel.
- **Relief.** A jittered height-field march gives parallax occlusion, and a second march towards each light gives self-shadowing. Both fade out before the relief falls below a pixel. Scan occlusion, relative to that material's average, drives micro-shadowing for direct light, multiple-bounce ambient light and specular occlusion.
- **Analytic detail.** Mineral grain, aggregate glints, grass colonies, cracks, damp, moss and tussocks are functions of position with exact gradients. They take no texture memory. Each octave fades once it is narrower than a pixel.

Quality of the finest stored mip against the scan, in decibels (higher is closer):

| Scan | Finest mip | Albedo | Normal | Roughness | Height |
| --- | --- | --- | --- | --- | --- |
| Asphalt | 8,192 px | 21.5 | 24.0 | 32.7 | 30.3 |
| Gravel | 4,096 px | 29.0 | 22.5 | 36.5 | 27.8 |
| Forest floor | 4,096 px | 26.8 | 21.8 | 33.5 | 29.7 |
| Masonry | 4,096 px | 28.1 | 25.4 | 39.2 | 35.2 |
| Rock | 4,096 px | 30.5 | 29.1 | 34.5 | 37.9 |
| Grass | 4,096 px | 23.7 | 20.4 | 32.0 | 25.4 |
| Concrete | 4,096 px | 32.1 | 36.9 | 41.5 | 33.8 |

The fine grain of 8K asphalt resembles noise and compresses worst. Its second mip reaches 23.5 dB and its third 28.3 dB in albedo, and those are the ones a driving camera mostly shows.

### Quality settings

Choose **Pause → Graphics**, or add `?graphics=low`, `medium`, `high` or `ultra` to the address. Auto uses high on desktop and medium on touch devices. The same table in `dist/js/graphics.js` feeds every renderer module.

| Setting | Render scale | Page atlas | Relief steps | Shadow steps | Contact shadows (desktop) | Edge samples (desktop) |
| --- | --- | --- | --- | --- | --- | --- |
| Low | 0.75 | none, resident 512-texel scans | 0 | 0 | off | 1 |
| Medium | 0.80 | 20 MiB | 6 | 3 | on | 1 |
| High | 0.90 | 36 MiB | 10 | 5 | on | 1 |
| Ultra | 1.00 | 68 MiB | 16 | 8 | on | 2 where supported |

Touch devices, and windows narrower than 760 px at load, skip contact shadows and edge samples at every setting.

### What the GPU never has to draw

`dist/js/visibility.js` keeps hidden and distant work away from the vertex shader. It is active on the HDR path. The direct fallbacks keep the original meshes and skip all of it.

- **Occlusion.** After the main pass, its depth becomes a pyramid that keeps the farthest value (level 0 at a quarter of the resolution). One draw of points tests the world box of every fixed batch against it. A fenced pixel buffer returns the answers a frame or more later without a stall. A box is widened by the distance that the camera may cover before the answer expires, measured at the depth of whatever covers it. Three occluded answers in a row hide a batch, and the first visible one brings it back. A camera cut, a resize, a move beyond the margin or a view that looks past the measured screen edge also brings it back. A batch that can cast into the sun map stays. Hiding applies to the main scene render only, never to reflections or probes. Call `world.visibility.seen(object)` to keep a batch visible. One depth image cannot show a gap behind a nearer object, so a few pixels may appear a frame or more late when something close slides off a distant hillside. Widening boxes by the nearest depth instead prevented that and left almost nothing to hide.
- **When it rests.** An open valley hides nothing, so the pass stops for 150 frames if its recent savings stay below its cost. That threshold is an estimate (one draw counted as 1,500 triangles), not a GPU measurement.
- **Terrain.** Both mountains use tiles of 48 × 48 cells. Distant tiles switch to every second or fourth vertex once the height error is below half a pixel and the haze covers the vertex colours. Tile rims keep every vertex, so neighbours always share edges. The road contact, tree roots and near tiles use the exact grid.
- **Batches.** The terrain, road, shoulder, retaining banks, root shade, rock faces and opaque roadside fixtures each become one mesh per material with many sections. `WEBGL_multi_draw` submits the sections that the current camera (view, mirror or sun) can see in one call. Set `mesh.userData.whole` before the world is finished to leave a mesh alone. An original roadside mesh leaves the scene, and its `visible` flag still controls its section.
- **Cars.** The sun map and the mirrors draw the car through welded index buffers over the same vertices.

`world.visibility.report()` lists the current counts.

## Sound

SuperCollider renders 53 local PCM assets, including six engine layers per car. Web Audio crossfades the loaded and closed-throttle layers, changes induction and exhaust with the camera, and places brief wall reflections on the correct side of the road. The naturally aspirated Trueno has no turbo channel. The FD3S brings in the second turbo as rpm and load rise. Tire scrub, sustained slides and wheel lock use separate sounds. Water and loose-shoulder sound follow the wheel contacts. The sounds are synthesized interpretations of the powertrains. The supplied music library and player are unchanged.

## Performance and compatibility

Touch devices start with temporal reconstruction and a lighter pass that keeps the baked and road-contact shadows. If frame intervals stay high, the game first reduces the render scale, down to 0.55. It then drops the contact pass, the output resolution and finally bloom and the shutter. It restores quality gradually as timing recovers. The main buffer is capped at 4.2 megapixels on desktop and 1.85 megapixels on touch. WebGL 1 and devices without renderable floating-point buffers present directly with simpler lighting. WebGL 2 devices with fewer than sixteen fragment samplers keep the full render scale and the contact pass unless the player selects the low setting. The scene still runs without filtered HDR environment maps when half-float targets are unavailable.

The following measurements were made on v0.8.0, before the scanned ground, temporal upsampling and occlusion culling. They come from local Chrome on an Apple M5 Max using Metal. Each test moved the NEO86 at 80 km/h for 182 sampled frames in a 1,920 × 1,080 drawing buffer. The figures describe these sections after loading. They are not whole-course guarantees.

| Stage | Median frame interval | 95th percentile | Median GPU time |
| --- | --- | --- | --- |
| Haruna dawn | 16.7 ms | 16.9 ms | 5.54 ms |
| Haruna night | 16.7 ms | 16.7 ms | 4.75 ms |
| Mikuni afternoon | 16.7 ms | 17.6 ms | 5.14 ms |
| Mikuni blue hour | 16.6 ms | 17.6 ms | 4.82 ms |

In v0.8.0 the packaged game’s Mikuni stress test repeated one six-second switchback with a tire plume and the headlights on. After one warm-up and three measured passes, both the desktop and touch-emulated runs returned 1,078 measured frame intervals, a 16.8 ms 99th percentile and no intervals over 33.3 ms. The touch run used a 1,180 × 820 CSS viewport at 2× on the same Mac. The renderer grew the drawing buffer from 1,180 × 820 to 1,480 × 1,028 as it measured spare frame time.

The v0.8.0 offline build also passed a separate macOS WebKit check in a native WKWebView. All four stages rendered with temporal filtering, motion blur and contact shadows. Framebuffer tests checked the moving image and plate decals, and the captured frames were visually reviewed. This check covers browser compatibility on the Mac.

The same scenes on the build before v0.8.0 also presented at about 60 Hz. The new lighting uses more GPU time, particularly on Mikuni in the afternoon. Test physical phones and tablets with the built-in **Mikuni benchmark**. A touch viewport on a desktop GPU only exercises the alternative rendering path.

## Rebuilding and verification

The game serves directly from `dist/`. The baked assets are included. Run `python3 tools/standalone.py` to produce the offline HTML file. For browser checks, make Playwright available to Node and set `CHROME_BIN` if you use an installed Chromium browser.

```sh
node tools/check-film.cjs
node tools/check-film.cjs --touch
node tools/check-film.cjs --reduced
node tools/check-film.cjs --webgl1 --compact --no-float
node tools/check-fuji-sky.cjs
node tools/check-forest.cjs
node tools/check-surfaces.cjs
node tools/check-visibility.cjs
node tools/check-visibility.cjs --webgl1 --stages downhill
node tools/check-visibility.cjs --no-float --stages downhill
node tools/check-backlight.cjs
node tools/check-garage.cjs
node tools/check-chase-orbit.cjs
node tools/check-handling.cjs
node tools/check-presentation.cjs
node tools/check-activities-ui.cjs
node sound/sfx/check-mix.cjs
node sound/sfx/check-playback.cjs
```

The film test checks actual framebuffer pixels, including the body and wheel tags, visibility of the license plate and decals, and the effect of switching the shutter off. It also checks the four route environments, camera history, resize behavior and adaptive quality. For an HTTP build, run `node tools/check-startup.cjs http://127.0.0.1:8477/` while serving `dist/` on that port.

### Asset sources and tools

The lighting sources are [Poly Haven’s CC0 panoramas](https://polyhaven.com/license). Use the 1K Radiance HDR files named below with `node tools/bake-lighting.cjs /path/to/hdr-files`. Lighting and surface baking require Sharp.

| Course and time | Capture | Input file |
| --- | --- | --- |
| Haruna dawn | [Kloppenheim 06](https://polyhaven.com/a/kloppenheim_06_puresky) | `kloppenheim_06_puresky_1k.hdr` |
| Haruna night | [Dikhololo Night](https://polyhaven.com/a/dikhololo_night) | `dikhololo_night_1k.hdr` |
| Mikuni afternoon | [Kloofendal 48d Partly Cloudy](https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky) | `kloofendal_48d_partly_cloudy_puresky_1k.hdr` |
| Mikuni blue hour | [Qwantani Dawn](https://polyhaven.com/a/qwantani_dawn_puresky) | `qwantani_dawn_puresky_1k.hdr` |

The ground scans are listed in `tools/surfaces/fetch.py`. To rebuild them, install PyTorch, NumPy and Pillow, then run `fetch.py`, `prepare.py`, `train.py` and `tails.py` in that folder. Training one scan takes several minutes on four CPU cores. `node tools/check-surfaces.cjs` decodes pages with an independent implementation and compares them with the GPU.

`node tools/benchmark.cjs dist --out results --shots --time` photographs fixed views and times a scripted drive. It works on any release, so two builds can be measured with the same views and motion. Each build runs at its own preset; add `--render-scale 1` for equal scene pixels.

Run `node tools/bake-finishes.cjs` to rebuild the packed surface details. After changing a car’s geometry, use `node tools/bake-car-occlusion.cjs http://127.0.0.1:8477/ dist/assets/art/ae86-occlusion.webp ae86` with the relevant output and vehicle ID. After changing lighting or scenery, serve the updated game and rebuild the route reflections.

```sh
node tools/bake-reflections.cjs http://127.0.0.1:8477/ haruna
node tools/bake-reflections.cjs http://127.0.0.1:8477/ haruna --night
node tools/bake-reflections.cjs http://127.0.0.1:8477/ fuji
node tools/bake-reflections.cjs http://127.0.0.1:8477/ fuji --night
```

To regenerate the effects, install SuperCollider and run `python3 sound/sfx/render.py`. Set `SCLANG` if the executable is outside the standard path. The game plays back the finished sounds locally and needs no synthesis process at runtime.
