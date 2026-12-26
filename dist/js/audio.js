/* Tofu Touge. The driving voices are original offline SuperCollider renders. */
(() => {
  "use strict";

  const scriptUrl = document.currentScript?.src;
  const engineRpm = {
    "engine-idle": 960,
    "engine-low": 2400,
    "engine-drive": 3600,
    "engine-high": 6600,
    "engine-coast": 3600,
    "engine-intake": 5400,
  };
  const engineNames = Object.keys(engineRpm);
  const truenoSounds = Object.fromEntries(engineNames.map(name => [name, name.replace("engine-", "trueno-")]));
  const continuousSounds = ["tire-scrub", "tire-squeal", "tire-front", "tire-lock", "turbo-spool",
    "road-air", "road-roll", "road-gravel", "road-water"];
  // Stationary outlet resonances stay with the car as its sampled engine
  // follows the tach. The inlet, turbo and vent have different paths, too.
  const voices = {
    neo86: { outlet: 421, inlet: 1.00, compressor: 1.00, valve: 1.00, pop: 1.00 },
    ae86:  { outlet: 487, inlet: 1.12, compressor: 0,    valve: 0,    pop: 0    },
    fd3s:  { outlet: 688, inlet: 0.93, compressor: 1.09, valve: 1.15, pop: 1.17 },
    fc3s:  { outlet: 473, inlet: 0.90, compressor: 0.86, valve: 0.89, pop: 1.08 },
    gc8:   { outlet: 326, inlet: 0.78, compressor: 0.94, valve: 0.82, pop: 0.88 },
    bnr32: { outlet: 512, inlet: 1.03, compressor: 1.04, valve: 1.06, pop: 0.91 },
  };
  const cues = {
    shift: { volume: 0.29, interval: 0.15, varies: true },
    overrun: { volume: 0.53, interval: 0.68, varies: true },
    // The drivetrain owns both releases. Two simulation events can reach
    // the audio clock in one display frame when the renderer catches up.
    blowoff: { volume: 0.72, interval: 0, varies: true },
    afterfire: { volume: 0.71, interval: 0, varies: true },
    impact: { volume: 0.85, interval: 0.38, varies: true },
    checkpoint: { volume: 0.31, interval: 0.50 },
    go: { volume: 0.33, interval: 0.50 },
    finish: { volume: 0.38, interval: 0.80 },
  };

  const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
  const valid = (value, fallback = 0) => Number.isFinite(value) ? value : fallback;
  const unit = value => clamp(valid(value), 0, 1);
  function smooth(low, high, value) {
    const t = clamp((value - low) / (high - low), 0, 1);
    return t * t * (3 - 2 * t);
  }
  function soundUrl(name) {
    const filename = name + ".wav";
    if (window.TougeEmbeddedAudio?.[filename]) return window.TougeEmbeddedAudio[filename];
    const asset = filename + "?v=0.8.0";
    return scriptUrl
      ? new URL("../assets/sfx/" + asset, scriptUrl).href
      : new URL("assets/sfx/" + asset, document.baseURI).href;
  }

  class TougeAudio {
    // Use the same puddles as the spray, and project the four contact patches
    // into the road frame. A tail kicked onto gravel is audible even when
    // the centre of the car is still on the asphalt.
    static driveTelemetry(drive, world) {
      const { contact, tune, heading } = drive;
      const water = world?.spray?.contactWater;
      const cameraMode = world?.cameraMode ?? 0;
      const facing = cameraMode >= 2 ? heading : world?.orbitHeading ?? world?.viewHeading ?? heading;
      const yaw = valid(heading - contact?.heading);
      const across = Math.sin(yaw), side = Math.abs(Math.cos(yaw));
      const track = world?.car?.axles;
      const front = valid(tune?.frontArm, 1.2);
      const rear = valid(tune?.wheelbase, 2.4) - front;
      const frontHalf = side * valid(track?.frontTrack, 1.46) * .5;
      const rearHalf = side * valid(track?.rearTrack, 1.46) * .5;
      const offset = valid(contact?.offset), width = valid(drive.course?.half, 4.85);
      const frontOffset = offset + front * across, rearOffset = offset - rear * across;
      const left = -Math.min(frontOffset - frontHalf, rearOffset - rearHalf);
      const right = Math.max(frontOffset + frontHalf, rearOffset + rearHalf);
      const shoulder = smooth(width - .085, width + .30, Math.max(left, right));
      return {
        rpm: drive.rpm, speed: drive.kmh, gear: drive.gear, shiftTime: drive.shiftTime,
        throttle: drive.throttle, engineLoad: drive.engineLoad, brake: drive.brake,
        boost: drive.boost, turboSpeed: drive.turboSpeed, limiter: tune?.limiter,
        slip: drive.slip, tireScrub: drive.tireScrub, handbrake: drive.handbrake,
        frontSlipAngle: drive.frontSlipAngle, rearSlipAngle: drive.rearSlipAngle,
        rearLock: drive.rearLock, wheelspin: drive.wheelspin, angle: drive.angle,
        lateralG: drive.lateralG, longitudinalG: drive.longitudinalG,
        gravel: shoulder ? Math.sign(right - left) * shoulder : 0,
        waterLeft: water?.[0], waterRight: water?.[1],
        cameraMode, viewAngle: valid(heading - facing), placementId: drive.placementId,
        wall: world?.wallReflection?.(contact, heading) ?? null,
      };
    }

    constructor({ radio = null, musicUrl = "" } = {}) {
      this.radio = radio || (musicUrl ? new TougeRadio([{id:"night-delivery", title:"Night Delivery", url:musicUrl}]) : null);
      this.musicPreview = false;
      this.vehicleId = "neo86";
      this.context = null;
      this.preloadedCue = null;
      this.active = false;
      this.enabled = true;
      this.musicEnabled = true;
      this.soundVolume = 1;
      this.musicVolume = 1;
      this.buffers = new Map();
      this.loading = new Map();
      this.loops = new Map();
      this.targets = new WeakMap();
      this.lastCue = new Map();
      this.pendingCue = new Map();
      this.playingCues = new Set();
      if (this.radio) this.radio.onBuffer = buffer => this.buffers.set("music", buffer);
      this.lastMix = 0;
      this.resetMotion();
      this.telemetry = {
        rpm: 1050, speed: 0, slip: 0, throttle: 0, brake: 0, gear: 0,
        engineLoad: 0, boost: 0, tireScrub: 0, frontSlipAngle: 0, rearSlipAngle: 0,
        rearLock: 0, wheelspin: 0, hasAxleSlip: false, handbrake: false, angle: 0, cameraMode: 0, wall: null,
        turboSpeed: 0, lateralG: 0, longitudinalG: 0, viewAngle: 0, shiftTime: 0, limiter: 9000,
        gravel: 0, waterLeft: 0, waterRight: 0,
      };
    }

    resetMotion() {
      this.shiftStarted = -Infinity;
      this.shiftGear = this.shiftLoad = 0;
      this.downshift = false;
      this.filteredLoad = 0;
      this.tireStrain = 0;
      this.compressorSpeed = 0;
      this.intakeOpening = 0;
      this.waterLevel = 0;
      this.nextMix = 0;
    }

    prepareOutput() {
      if (this.context || this.preloadedCue || !(window.AudioContext || window.webkitAudioContext)) return;
      // Buffering the short shift cue lets the browser discover its output
      // device asynchronously. The live context still opens on a gesture.
      const cue = this.preloadedCue = document.createElement("audio");
      cue.preload = "auto";
      cue.src = soundUrl("shift");
    }

    // Called directly in a keyboard, mouse or touch gesture.
    unlock() {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) return Promise.resolve(false);
      if (!this.context) {
        try {
          this.context = new Audio({ latencyHint: "interactive" });
        } catch {
          return Promise.resolve(false);
        }
        this.preloadedCue = null;
        const ctx = this.context;
        this.master = ctx.createGain();
        this.master.gain.value = this.enabled ? 0.88 : 0;
        const limiter = ctx.createDynamicsCompressor();
        limiter.threshold.value = -7;
        limiter.knee.value = 5;
        limiter.ratio.value = 5;
        limiter.attack.value = 0.005;
        limiter.release.value = 0.15;
        // Leave the ordinary mix linear. A rare coincident rail hit and
        // checkpoint can outrun the compressor's attack on a drifting car.
        const ceiling = ctx.createWaveShaper();
        const curve = new Float32Array(2049);
        for (let i = 0; i < curve.length; i++) {
          const x = 2 * i / (curve.length - 1) - 1;
          const a = Math.abs(x);
          curve[i] = a <= 0.76 ? x : Math.sign(x) * (0.76 + 0.125 * Math.tanh((a - 0.76) / 0.125));
        }
        ceiling.curve = curve;
        ceiling.oversample = "2x";
        this.master.connect(limiter).connect(ceiling).connect(ctx.destination);

        this.soundBus = ctx.createGain();
        this.musicBus = ctx.createGain();
        this.soundBus.gain.value = this.soundVolume;
        this.musicBus.gain.value = this.musicVolume;
        this.soundBus.connect(this.master);
        this.musicBus.connect(this.master);
        this.driveBus = ctx.createGain();
        this.driveBus.gain.value = this.active ? 1 : 0;
        this.driveBus.connect(this.soundBus);
        this.engineFilter = ctx.createBiquadFilter();
        this.engineFilter.type = "lowpass";
        this.engineFilter.Q.value = 0.67;
        this.engineFilter.frequency.value = 2300;
        this.intakeFilter = ctx.createBiquadFilter();
        this.intakeFilter.type = "lowpass";
        this.intakeFilter.Q.value = 0.64;
        this.intakeFilter.frequency.value = 3100;
        // Body and outlet resonances stay at the car's acoustic frequencies
        // while the recordings follow RPM. The bonnet hears more low mids.
        this.outlet = ctx.createBiquadFilter();
        this.outlet.type = "peaking";
        this.outlet.frequency.value = voices[this.vehicleId].outlet;
        this.outlet.Q.value = 0.99;
        this.outlet.gain.value = 1.1;
        const motor = this.motorBody = ctx.createBiquadFilter();
        motor.type = "lowshelf";
        motor.frequency.value = 375;
        motor.gain.value = 0;
        const panner = () => ctx.createStereoPanner ? ctx.createStereoPanner() : ctx.createGain();
        this.tailPan = panner();
        this.inletPan = panner();
        this.engineFilter.connect(this.outlet).connect(this.tailPan).connect(motor);
        this.intakeFilter.connect(this.inletPan).connect(motor);
        motor.connect(this.driveBus);

        // A single, band-limited return from the visible stone wall. The
        // changing path length and the side of the road locate the reflection.
        const reflectionLow = ctx.createBiquadFilter();
        reflectionLow.type = "lowpass";
        reflectionLow.frequency.value = 2350;
        reflectionLow.Q.value = 0.625;
        const reflectionHigh = ctx.createBiquadFilter();
        reflectionHigh.type = "highpass";
        reflectionHigh.frequency.value = 155;
        reflectionHigh.Q.value = 0.60;
        this.wallDelay = ctx.createDelay(0.12);
        this.wallDelay.delayTime.value = 0.032;
        this.wallGain = ctx.createGain();
        this.wallGain.gain.value = 0;
        this.wallPan = panner();
        motor.connect(reflectionHigh).connect(reflectionLow).connect(this.wallDelay)
          .connect(this.wallGain).connect(this.wallPan).connect(this.driveBus);
        // Diffuse returns from the two verges. Two quiet, unequal paths
        // give the exhaust depth without a feedback tail or a convolution.
        this.verge = ctx.createGain();
        this.verge.gain.value = 0.08;
        reflectionLow.connect(this.verge);
        for (const side of [-1, 1]) {
          const delay = ctx.createDelay(.06), pan = panner();
          delay.delayTime.value = side < 0 ? .0173 : .0319;
          if (pan.pan) pan.pan.value = side * .91;
          this.verge.connect(delay).connect(pan).connect(this.driveBus);
        }
        this.tireBus = panner();
        this.frontTires = panner();
        this.gravelPan = panner();
        this.waterPan = panner();
        this.roadPan = panner();
        for (const bus of [this.tireBus, this.frontTires, this.gravelPan, this.waterPan, this.roadPan]) {
          bus.connect(this.driveBus);
        }
        const tireReturn = ctx.createGain();
        tireReturn.gain.value = .46;
        this.tireBus.connect(tireReturn);
        this.frontTires.connect(tireReturn);
        tireReturn.connect(reflectionHigh);
        this.loopBuses = {
          "turbo-spool": this.intakeFilter, "road-air": this.roadPan, "road-roll": this.roadPan,
          "road-gravel": this.gravelPan, "road-water": this.waterPan, "tire-front": this.frontTires,
        };
        this.radio?.connect(ctx, this.musicBus);
      }
      const ctx = this.context;
      const resumed = ctx.state === "running"
        ? Promise.resolve(true)
        : ctx.resume().then(() => true, () => false);

      this.loadVehicleSounds();
      this.syncMusic();
      return resumed;
    }

    engineAsset(name) {
      if (this.vehicleId === "ae86") return truenoSounds[name];
      return this.vehicleId === "neo86" ? name : name.replace("engine-",this.vehicleId+"-");
    }

    setVehicle(id) {
      const vehicleId = id === "ae86" || Object.prototype.hasOwnProperty.call(window.TougeRivals?.cars||{},id) ? id : "neo86";
      if (vehicleId === this.vehicleId) return;
      this.vehicleId = vehicleId;
      this.resetMotion();
      this.telemetry.gear = 0;
      this.update({ rpm: window.TougeRivals?.cars[vehicleId]?.idle ?? (vehicleId === "ae86" ? 850 : 1050) });
      this.pendingCue.clear();
      if (!this.context) return;
      const now = this.context.currentTime;
      this.stopCues();
      for (const name of engineNames) {
        const old = this.loops.get(name);
        if (!old) continue;
        old.gain.gain.setTargetAtTime(0, now, 0.006);
        old.source.stop(now + 0.045);
        this.loops.delete(name);
      }
      const turbo = this.loops.get("turbo-spool");
      if (turbo) this.ramp(turbo.gain.gain, 0, .008, now);
      this.loadVehicleSounds();
    }

    loadVehicleSounds() {
      const id = this.vehicleId;
      // Only fetch the selected motor. A returning request from a previous
      // choice may populate the cache, but it must never start that motor.
      Promise.all(engineNames.map(name => {
        const asset = this.engineAsset(name);
        return this.load(asset, soundUrl(asset));
      })).then(() => { if (id === this.vehicleId) this.startEngineVoices(); });
      for (const name of [...continuousSounds, ...Object.keys(cues)]) {
        if (id === "ae86" && (name === "turbo-spool" || name === "blowoff" || name === "afterfire")) continue;
        this.load(name, soundUrl(name));
      }
    }

    load(name, url) {
      if (this.buffers.has(name)) return Promise.resolve();
      if (this.loading.has(name)) return this.loading.get(name);
      const ctx = this.context;
      const request = fetch(url)
        .then(response => {
          if (!response.ok) throw Error("HTTP " + response.status);
          return response.arrayBuffer();
        })
        .then(bytes => ctx.decodeAudioData(bytes))
        .then(buffer => {
          if ((name === "road-air" || name === "road-roll") && buffer.numberOfChannels === 1 && ctx.createBuffer) {
            // The two sides hear different portions of one continuous bed.
            // Rotate the right channel once at decode time, keeping both
            // loop joins intact and avoiding a second source per wheel.
            const mono = buffer.getChannelData(0);
            const stereo = ctx.createBuffer(2, buffer.length, buffer.sampleRate);
            const offset = Math.round(buffer.length * .417);
            stereo.getChannelData(0).set(mono);
            stereo.getChannelData(1).set(mono.subarray(offset));
            stereo.getChannelData(1).set(mono.subarray(0, offset), buffer.length - offset);
            buffer = stereo;
          }
          this.buffers.set(name, buffer);
          if (continuousSounds.includes(name)) {
            const bus = this.loopBuses[name] || this.tireBus;
            this.startLoop(name, bus, ctx.currentTime, 1);
            this.mix();
          } else if (this.pendingCue.has(name)) {
            const pending = this.pendingCue.get(name);
            const expiry = name === "afterfire" || name === "blowoff" || name === "shift" || name === "overrun" ? 85 : 700;
            if (performance.now() - pending.time < expiry) this.event(name, pending.strength, pending.side);
          }
        })
        .catch(reason => console.warn("Tofu Touge audio could not load " + name, reason.message))
        .finally(() => {
          this.loading.delete(name);
          this.pendingCue.delete(name);
        });
      this.loading.set(name, request);
      return request;
    }

    startLoop(name, bus, when, rate, asset = name) {
      const ctx = this.context;
      const source = ctx.createBufferSource();
      source.buffer = this.buffers.get(asset);
      source.loop = true;
      source.playbackRate.value = rate;
      const gain = ctx.createGain();
      gain.gain.value = 0;
      source.connect(gain).connect(bus);
      source.onended = () => { source.disconnect(); gain.disconnect(); };
      source.start(when);
      this.loops.set(name, { source, gain });
    }

    startEngineVoices() {
      const ready = engineNames.filter(name => this.buffers.has(this.engineAsset(name)));
      if (ready.every(name => this.loops.has(name))) return;
      const ctx = this.context;
      const start = ctx.currentTime + 0.012;
      for (const name of ready) {
        // A previously missing file may arrive after a retry. Rejoin the
        // bank on a common sample boundary with a short, click-free fade.
        const old = this.loops.get(name);
        if (old) {
          old.gain.gain.setTargetAtTime(0, ctx.currentTime, 0.004);
          old.source.stop(start + 0.016);
        }
        const bus = name === "engine-intake" ? this.intakeFilter : this.engineFilter;
        this.startLoop(name, bus, start, this.telemetry.rpm / engineRpm[name], this.engineAsset(name));
      }
      this.mix();
    }

    ramp(parameter, value, seconds, now = this.context.currentTime) {
      if (this.targets.get(parameter) === value) return;
      this.targets.set(parameter, value);
      parameter.setTargetAtTime(value, now, seconds);
    }

    setEnabled(enabled) {
      this.enabled = !!enabled;
      if (this.master) this.ramp(this.master.gain, this.enabled ? 0.88 : 0, 0.013);
      if (!this.enabled) {
        this.pendingCue.clear();
        this.stopCues();
      }
      this.syncMusic();
    }

    setSoundVolume(value) {
      this.soundVolume = unit(valid(value, this.soundVolume));
      if (this.soundBus) this.ramp(this.soundBus.gain, this.soundVolume, .018);
    }

    setMusicVolume(value) {
      this.musicVolume = unit(valid(value, this.musicVolume));
      if (this.musicBus) this.ramp(this.musicBus.gain, this.musicVolume, .024);
    }

    setActive(active) {
      this.active = !!active;
      if (this.driveBus) this.ramp(this.driveBus.gain, this.active ? 1 : 0, 0.025);
      if (!this.active) {
        this.pendingCue.clear();
        this.telemetry.gear = 0;
        this.stopCues();
        this.resetMotion();
      }
      this.filteredLoad = this.telemetry.engineLoad;
      this.nextMix = 0;
      if (this.context && this.active) this.mix();
      this.syncMusic();
    }

    setMusicEnabled(enabled) {
      this.musicEnabled = !!enabled;
      this.syncMusic();
    }

    setMusicPreview(enabled) {
      this.musicPreview = !!enabled;
      this.syncMusic();
    }

    syncMusic() {
      this.radio?.setPlaying((this.active || this.musicPreview) && this.enabled && this.musicEnabled);
    }

    update(data = {}) {
      const previous = this.telemetry;
      const placed = data.placementId !== undefined && previous.placementId !== undefined &&
        previous.placementId !== data.placementId;
      if (placed) {
        this.stopCues();
        this.resetMotion();
        this.pendingCue.clear();
      }
      const throttle = unit(data.throttle);
      const brake = unit(data.brake);
      const gear = valid(data.gear);
      const slip = unit(data.slip);
      const boost = this.vehicleId === "ae86" ? 0 : unit(data.boost);
      this.telemetry = {
        rpm: clamp(valid(data.rpm, this.vehicleId === "ae86" ? 850 : 1050), 750, 8600),
        speed: Math.abs(valid(data.speed)),
        gear,
        throttle, slip,
        brake,
        engineLoad: unit(valid(data.engineLoad, gear < 0 ? brake : throttle)),
        tireScrub: unit(valid(data.tireScrub, slip)),
        boost, turboSpeed: this.vehicleId === "ae86" ? 0 : unit(valid(data.turboSpeed, boost)),
        shiftTime: unit(data.shiftTime), limiter: valid(data.limiter, 9000),
        hasAxleSlip: Number.isFinite(data.frontSlipAngle) && Number.isFinite(data.rearSlipAngle),
        frontSlipAngle: valid(data.frontSlipAngle), rearSlipAngle: valid(data.rearSlipAngle),
        rearLock: unit(valid(data.rearLock, data.handbrake ? 1 : 0)), wheelspin: unit(data.wheelspin),
        handbrake: !!data.handbrake,
        angle: valid(data.angle),
        lateralG: clamp(valid(data.lateralG), -1.6, 1.6),
        longitudinalG: clamp(valid(data.longitudinalG), -1.6, 1.6),
        waterLeft: unit(data.waterLeft), waterRight: unit(data.waterRight),
        gravel: clamp(valid(data.gravel), -1, 1),
        viewAngle: valid(data.viewAngle), placementId: data.placementId,
        cameraMode: Number.isInteger(data.cameraMode) && data.cameraMode >= 0 && data.cameraMode <= 3 ? data.cameraMode : 0,
        wall: data.wall || null,
      };
      if (!placed && this.active && previous.gear > 0 && gear > 0 && this.telemetry.speed > 12) {
        if (gear !== previous.gear) {
          this.downshift = gear < previous.gear;
          this.event("shift");
        } else if (throttle < .18 && previous.throttle > .42 && previous.engineLoad > .44 &&
                   previous.rpm > 2860 && previous.boost < .35) {
          // A low-pressure lift has no valve release. Let the tailpipe
          // burble briefly, including on the naturally aspirated Trueno.
          this.event("overrun", (.38 + .62 * previous.engineLoad) * smooth(2450, 4720, previous.rpm));
        }
      }
      if (!this.context || !this.active || this.context.currentTime < this.nextMix) return;
      // The audio clock advances in render quanta. A full 1/60 s threshold
      // regularly skips alternating frames on a 60 Hz display.
      this.nextMix = this.context.currentTime + 1 / 90;
      this.mix();
    }

    setLayer(name, rate, volume, now, gainTime = 0.026) {
      const loop = this.loops.get(name);
      if (!loop) return;
      this.ramp(loop.source.playbackRate, rate, 0.021, now);
      this.ramp(loop.gain.gain, volume, gainTime, now);
    }

    mix() {
      const now = this.context.currentTime;
      const dt = clamp(now - this.lastMix, 0, 0.12);
      this.lastMix = now;
      const { rpm, throttle, brake, gear, engineLoad, speed, angle, slip, tireScrub, handbrake,
        boost, turboSpeed, hasAxleSlip, frontSlipAngle, rearSlipAngle, rearLock, wheelspin, cameraMode, wall,
        shiftTime, limiter, viewAngle, lateralG, longitudinalG, waterLeft, waterRight, gravel } = this.telemetry;
      const pedal = gear < 0 ? brake : throttle;
      const trueno = this.vehicleId === "ae86";
      const voice = voices[this.vehicleId];
      const load = 0.84 * engineLoad + 0.16 * pedal;
      const throttleChange = load - this.filteredLoad;
      this.filteredLoad += throttleChange * (1 - Math.exp(-dt / 0.16));

      const low = smooth(1220, 2110, rpm);
      const mid = smooth(2630, 3550, rpm);
      const high = smooth(4440, 6100, rpm);
      // The early 4A-GEU opens its secondary intake runners in the middle
      // of the rev range. Let the diaphragm settle through a shift or lift.
      const openRunners = smooth(4150, 4470, rpm);
      this.intakeOpening += (openRunners - this.intakeOpening) * (1 - Math.exp(-dt / .082));
      const secondary = this.vehicleId === "fd3s" ? smooth(4190, 4930, rpm) * boost : 0;
      const onCam = trueno ? this.intakeOpening : smooth(3900, 6150, rpm);
      const coast = smooth(1370, 2550, rpm) * (1 - smooth(0.045, 0.55, load));
      const elapsed = now - this.shiftStarted;
      const shift = Math.max(1 - smooth(.038, .15, elapsed), smooth(0, .072, shiftTime));
      const blip = this.downshift ? shift * smooth(.012, .057, elapsed) * (1 - load) : 0;
      const cutting = smooth(limiter - 65, limiter - 4, rpm) * smooth(.65, .97, pedal);
      const ignition = 1 - cutting * (.28 + .26 * Math.sin(now * 62));
      const shiftPower = (1 - .51 * shift) * ignition;
      const tipIn = Math.max(0, throttleChange);
      // The cabin favours induction and low body resonance. Keep the
      // individual tyre cues clear enough to judge a breakaway by ear.
      const bonnet = cameraMode === 2, cabin = cameraMode === 3;
      const sideView = Math.sin(viewAngle), forward = Math.cos(viewAngle);
      const frontView = (1 - forward) * .5;
      const tailLevel = cabin ? .80 : bonnet ? .69 : (cameraMode === 1 ? 1.06 : 1) * (1 - .31 * frontView);
      const inletLevel = cabin ? 1.33 : bonnet ? 1.55 : (cameraMode === 1 ? .85 : 1) * (1 + .49 * frontView);
      const exhaust = (.315 + .49 * load ** .72 + .064 * onCam + .045 * boost) *
        (1 - .76 * coast) * shiftPower * tailLevel;
      // Adjacent exhaust recordings share the crank phase. The small
      // overlap compensation retains their body as the resonances change.
      const level = weight => exhaust * weight * (1 + .46 * (1 - weight));
      this.setLayer("engine-idle", rpm / engineRpm["engine-idle"], level(1 - low), now);
      this.setLayer("engine-low", rpm / engineRpm["engine-low"], level(low * (1 - mid)), now);
      this.setLayer("engine-drive", rpm / engineRpm["engine-drive"], level(mid * (1 - high)), now);
      this.setLayer("engine-high", rpm / engineRpm["engine-high"], level(high), now);
      const coastLevel = (.34 + .15 * smooth(1750, 5000, rpm) + .043 * brake) * (.77 + .23 * smooth(3, 27, speed));
      this.setLayer("engine-coast", rpm / engineRpm["engine-coast"],
        (coast * coastLevel + .085 * shift) * (bonnet ? 1.02 : tailLevel), now);
      const inletGain = trueno ? .105 + .41 * onCam : .17 + .235 * onCam + .105 * secondary;
      const intake = smooth(1460, 3070, rpm) * (inletGain * load ** 1.55 + .32 * tipIn);
      this.setLayer("engine-intake", rpm / engineRpm["engine-intake"],
        (intake * shiftPower + .27 * blip) * inletLevel * voice.inlet, now, .016);
      // The filling inlet is easier to hear than the wheel at settled
      // pressure. At steady boost engine airflow still changes with RPM.
      const filling = smooth(.016, .19, boost - this.compressorSpeed);
      this.compressorSpeed += (boost - this.compressorSpeed) *
        (1 - Math.exp(-dt * (boost > this.compressorSpeed ? 7.6 : 5.8)));
      const spool = .47 * this.compressorSpeed + .53 * turboSpeed;
      const turboPerspective = cabin ? .9 : bonnet ? 1.16 : cameraMode === 1 ? .92 : 1;
      const pitchRise = .69 * Math.sqrt(spool) + .18 * smooth(1650, 7200, rpm);
      this.setLayer("turbo-spool", .52 + pitchRise * voice.compressor - .085 * secondary,
        (.206 + .204 * filling + .04 * secondary) * smooth(.060, .90, this.compressorSpeed) *
        (.14 + .86 * Math.sqrt(load)) * turboPerspective, now, .038);
      this.ramp(this.engineFilter.frequency, (cabin ? .41 : bonnet ? .51 : 1 - .28 * frontView) *
        (1950 + 3610 * Math.sqrt(load) + rpm * .22), .045, now);
      this.ramp(this.intakeFilter.frequency, (cabin ? .57 : bonnet ? .68 : .94) *
        (2720 + 3280 * load + 1230 * onCam + 1290 * tipIn + 1050 * blip), .028, now);
      if (this.outlet.frequency) this.ramp(this.outlet.frequency, voice.outlet, .042, now);
      this.ramp(this.outlet.gain, cabin ? -.65 : bonnet ? .25 : 1.15 + .85 * (1 - low), .07, now);
      this.ramp(this.motorBody.gain, cabin ? 3.75 : bonnet ? 3.35 : .45, .07, now);
      if (this.tailPan?.pan) this.ramp(this.tailPan.pan, cabin ? -.09 : bonnet ? -.025 : -.37 * sideView, .052, now);
      if (this.inletPan?.pan) this.ramp(this.inletPan.pan, cabin ? -.035 : bonnet ? .065 : .34 * sideView, .052, now);
      if (this.verge) this.ramp(this.verge.gain, cabin ? .033 : bonnet ? .049 : .088 + .026 * load, .07, now);

      if (wall) {
        const distance = clamp(valid(wall.distance, 12), 1.5, 17);
        const listenerOffset = cabin ? 2.35 : bonnet ? 1.5 : cameraMode === 1 ? 4.8 : 6.2;
        const extraPath = Math.hypot(2 * distance, listenerOffset) - listenerOffset;
        this.ramp(this.wallDelay.delayTime, extraPath / 343, 0.075, now);
        if (this.wallPan.pan) this.ramp(this.wallPan.pan, clamp(valid(wall.side), -1, 1) * .79, .06, now);
        this.ramp(this.wallGain.gain, unit(wall.amount) * (cabin ? .12 : bonnet ? .17 : .26) /
          (1 + distance * 0.075), 0.045, now);
      } else {
        this.ramp(this.wallGain.gain, 0, 0.045, now);
      }

      // The front chirr follows steering slip. The rear voice catches at
      // breakaway, howls at steady slip, then bends down as the tread hooks up.
      const moving = smooth(5, 22, speed);
      const rearSlide = Math.max(slip, smooth(.075, .47, Math.abs(rearSlipAngle)),
        clamp((Math.abs(angle) - .072) / .54, 0, 1), .54 * wheelspin);
      const front = moving * smooth(.078, .32, Math.abs(frontSlipAngle));
      const lock = moving * smooth(.20, .94, rearLock);
      const rubber = moving * Math.max(smooth(.085, .44, rearSlide), smooth(.14, .63, tireScrub));
      const breakaway = handbrake ? smooth(0.075, 0.39, Math.max(rearSlide, tireScrub)) : 0;
      const squeal = moving * Math.max(smooth(.095, .43, rearSlide), breakaway,
        hasAxleSlip ? 0 : smooth(.31, .75, tireScrub));
      const bite = squeal - this.tireStrain;
      this.tireStrain += bite * (1 - Math.exp(-dt * (bite > 0 ? 10 : 6.8)));
      const roadSpeed = smooth(12, 100, speed);
      const loose = Math.abs(gravel), water = Math.max(waterLeft, waterRight);
      const rubberGrip = (1 - .46 * loose) * (1 - .24 * water);
      const treadFlex = moving * (.085 * Math.abs(longitudinalG) + .074 * Math.abs(lateralG) + .045 * wheelspin);
      const pitch = .785 + .16 * roadSpeed + .22 * this.tireStrain + .16 * bite - .105 * lock + .058 * wheelspin;
      this.setLayer("tire-scrub", .81 + .25 * rubber + .10 * roadSpeed,
        (.46 * rubber + treadFlex * (1 - rubber)) * (1 - .22 * loose) * (cabin ? .86 : 1), now, .048);
      this.setLayer("tire-squeal", pitch,
        (.64 + .16 * Math.max(0, bite)) * Math.sqrt(squeal) * (1 - .28 * lock) * rubberGrip * (cabin ? .84 : 1),
        now, bite >= 0 ? .021 : .082);
      this.setLayer("tire-front", .84 + .18 * roadSpeed + .19 * front,
        .41 * front * (bonnet ? 1.19 : .94) * rubberGrip, now, front > .10 ? .025 : .065);
      this.setLayer("tire-lock", .72 + .29 * roadSpeed + .08 * lock,
        .48 * lock * (cabin ? .81 : bonnet ? .83 : 1.02) * rubberGrip, now, lock > .12 ? .019 : .068);
      const weight = clamp(-lateralG * .17, -.24, .24) * forward;
      if (this.tireBus.pan) this.ramp(this.tireBus.pan,
        clamp(-sideView * .31 - angle * .24 * forward + weight, -.51, .51), .068, now);
      if (this.frontTires?.pan) this.ramp(this.frontTires.pan,
        clamp(sideView * .26 - frontSlipAngle * .42 * forward + weight, -.44, .44), .060, now);

      // Air builds well after the tread becomes audible. The tires cross
      // standing water independently. A new puddle throws a louder splash
      // for a moment before settling into continuous spray.
      const roll = smooth(1.5, 27, speed), rush = smooth(30, 135, speed);
      const splash = Math.max(0, water - this.waterLevel);
      this.waterLevel += (water - this.waterLevel) * (1 - Math.exp(-dt * 9));
      const roadLoad = .10 * Math.abs(longitudinalG) + .14 * Math.abs(lateralG);
      this.setLayer("road-roll", .53 + .74 * smooth(3, 133, speed),
        roll * (.129 + .146 * roadSpeed) * (1 + roadLoad) * (1 - .28 * loose), now, .058);
      this.setLayer("road-air", .77 + .39 * rush, (.204 + .052 * Math.abs(sideView)) *
        rush * (cabin ? .58 : bonnet ? 1.21 : 1), now, .09);
      this.setLayer("road-water", .77 + .35 * roadSpeed,
        roll * (.19 + .22 * roadSpeed) * (water + .89 * splash), now, splash > .12 ? .012 : .061);
      this.setLayer("road-gravel", .60 + .54 * roadSpeed,
        roll * loose * (.43 + .19 * roadSpeed + .145 * rubber), now, loose > 0 ? .019 : .08);
      if (this.roadPan?.pan) this.ramp(this.roadPan.pan, weight * .55, .082, now);
      if (this.waterPan?.pan) this.ramp(this.waterPan.pan, (waterRight - waterLeft) * forward * .72, .024, now);
      if (this.gravelPan?.pan && loose > 0) this.ramp(this.gravelPan.pan, Math.sign(gravel) * forward * .64, .034, now);
    }

    stopCues() {
      if (!this.playingCues.size) return;
      const now = this.context.currentTime;
      for (const {source, gain} of this.playingCues) {
        gain.gain.setTargetAtTime(0, now, .006);
        source.stop(now + .035);
      }
      this.playingCues.clear();
    }

    event(name, strength = 1, side = 0) {
      const cue = cues[name];
      if (!cue || !this.enabled || (!this.active && name !== "finish")) return;
      if (this.vehicleId === "ae86" && (name === "blowoff" || name === "afterfire")) return;
      const buffer = this.buffers.get(name);
      if (!buffer || !this.context) {
        this.pendingCue.set(name, { time: performance.now(), strength, side });
        return;
      }
      const ctx = this.context;
      const now = ctx.currentTime;
      const last = this.lastCue.get(name);
      if (last !== undefined && now - last < cue.interval) return;
      if (ctx.state === "suspended" || ctx.state === "interrupted") return;
      // Bound even a burst of same-frame releases while still letting the
      // simulation send two independent cuts in the same frame.
      if (this.playingCues.size >= 8) {
        let live = 0;
        for (const cue of this.playingCues) if (cue.until > now) live++;
        if (live >= 8) return;
      }
      this.lastCue.set(name, now);
      // Capture the outgoing gear before the display update arrives. A
      // short torque cut vents less gas than a full high-RPM throttle lift.
      // Stagger the linkage seat and tailpipe report so they don't stack.
      if (name === "shift") {
        this.shiftStarted = now;
        this.shiftGear = unit((this.telemetry.gear - 1) / 3);
        this.shiftLoad = .75 * this.telemetry.engineLoad + .25 * this.telemetry.boost;
      }
      const changing = now - this.shiftStarted < .14;
      const gear = this.shiftGear, load = this.shiftLoad;
      const when = name === "shift" ? now + .016 + .027 * gear + .019 * (1 - load) : now;
      const source = ctx.createBufferSource();
      const voice = voices[this.vehicleId];
      source.buffer = buffer;
      if (cue.varies) source.playbackRate.value = 0.96 + Math.random() * 0.08;
      const gain = ctx.createGain();
      gain.gain.value = cue.volume * unit(strength);
      if (name === "shift") {
        source.playbackRate.value *= 1.01 - .32 * gear + .09 * load;
        gain.gain.value *= (.64 + .34 * load) * (1 - .31 * gear) * (this.telemetry.cameraMode === 2 ? 1.33 : 1);
      } else if (name === "overrun") {
        source.playbackRate.value *= .84 + this.telemetry.rpm / 16000;
      } else if (name === "blowoff") {
        source.playbackRate.value *= (1.12 - .21 * unit(strength) + (changing ? .18 * gear : 0)) * voice.valve;
        if (changing) gain.gain.value *= .92 - .18 * gear;
      } else if (name === "afterfire") {
        source.playbackRate.value *= (1.09 - .17 * unit(strength) + (changing ? .06 + .24 * gear : 0)) * voice.pop;
        if (changing) gain.gain.value *= (.25 + .27 * load) * (1 - .55 * gear);
      } else if (name === "impact") {
        source.playbackRate.value *= 1.32 - .47 * unit(strength);
      }
      const bus = name === "finish" ? this.soundBus :
        name === "overrun" || name === "afterfire" ? this.engineFilter :
        name === "blowoff" ? this.intakeFilter : this.driveBus;
      const pan = side && ctx.createStereoPanner ? ctx.createStereoPanner() : null;
      source.connect(gain);
      if (pan) {
        pan.pan.value = .62 * clamp(valid(side), -1, 1) * Math.cos(this.telemetry.viewAngle);
        gain.connect(pan).connect(bus);
      } else gain.connect(bus);
      const playing = {source, gain, until: when + valid(buffer.duration, .5) / valid(source.playbackRate.value, 1)};
      this.playingCues.add(playing);
      source.onended = () => {
        this.playingCues.delete(playing);
        source.disconnect(); gain.disconnect(); pan?.disconnect();
      };
      source.start(when);
    }
  }

  window.TougeAudio = TougeAudio;
})();
