# Tofu Touge

A Three.js drift game on two Japanese mountain passes. Choose from six cars, from the 1983 Sprinter Trueno to a twin-turbo Skyline GT-R. Deliver tofu through the wet cedar forest of Haruna or along a ridge above Lake Yamanaka with Mount Fuji across the water. Each pass has an uphill and downhill run, and each car keeps its own records.

**[Play in your browser](https://bhaisley.github.io/tofu-touge/)** · [Download the offline game](https://github.com/bhaisley/tofu-touge/releases/latest/download/Tofu-Touge.html) · [Watch the full downhill run](https://bhaisley.github.io/tofu-touge/docs/media/haruna-full-run.mp4)

## Six new silhouettes · v0.8.1

**[Compare all six cars](https://bhaisley.github.io/tofu-touge/docs/garage/?exterior)** · [Watch the 54-second film](https://bhaisley.github.io/tofu-touge/docs/media/exterior-tour.mp4) · [Get v0.8.1](https://github.com/bhaisley/tofu-touge/releases/tag/v0.8.1)

[![The six revised cars at Haruna, including the single wing on the yellow RX-7 and the sharper white Savanna](docs/media/exterior-lineup.jpg)](https://bhaisley.github.io/tofu-touge/docs/garage/?exterior)

Start with the [NEO86 in profile](https://bhaisley.github.io/tofu-touge/docs/garage/?exterior#neo86/roofSide). Drag the divider across the base of the windshield to see how the glass now flows into the roof. The [Trueno](https://bhaisley.github.io/tofu-touge/docs/garage/?exterior#ae86/windscreen) keeps its upright stance, with the upper edge of the windshield 26 mm lower. The [yellow RX-7](https://bhaisley.github.io/tofu-touge/docs/garage/?exterior#fd3s/inspectRear) carries one high blade between upright fins. The [white RX-7](https://bhaisley.github.io/tofu-touge/docs/garage/?exterior#fc3s/ortho) has a flatter roof, crisper wheel arches and a swept rear pillar.

Switch between the [Impreza](https://bhaisley.github.io/tofu-touge/docs/garage/?exterior#gc8/roofSide) and [Skyline](https://bhaisley.github.io/tofu-touge/docs/garage/?exterior#bnr32/roofSide) at the same angle to see how the roof crowns differ. Each car keeps its driving position, handling, sound and records. [Measurements and photo references](docs/bodywork.md)

**Watch tour** starts at the selected car. Each chapter pairs a walkaround with a drift on Haruna or Mikuni. The footage uses scripted controls, the game’s physics and its own engine and tire sounds. [Download the full-quality film](https://github.com/bhaisley/tofu-touge/releases/download/v0.8.1/Tofu-Touge-Exterior.mp4)

## Behind the wheel · v0.8.0

**[Explore the cabins](https://bhaisley.github.io/tofu-touge/docs/garage/)** · [Watch the garage tour](https://bhaisley.github.io/tofu-touge/docs/media/garage-tour.mp4) · [Get the release](https://github.com/bhaisley/tofu-touge/releases/tag/v0.8.0)

[![Passenger-side view of the six right-hand-drive cabins at Haruna](docs/media/garage-interiors.jpg)](https://bhaisley.github.io/tofu-touge/docs/garage/)

Select **Garage → Interior** to look around the parked car. The Trueno has a two-tone burgundy dash, striped seats and analog instruments. The RX-7s, Impreza and Skyline have new body profiles, wheels, glass, lights and individually modeled cabins. The NEO86 keeps its widebody and flat rear wing. [See the four revised cars from both ends](docs/media/rival-bodywork.jpg)

On the road, press **C** three times from Chase to enter **Cockpit**. Watch the wheel, gloves, speedometer and rev counter as you countersteer. Drag with the left mouse button to look across the dashboard or check a mirror. Release to look forward again. **C** once more returns to Chase.

The six cars now have revised bodywork, materials and individual engine mixes. Drive Haruna at dawn to see the trees reflected in the roof and the wet road. On Mikuni Ascent, watch the headlight beams, plate lights and blue-hour reflections. The pause menu includes a motion blur switch on supported displays.

Use the gallery divider to compare the cars before and after this update. Choose **Cockpit** to compare day and night. **Watch tour** jumps to the selected car in a 54-second video with engine and tire audio. The driving clips use scripted steering, throttle, brake and handbrake inputs with the game’s physics. [Download the full-quality tour](https://github.com/bhaisley/tofu-touge/releases/download/v0.8.0/Garage-tour.mp4)

The game uses a scene-linear HDR renderer, a lighter path for touch devices and a direct rendering fallback. [Rendering notes, photo references and test commands](docs/rendering.md) cover the visual changes, audio system and hardware checks. Rebuild the offline game with `python3 tools/standalone.py`.

## Six-car garage · v0.7.2

[![All six playable cars photographed from the rear at Haruna](docs/media/haruna-garage.jpg)](https://bhaisley.github.io/tofu-touge/docs/fleet/)

Compare each car from five matched camera angles. The Trueno has a longer glass hatch and a shorter folded lip. Both RX-7s carry one-piece wraparound rear glass. The Impreza and Skyline each have their own rear pillar, trunk and spoiler geometry. The NEO86 comparison shows the earlier correction to the deck below its rear window. All six cars now carry baked contact shading on their bodywork and wheels. [Open the before-and-after gallery](https://bhaisley.github.io/tofu-touge/docs/fleet/)

## Akina Rivals · v0.7.1

![Four playable cars at Haruna, with the Takahashi brothers’ RX-7s above the Fujiwara Impreza and Nakazato Skyline](docs/media/akina-rivals.jpg)

The four rivals have revised bodywork, glass, lights and wheels. See each playable car beside a photograph of its full-size counterpart, with catalogue dimensions and measurements from the game. [Road cars beside the game models](docs/akina-rivals.md#road-cars-beside-the-game-models)

Netorabo voters tied the Takahashi brothers’ Mazdas for first place. Takumi’s Trueno was already playable, so the next two places in the garage went to Bunta’s two-door Subaru and Nakazato’s Skyline. [Original poll and vote counts](https://nlab.itmedia.co.jp/research/articles/2098470/5/)

| Driver | Car | What to look and listen for |
| --- | --- | --- |
| Keisuke Takahashi | [Mazda RX-7 Type R · FD3S](https://bhaisley.github.io/tofu-touge/dist/?car=fd3s) | Yellow Akina bodywork, tall wing and a sharper rotary note as the second turbo comes in |
| Ryosuke Takahashi | [Mazda Savanna RX-7 ∞ III · FC3S](https://bhaisley.github.io/tofu-touge/dist/?car=fc3s) | White liftback, low spoiler, offset plate and a single turbo that builds through the middle of the rev range |
| Bunta Fujiwara | [Subaru Impreza WRX Type R STi Version V · GC8](https://bhaisley.github.io/tofu-touge/dist/?car=gc8) | Blue two-door, gold wheels, uneven boxer exhaust beat and a rear-biased center differential |
| Takeshi Nakazato | [Nissan Skyline GT-R V-spec II · BNR32](https://bhaisley.github.io/tofu-touge/dist/?car=bnr32) | Black pearl, four round tail lamps and a twin-turbo straight-six that sends more drive forward as the rear tires slip |

Hear each engine idle, accelerate through a shift and lift off at Haruna. The FD starts at 0 seconds, the FC at 7, the Subaru at 14 and the Skyline at 21. [Listen to the four in-game engines](https://bhaisley.github.io/tofu-touge/docs/media/akina-engines.m4a)

Each car has its own running gear, dashboard cup position and personal-best ghost. All four can run Haruna and Mikuni in either direction. [Dimensions, character builds and handling results](docs/akina-rivals.md)

## Driving School · v0.6.0

![The Trueno sliding through Cedar Ridge with the countersteering cue in the chase view](docs/media/haruna-driving-school.jpg)

**Hairpin school** puts you in a rolling AE86 a few seconds before a left-hand bend at Haruna. Use the brake and turn-in boards, catch the slide, then straighten the car to bank the points. The exit report shows your entry speed, banked score and one tip for your next attempt. Retry immediately with R, controller B or the on-screen button. [Drive the hairpin](https://bhaisley.github.io/tofu-touge/dist/?event=hairpin)

**Water-cup delivery** challenges you to finish with at least 90% of the water. The dashboard cup shows braking, cornering and abrupt changes of direction. A gauge beside the cargo display lets you see the surface and remaining water from every camera. Open **Activities** to try it on either pass, in either direction, with your selected car. [Start a water-cup delivery](https://bhaisley.github.io/tofu-touge/dist/?event=cup)

Regular deliveries save your fastest time and highest drift score separately for each car and direction. Sector splits show where you gained or lost time against your fastest run. Switch on **Personal-best ghost** in Activities or the pause menu to follow that run on the road. Existing records carry over. Your next time record adds the replay and sector comparison data.

**Mikuni benchmark** drives the NEO86 through the same blue-hour switchback four times with headlights, road reflections and tire effects. After one warm-up, the game reports frame intervals for the three timed passes, including the 95th percentile, 99th percentile and worst frame. Open it on the device you want to measure and keep Safari or your browser in the foreground. [Run the device benchmark](https://bhaisley.github.io/tofu-touge/dist/?benchmark=mikuni)

On a physical fourth-generation iPad Air in Safari, two fresh starts of v0.6.0 measured 45 ms and 34 ms at the 95th percentile. Their worst frames were 55 ms and 39 ms. Safari reset WebGL during the second warm-up. The game restarted the run automatically before collecting the three measured passes. Cold preparation took about 17 seconds on this device.

## Sprinter Trueno AE86

![The playable white-and-black Trueno showing its hatchback, panda paint and retractable headlamps](docs/media/ae86-trueno.jpg)

The garage’s second car is the Japanese-market 1983 GT APEX three-door. Its 4.205 m body sits on a 2.400 m wheelbase. The panda paint, eight-spoke wheels and Fujiwara Tofu Shop lettering recall the delivery car from *Initial D*. The headlamps retract for daylight and rise on the night runs. The hatch glass follows the liftback into a raised rubber seal. The rear lamp clusters illuminate independently for braking and reverse. [Drive the AE86 at Haruna](https://bhaisley.github.io/tofu-touge/dist/?stage=downhill&car=ae86) · [Toyota’s vehicle specifications](https://www.toyota-global.com/company/history_of_toyota/75years/vehicle_lineage/car/id60009032/index.html)

The naturally aspirated 1,587 cc 4A-GEU sends power to the rear axle through five forward ratios. Its intake opens up as revs rise. This 17-second recording from the game mixer takes it from idle through acceleration, two shifts and a throttle lift. [Hear the Trueno](https://bhaisley.github.io/tofu-touge/playtest/trueno-engine.m4a) · [Toyota’s 1983 engine description](https://global.toyota/en/detail/7739043)

In this seven-second gameplay clip, the AE86 reaches 30.7° of slip on a wet Haruna hairpin and banks 706 drift points with its cargo intact. The recording uses the chase camera, scripted gamepad inputs and live engine and tire mix. [Watch the drift](https://bhaisley.github.io/tofu-touge/playtest/trueno-hairpin.mp4) · [Model dimensions and build references](docs/ae86.md)

## Mikuni Pass

![The playable NEO86 on Mikuni Pass facing Mount Fuji in late afternoon and blue hour](docs/media/mikuni-pass.jpg)

Descend from Myojin ridge past the Panorama-dai overlook to the Hirano switchbacks in late afternoon. For the return run, leave Hirano before sunrise and climb 186 m with the headlights on. Wind ripples break up the reflections of the opposite bank on Lake Yamanaka. Both deliveries follow the same 4.60 km of asphalt. The bends are original to the game. The length, elevation change and location of the overlook follow Yamanashi’s published cycling profile. [Drive the descent](https://bhaisley.github.io/tofu-touge/dist/?stage=fuji-downhill) · [Drive the ascent](https://bhaisley.github.io/tofu-touge/dist/?stage=fuji-uphill) · [Yamanashi course profile](https://www.yamanashi-kankou.jp/zenryoku/hill-climb/hyakusaka/course/921/index.html)

## Haruna after dark

![The NEO86 climbing Five Hairpins at night, with headlights on the wet pavement and twin exhaust flames](docs/media/haruna-night-ascent.jpg)

Choose **Haruna Pass** and **Uphill · Night** to leave Fujiwara Tofu and climb 257 m through Valley Climb, Five Hairpins and Cedar Summit. The dawn descent returns to the shop along the same 3.11 km of wet switchbacks. This frame is from a complete night delivery using the standard gamepad inputs. [Drive Haruna at dawn](https://bhaisley.github.io/tofu-touge/dist/?stage=downhill) · [Drive Haruna at night](https://bhaisley.github.io/tofu-touge/dist/?stage=uphill)

## Promotional concept

![Tofu Touge illustrated poster with the white-and-black NEO86 sliding through a wet mountain switchback](docs/media/tofu-touge-concept.png)

An original illustrated poster for the Haruna Downhill release.

## Full downhill run

[![Watch the full descent. The NEO86 holds a slide on the final approach to the tofu shop.](docs/media/valley-approach.jpg)](https://bhaisley.github.io/tofu-touge/docs/media/haruna-full-run.mp4)

In the original v0.1.0 downhill release, the delivery clock stops at **02:21.04** with **6,732 drift points** and **100% tofu condition**. The peak slide reaches **40.1°**. A scripted driver used the standard analog gamepad controls for the entire run, from the starting grid through all three sectors. The stereo audio comes from the game, including the engine, tires and the radio’s transition from *Daybreak Signal* to *Kōri no Hibana*.

[Watch in your browser · 720p60](https://bhaisley.github.io/tofu-touge/docs/media/haruna-full-run.mp4) · [Download the full-resolution video · 1080p60](https://github.com/bhaisley/tofu-touge/releases/download/v0.1.0/Haruna-Full-Run.mp4) · [Repository copy](docs/media/haruna-full-run.mp4)

## Screenshots

| Haruna · Night | Mikuni · Blue hour |
| --- | --- |
| ![NEO86 outside the tofu shop at night, showing the flat white trunk spoiler](dist/assets/art/haruna-night.webp) | ![NEO86 above Lake Yamanaka, with Fuji behind the flat rear wing](dist/assets/art/mikuni-blue-hour.webp) |

| Cedar ridge · 40° of slip | Five hairpins · countersteering into the bend |
| --- | --- |
| ![The GR86 sliding past a stone retaining wall on Cedar ridge](docs/media/cedar-ridge-drift.jpg) | ![The low chase camera looking over the valley as the GR86 drifts through a left-hand hairpin](docs/media/five-hairpins.jpg) |
| **NEO86 · walkaround** | **Tofu delivered · all three sector splits** |
| ![The playable white-and-black NEO86 in front of a torii gate](docs/media/neo86-walkaround.png) | ![Delivery results with a time of 02:21.04, 6,732 drift points and 100 percent tofu condition](docs/media/tofu-delivered.png) |

The four Haruna gameplay frames in the second table come directly from v0.1.0. [Original title screen](docs/media/haruna-title.png) · [Capture details](MEDIA_PROVENANCE.json)

## Play

Open the browser edition or download **Tofu-Touge.html** and open it in a browser with WebGL enabled. The single-file edition embeds the renderer, models, art, fonts, soundtrack, and effects for offline play. [Play online](https://bhaisley.github.io/tofu-touge/) · [Download the standalone game](https://github.com/bhaisley/tofu-touge/releases/latest/download/Tofu-Touge.html)

Open **Garage** on the title screen to inspect and choose any of the six cars. You can also switch cars with the arrow beside the garage tile. Your selection carries into the race and is remembered on your next visit. On Mikuni the car parks by Panorama-dai. Drag or use the arrow keys to orbit, and scroll, pinch, or press + / − to zoom. The right stick rotates the view on a standard gamepad. **Back** or Escape returns to the menu. [NEO86 rear and flat spoiler](playtest/neo86-kit-rear.jpg) · [Rear glass close-up](playtest/neo86-rear-glass.jpg) · [Walkaround photographs](playtest/neo86-walkaround.jpg)

In **Garage**, switch between **Interior** and **Exterior** with the on-screen button, **C** or **Y** on a standard controller. In a run, the camera order is Chase → Low Chase → Bonnet → Cockpit. The pause menu also has a camera switch.

While driving in **Chase** or **Low Chase**, hold the left mouse button and drag to look around the car. Drag sideways for a full orbit and vertically to change the viewing angle. Release the button to ease back behind the car. You can keep steering, accelerating and drifting throughout.

Open **Radio** to audition any track and select the music for your run. The nine songs play in sequence. Press **N** or **D-pad right** to skip while driving. Opening the radio mid-run pauses the car and keeps the music playing. **Radio** and **Pause** both have separate **Sound effects** and **Music** sliders. The game remembers your levels, selected course and song between visits.

Watch the GR86 drift through a Haruna hairpin with **Kōri no Hibana** on the radio. The seven-second chase-camera recording includes the engine, tire screech and music as mixed by the game. [Watch the hairpin](playtest/haruna-hairpin.mp4) · [Hear the engine in isolation](playtest/ae86-engine-run.m4a)

The pass is set just after rain. Water collects between drying tire tracks, while sugi, maple and silvergrass line the bends. [Earlier wheel, glass and meadow comparison](playtest/haruna-detail-update.jpg) · [Earlier environment comparison](playtest/haruna-environment.jpg)

For the editable static edition, run the following command from this directory and open the loopback address the server prints.

```sh
python3 -m http.server 8477 --bind 127.0.0.1 --directory dist
```

Use WASD or the arrow keys to drive. Brake before a hairpin, turn in and pull Space briefly to lock the rear wheels. Release Space, feed in throttle and tap opposite steer to balance the slide. The drift readout shows your body slip angle. Straightening up banks the chain. Barrier hits cost tofu condition and break a live chain. Reaching zero condition ends the delivery. R recovers the car with a three-second penalty, C cycles cameras, M toggles sound, and Escape pauses.

The Controls screen lists bindings for standard gamepads and touchscreens. On a controller, use D-pad up or down to select the mountain and left or right to select the direction. On a phone, the steering and pedals accept simultaneous touches. In portrait the handbrake sits above the brake, leaving room to keep a thumb on the accelerator. The results show all three sector splits. The game saves personal bests for each pass and direction in the browser when local storage is available.

## Build and assets

The editable game lives in `dist/` and can be served by a static HTTP server. Rebuild the offline edition with `python3 tools/standalone.py`. Three.js r160.1 and the Barlow fonts ship with their licenses in `dist/vendor/` and `dist/assets/fonts/`.

The GR86 and the pass are authored in JavaScript. Toyota publishes a 2,575 mm wheelbase, a 1,550 mm rear track and a roof height of 1,280 mm, or 1,310 mm including the antenna. Its rear and rear-quarter photographs guided the shape of the cabin. Result Japan exhibited its NEO86 on a 2014 ZN6. The game adapts its pop-up headlamps, overfenders, apron, trunk spoiler and eight-spoke wheels to the later GR86, with a right-hand-drive interior and tofu-shop lettering on the driver’s door. [Toyota specifications](https://global.toyota/en/newsroom/toyota/36247827.html) · [Toyota exterior photographs](https://media.toyota.co.uk/images/gr86-exterior-static-2022-current/) · [Result Japan’s NEO86 gallery](https://result-japan.net/items/696f0367286e6359c84cba20) · [Tokyo Auto Salon exhibit](https://www.tokyoautosalon.jp/2026/clist02/91001)

The white NEO86 show car guided the short deck, flat upper blade, hooked tail lamps and black TOYOTA garnish. In the model the central 1.21 m of the blade shares one height, and the end bevels meet the quarters. The center stop lamp sits under the lip. A single high plate mount takes the black NEO86 exhibition plate in the garage and the Gunma registration during deliveries. The black apron wraps behind both rear wheels around twin exhaust tips. Trees and sky openings reflect across the pearl body and glossy black trim as the car turns. [Matched in-game rear views](playtest/neo86-kit-rear.jpg)

The modeled rear glass measures about 1.225 m at its widest. The straight line from the center of the roof edge to the center of the sill is 0.738 m long and drops 0.189 m. The target outline comes from photographs. Toyota’s stock rear track supplied the scale for the straight-rear view, and a high rear-quarter view located the glass relative to the wheels. The lower edge bows toward the trunk and its corners meet the painted pillars. The cage diagonal clears the back of the driver’s headrest by 74 mm. The game’s widened wheel tracks measure 1.756 m front and 1.798 m rear. With the wheels straight, the sidewalls sit about 11 mm inside the front flare crowns and 13 mm inside the rear crowns. [Toyota Japan catalog, rear-quarter view](https://toyota.jp/pages/contents/request/webcatalog/86/gr86_main.pdf#page=6) · [Rear glass comparison](playtest/neo86-rear-glass.jpg) · [Wheel detail](playtest/haruna-detail-update.jpg)

The soundtrack was composed and rendered locally with YuE2. The radio crossfades on the Web Audio clock and keeps the current song and the next song decoded. All nine tracks are included in the offline HTML. [Night Delivery production notes](sound/music/night-delivery.md) · [Haruna scores and lyrics](sound/music/haruna-radio.md) · [Mikuni scores and lyrics](sound/music/mikuni-radio.md)

| Track | Style | Tempo |
| --- | --- | --- |
| [Night Delivery](dist/assets/music/night-delivery.mp3) | Arcade eurobeat | 150 BPM |
| [Cedar Afterglow](dist/assets/music/cedar-afterglow.mp3) | Flute-led Japanese jazz-hop | 92 BPM |
| [Rain on the Engawa](dist/assets/music/rain-on-the-engawa.mp3) | Electric-piano lo-fi hip-hop | 76 BPM |
| [Daybreak Signal](dist/assets/music/daybreak-signal.mp3) | Guitar-led J-pop with an original Japanese chorus | 143 BPM |
| [Kōri no Hibana](dist/assets/music/kori-no-hibana.mp3) | Japanese kawaii metal with a sung refrain and double-kick drums | 180 BPM |
| [Glass Lake Express](dist/assets/music/glass-lake-express.mp3) | Japanese city pop with an original sung chorus | 119 BPM |
| [Lanterns on Yamanaka](dist/assets/music/lanterns-on-yamanaka.mp3) | Koto drum and bass | 170 BPM |
| [Myojin Redline](dist/assets/music/myojin-redline.mp3) | Shamisen and taiko festival rock | 140 BPM |
| [Hirano After Hours](dist/assets/music/hirano-after-hours.mp3) | Late-night Japanese jazz fusion | 102 BPM |

Each car has six original engine layers synthesized in SuperCollider. Tire sound follows front and rear slip, lockup and wheel speed. The road mix follows each wheel over asphalt, water and gravel. The exhaust, induction, turbo and wall reflections change with the camera. On the turbocharged NEO86, pressure builds with sustained throttle and engine speed, up to 0.35 bar. Lifting or upshifting under boost vents the blow-off valve. A hot exhaust can pop on the throttle cut, with a brief flame at each outlet. Front-tire scrub, rear breakaway and handbrake lock have separate voices. The editable synthesis code is in `sound/sfx/`. [Artwork and material credits](art-direction.md)

The turbo whistle rises as boost builds, then settles under the engine at sustained throttle. An earlier mix comparison plays the same bonnet-view acceleration twice at matched engine and master levels. The original mix plays first and the revised mix begins at 8.6 seconds. [Hear the comparison](https://bhaisley.github.io/tofu-touge/playtest/turbo-bonnet-comparison.m4a)

The NEO86 uses original synthesized exhaust recordings at 960, 2,400, 3,600 and 6,600 RPM, with separate intake and closed-throttle sounds. Its six layers follow the four-cylinder firing cycle through shifts. The exterior exhaust was tuned against the parked and departing car in noplansco’s mountain run. The onboard section informed the fuller low mids in bonnet view. Passing a stone retaining wall adds one short reflection on that side of the road. [Parked and pulling away at 0:43](https://www.youtube.com/watch?v=sBC2tZZuXr0&t=43s) · [Onboard at 1:22](https://www.youtube.com/watch?v=sBC2tZZuXr0&t=82s) · [Exterior pass at 1:30](https://www.youtube.com/watch?v=sBC2tZZuXr0&t=90s)

## Handling and chase cameras

The title screen prepares the selected pass in short batches. You can change mountains, open the radio or read the controls while it loads. Switching directions reuses the road and its scenery. Changing mountains releases the previous graphics context. Before a countdown begins, the renderer prepares the shaders, textures and lights for that stage. During a run, shadows, wet asphalt and roadside mirrors use simpler geometry for details too small to resolve in those views. The main camera draws the selected car at full detail. On Mikuni, each camera culls mountainside tiles independently. The grass sprays appear in wet-road reflections, while the main view also draws the individual blades. The game loads the 4096 × 1024 horizon for the selected time of day when you first enter that run.

The chassis runs at 120 Hz. The front and rear tires share their available grip between cornering and longitudinal force. Braking shifts load forward. The Toyotas and Mazdas power the rear axle. The Subaru and Nissan also drive the front tires, with a different torque split for each car. A short rear lock can initiate a drift. Both rear contact patches lay rubber in proportion to slip. Hot tires leave a smoke plume on drier asphalt and throw more spray across standing water. The cameras, wheels and tire trails share an interpolated pose.

Run `node tools/check-handling.cjs` to reproduce braking, throttle oversteer, a keyboard and an analog hairpin, a complete delivery, and a glancing barrier hit. Run `node tools/check-presentation.cjs` to check motion between physics ticks across several display rates and a recovery. Run `node sound/sfx/check-mix.cjs` to check tire levels, engine response, the camera perspectives and wall reflections.

Run `node tools/check-activities.cjs` for a clean lesson attempt, a grip-only attempt, full water-cup deliveries with all six cars and ghost interpolation across recovery. With Playwright and Chromium, `node tools/check-activities-ui.cjs` plays the full lesson, delivery and replay through the menus. It uses the offline edition by default and also accepts a served game URL.

For the first-time-driver playtest, open the hairpin lesson for each new driver and count the attempt on which **Clean drift** first appears. The target is four of five drivers within three attempts.

Run `node tools/check-chase-orbit.cjs` to check mouse capture, release, cockpit pan limits and chase-camera clearance during a slide in either direction of the pass.

Run `node tools/check-forest.cjs` to verify vegetation placement and visibility on both passes. With Playwright and Chromium, `node tools/check-startup.cjs` exercises both starts, cancellation and recovery after WebGL context loss. Pass it the served game URL to also check the menu with a delayed graphics download.

With Playwright and Chromium installed, `node tools/check-radio.cjs` exercises the offline song picker, measures audible output from all nine tracks, and checks crossfades, rapid skips, pause and resume, and the saved selection. `node tools/check-touch.cjs` drives both stages and checks phone layouts, simultaneous touches, legacy records and the independent volume controls. Set `CHROME_BIN` to use an existing Chromium installation.

Run `node tools/check-backlight.cjs` to measure the glass, cage clearance and flat spoiler, trace the two-tone finish behind both wheels, verify the plate mounting and check all three brake lights in both chase cameras. Run `node tools/check-passes.cjs` to check both Mikuni starts, the Hirano ridge at two zoom levels, moving reflections on Lake Yamanaka, and map switching. Add `--webgl1` to exercise the older renderer. Run `node tools/check-garage.cjs` to measure windshield curvature and check the two RX-7 spoilers, car selection, cockpit visibility, steering, persistence, restarts and graphics recovery.

## Production decisions

This build has six selectable cars, two mountain passes, single-player delivery time attack, and accessible arcade handling. For a larger production, the decisions that change the work most are the minimum hardware and frame-rate target, intended controller or wheel support, handling reference, and number of passes, cars, rival drivers, and campaign events. A dimensioned scan or CAD model of the conversion would support a more exact exterior. Vehicle-specific recordings under load would support a future modern GR86 sound tune. Driver playtests on target hardware would help refine handling. Commercial planning should include the intended Toyota and Initial D branding permissions and review of the music model’s commercial terms.
