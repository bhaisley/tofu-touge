// Render the actual driving graph offline in Chromium. With Playwright installed:
//   node sound/sfx/check-playback.cjs [six-cars.wav]
// Set CHROME_BIN to select a local Chromium executable.
'use strict';

const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const dist = path.resolve(__dirname, '../../dist');
const cars = ['neo86', 'ae86', 'fd3s', 'fc3s', 'gc8', 'bnr32'];
const rate = 48000;
const seconds = 6;

function writeWav(output, clips) {
  const pcm = Buffer.concat(clips);
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(pcm.length + 36, 4);
  header.write('WAVEfmt ', 8);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(2, 22);
  header.writeUInt32LE(rate, 24);
  header.writeUInt32LE(rate * 4, 28);
  header.writeUInt16LE(4, 32);
  header.writeUInt16LE(16, 34);
  header.write('data', 36);
  header.writeUInt32LE(pcm.length, 40);
  fs.writeFileSync(output, Buffer.concat([header, pcm]));
}

async function pull({ id, rate, seconds, record }) {
  // Only the control clock is virtual. Chromium decodes the production
  // files, evaluates every AudioParam ramp, mixes and limits the stereo PCM.
  const context = new OfflineAudioContext(2, rate * seconds, rate);
  let time = 0, seed = 42;
  Math.random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  window.AudioContext = function () {
    return new Proxy(context, {
      get(object, key) {
        if (key === 'currentTime') return time;
        if (key === 'state') return 'running';
        const value = object[key];
        return typeof value === 'function' ? value.bind(object) : value;
      }
    });
  };
  const mixer = new TougeAudio();
  mixer.setVehicle(id);
  await mixer.unlock();
  await Promise.all(mixer.loading.values());
  mixer.setActive(true);

  const flat = {
    start: 1, finish: 10000, half: 4.85, distance: 9999, splits: [10000],
    sample(s) {
      return { x: 0, y: 0, z: -s, s, i: 0, fx: 0, fz: -1, rx: 1, rz: 0,
        heading: 0, curvature: 0, grade: 0, bank: 0, offset: 0 };
    },
    nearest(x, z) { return { ...this.sample(-z), offset: x }; }
  };
  const drive = new TougeDrive(flat, id);
  const events = [];
  for (let frame = 0; frame < (seconds - .20) * 60; frame++) {
    time = frame / 60;
    const throttle = time >= .50 && time < 5.05 ? 1 : 0;
    for (let sub = 0; sub < 2; sub++) drive.step(1 / 120, { throttle });
    for (const event of drive.events.splice(0)) {
      events.push(event.type);
      mixer.event(event.type, event.strength);
    }
    mixer.update(TougeAudio.driveTelemetry(drive));
  }
  time = seconds - .20;
  mixer.setActive(false);
  const audio = await context.startRendering();
  const left = audio.getChannelData(0), right = audio.getChannelData(1);
  const samples = record ? new Int16Array(2 * audio.length) : null;
  let peak = 0, sum = 0, difference = 0, block = 0, quietest = Infinity;
  for (let i = 0; i < audio.length; i++) {
    peak = Math.max(peak, Math.abs(left[i]), Math.abs(right[i]));
    const power = left[i] ** 2 + right[i] ** 2;
    sum += power;
    difference += (left[i] - right[i]) ** 2;
    block += power;
    if ((i + 1) % (rate / 20) === 0) {
      if (i > .15 * rate && i < (seconds - .3) * rate) quietest = Math.min(quietest, block);
      block = 0;
    }
    if (samples) {
      samples[2 * i] = Math.round(left[i] * 32767);
      samples[2 * i + 1] = Math.round(right[i] * 32767);
    }
  }
  let bytes = '';
  if (samples) {
    const data = new Uint8Array(samples.buffer);
    for (let i = 0; i < data.length; i += 8192) bytes += String.fromCharCode(...data.subarray(i, i + 8192));
  }
  return {
    events, loops: mixer.loops.size, peak, rms: 10 * Math.log10(sum / (2 * audio.length)),
    width: Math.sqrt(difference / (2 * sum)), quietest, clip: btoa(bytes)
  };
}

async function run(output) {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_BIN || undefined });
  try {
    const page = await browser.newPage({ offline: true });
    const folder = path.join(dist, 'assets/sfx');
    const files = fs.readdirSync(folder).filter(file => file.endsWith('.wav'));
    const urls = Object.fromEntries(files.map(file => [file,
      'data:audio/wav;base64,' + fs.readFileSync(path.join(folder, file)).toString('base64')]));
    await page.evaluate(bank => { window.TougeEmbeddedAudio = bank; }, urls);
    for (const script of ['rivals', 'drive', 'audio']) {
      await page.addScriptTag({ path: path.join(dist, 'js', script + '.js') });
    }
    const clips = [], levels = [];
    for (const id of cars) {
      const stats = await page.evaluate(pull, { id, rate, seconds, record: !!output });
      const { events, loops, peak, rms, width, quietest, clip } = stats;
      assert.equal(loops, id === 'ae86' ? 14 : 15, id + ' loop count');
      assert(events.includes('shift'), id + ' shifted');
      assert.equal(events.includes('blowoff'), id !== 'ae86');
      assert(peak > .45 && peak < .94 && rms > -20 && rms < -11, id + ' peak and average levels');
      assert(quietest > .1, id + ' has an audible signal in every 50 ms window');
      assert(width > .04 && width < .45, id + ' stereo energy');
      levels.push(rms);
      if (output) clips.push(Buffer.from(clip, 'base64'));
      console.log(id, rms.toFixed(2) + ' dBFS RMS, peak ' + peak.toFixed(3) + ', ' + loops + ' loops');
    }
    assert(Math.max(...levels) - Math.min(...levels) < 2.5, 'balance across the fleet');
    if (output) writeWav(output, clips);
  } finally {
    await browser.close();
  }
}

run(process.argv[2]).catch(error => { console.error(error); process.exitCode = 1; });
