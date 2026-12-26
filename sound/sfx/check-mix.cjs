/* Run with Node: node sound/sfx/check-mix.cjs */
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const dist = path.resolve(__dirname, '../../dist');
global.window = globalThis;
global.document = { currentScript: null };
require(path.join(dist, 'js/rivals.js'));
require(path.join(dist, 'js/audio.js'));

// Exercise the game's actual control law. The meter uses the real shipped
// PCM, so lowering either the tire recording or its fader fails this check.
const mixer = new TougeAudio();
const parameter = () => ({ value: 0, setTargetAtTime(value) { this.value = value; } });
mixer.context = { currentTime: 1 };
mixer.engineFilter = { frequency: parameter() };
mixer.intakeFilter = { frequency: parameter() };
mixer.outlet = { gain: parameter() };
mixer.motorBody = { gain: parameter() };
mixer.wallDelay = { delayTime: parameter() };
mixer.wallGain = { gain: parameter() };
mixer.wallPan = { pan: parameter() };
mixer.tireBus = { pan: parameter() };
for (const key of ['tailPan', 'inletPan', 'frontTires', 'roadPan', 'gravelPan', 'waterPan']) {
  mixer[key] = { pan: parameter() };
}
mixer.active = true;
for (const file of fs.readdirSync(path.join(dist, 'assets/sfx'))) {
  const name = path.basename(file, '.wav');
  mixer.loops.set(name, { source: { playbackRate: parameter() }, gain: { gain: parameter() } });
}

const base = { rpm: 4700, speed: 58, gear: 2, throttle: 0.7, engineLoad: 0.7 };
function drive(telemetry, frames = 32) {
  const frame = { ...base, ...telemetry };
  for (let i = 0; i < frames; i++) {
    mixer.context.currentTime += 1 / 60;
    mixer.update(frame);
  }
}

function pcmSamples(name) {
  const bytes = fs.readFileSync(path.join(dist, 'assets/sfx', name + '.wav'));
  assert.equal(bytes.toString('ascii', 8, 12), 'WAVE');
  const data = bytes.indexOf('data', 12);
  assert(data >= 12);
  const length = bytes.readUInt32LE(data + 4) / 2;
  const pcm = new Float32Array(length);
  for (let i = 0; i < length; i++) pcm[i] = bytes.readInt16LE(data + 8 + 2 * i) / 32768;
  return pcm;
}

function pcmRms(name) {
  const pcm = pcmSamples(name);
  let energy = 0;
  for (const x of pcm) energy += x * x;
  return Math.sqrt(energy / pcm.length);
}

const gain = name => mixer.loops.get(name).gain.gain.value;
const squealRms = pcmRms('tire-squeal');
// A centered mono voice loses 3 dB per channel on the equal-power tire pan.
const squealDb = () => 20 * Math.log10(squealRms * gain('tire-squeal') * Math.SQRT1_2);
drive({ slip: 0.015, tireScrub: 0.032, angle: 0.028 });
assert.equal(gain('tire-squeal'), 0, 'a gripping car must leave the squeal voice silent');
drive({ slip: 0.19, tireScrub: 0.4, angle: 0.17, handbrake: true });
const onset = squealDb();
assert(onset > -29, 'the rear tires must announce handbrake breakaway');
drive({ slip: 0.62, tireScrub: 0.74, angle: -0.42 });
const sustained = squealDb();
assert(sustained > -23 && gain('tire-scrub') > 0.3, 'countersteer must sustain the rubber and squeal layers');
drive({ throttle: 0, engineLoad: 0, slip: 0, tireScrub: 0, angle: 0.021 });
assert.equal(gain('tire-squeal'), 0);
assert(gain('engine-coast') > 0.4 && gain('engine-intake') < 0.01, 'lifting must change the motor timbre');
drive({ rpm: 4420, gear: 3, slip: 0.55 });
assert(Math.abs(mixer.loops.get('engine-drive').source.playbackRate.value - 4420 / 3600) < 1e-7);
assert(squealDb() > -23, 'callers with only body slip must still get tire audio');
drive({ speed: 0, slip: 1, tireScrub: 1, angle: 0.5, handbrake: true });
assert.equal(gain('tire-squeal'), 0, 'stationary tires must stay quiet');
drive({ speed: 0, gravel: -1, waterRight: 1 });
for (const layer of ['road-air', 'road-roll', 'road-water', 'road-gravel']) assert.equal(gain(layer), 0);
drive({ speed: 26 });
assert(gain('road-roll') > .05 && gain('road-air') === 0, 'tread precedes wind');
drive({ speed: 115, gravel: -1 });
assert(gain('road-gravel') > .4 && mixer.gravelPan.pan.value < -.5 && gain('road-air') > .08);
drive({ speed: 115, waterRight: 1 }, 1);
const splash = gain('road-water');
drive({ speed: 115, waterRight: 1 });
assert(splash > gain('road-water') * 1.6 && mixer.waterPan.pan.value > .6, 'puddle entry and direction');
drive({ speed: 115, waterRight: 1, viewAngle: Math.PI });
assert(mixer.waterPan.pan.value < -.6, 'a head-on camera hears the other side');
drive({ speed: 66, viewAngle: Math.PI / 2 });
assert(mixer.tailPan.pan.value < -.3 && mixer.inletPan.pan.value > .3);
assert.equal(gain('road-water') + gain('road-gravel'), 0);

drive({ rpm: 1020, speed: 0, throttle: 0, engineLoad: 0 });
assert(gain('engine-idle') > 0.2 && gain('engine-low') === 0);
drive({ rpm: 2400, speed: 25, throttle: 0.85, engineLoad: 0.85 });
assert(gain('engine-low') > 0.7 && gain('engine-idle') === 0 && gain('engine-drive') === 0,
  'a loaded low-speed pull needs a recording at its own pitch');
const reverseLow = gain('engine-low');
drive({ rpm: 2400, speed: 15, gear: -1, throttle: 0, brake: 0.85, engineLoad: undefined });
assert(Math.abs(gain('engine-low') - reverseLow) < 1e-7, 'reverse uses the reverse pedal as motor load');

drive({ rpm: 6200, throttle: 1, engineLoad: 1, cameraMode: 1 });
const tail = gain('engine-high'), intake = gain('engine-intake');
const outsideCutoff = mixer.intakeFilter.frequency.value;
drive({ rpm: 6200, throttle: 1, engineLoad: 1, cameraMode: 2 });
assert(gain('engine-high') < tail && gain('engine-intake') > 1.4 * intake,
  'the bonnet hears more induction and low chase hears more tailpipe');
assert(mixer.motorBody.gain.value > 2 && mixer.intakeFilter.frequency.value < outsideCutoff,
  'the closer bonnet perspective should carry more low-mid body');
const bonnetIntake = mixer.intakeFilter.frequency.value, bonnetWind = gain('road-air');
drive({ rpm: 6200, throttle: 1, engineLoad: 1, cameraMode: 3 });
assert(mixer.intakeFilter.frequency.value < bonnetIntake && gain('road-air') < .6 * bonnetWind &&
  gain('engine-high') > .6 * tail && gain('engine-intake') > intake,
  'the cockpit softens wind and intake highs while keeping engine load audible');
drive({ rpm: 4700, wall: { side: -1, distance: 5, amount: 1 } });
const nearDelay = mixer.wallDelay.delayTime.value, nearGain = mixer.wallGain.gain.value;
assert(mixer.wallPan.pan.value < -0.5 && nearDelay > 0 && nearGain > 0.07);
drive({ rpm: 4700, wall: { side: 1, distance: 12, amount: 1 } });
assert(mixer.wallPan.pan.value > 0.5 && mixer.wallDelay.delayTime.value > nearDelay &&
  mixer.wallGain.gain.value < nearGain, 'a farther wall should return later and quieter');
drive({ rpm: 4700 });
assert.equal(mixer.wallGain.gain.value, 0, 'open roadside clears the stone reflection');
drive({frontSlipAngle:.33,rearSlipAngle:.012,slip:0,tireScrub:.71});
assert(gain('tire-front')>.36 && gain('tire-squeal')===0 && gain('tire-lock')===0,
  'a pushing front axle has its own voice without rear howl');
drive({frontSlipAngle:.014,rearSlipAngle:.33,slip:.53,tireScrub:.72});
assert(gain('tire-squeal')>.6 && gain('tire-front')===0 && gain('tire-lock')===0);
drive({frontSlipAngle:.013,rearSlipAngle:.29,rearLock:1,slip:.64,tireScrub:.83,handbrake:true});
assert(gain('tire-lock')>.45 && gain('tire-front')===0, 'a locked rear contact patch adds dragged rubber');
drive({rpm:6400,boost:0,throttle:1,engineLoad:1});
assert.equal(gain('turbo-spool'),0,'RPM alone cannot make the compressor whistle');
const fullBoost={rpm:6400,boost:.94,throttle:1,engineLoad:1};
drive(fullBoost,13);
const riseGain=gain('turbo-spool');
drive(fullBoost,48);
const heldGain=gain('turbo-spool');
const chargedPitch=mixer.loops.get('turbo-spool').source.playbackRate.value;
assert(riseGain>1.23*heldGain && chargedPitch>1.22 && chargedPitch<1.43,'the audible spool swell should settle under load');
const relativeLevel=pcmRms('turbo-spool')*heldGain/(pcmRms('engine-high')*gain('engine-high'));
assert(relativeLevel>.15 && relativeLevel<.37,'the direct engine bank should lead the steady compressor');
drive({...fullBoost,cameraMode:2});
assert(gain('turbo-spool')>heldGain && gain('turbo-spool')<1.25*heldGain,'bonnet proximity must retain the engine foreground');
drive({rpm:4500,boost:.33,throttle:.53,engineLoad:.53},66);
assert(gain('turbo-spool')>.014 && gain('turbo-spool')<.08,'part throttle should have a light inlet sound');
drive({rpm:5600,boost:0,throttle:0,engineLoad:0});
assert(gain('turbo-spool')<.01 && mixer.loops.get('turbo-spool').source.playbackRate.value<chargedPitch*.7);

// A near-steady motor tone stays correlated over many blade cycles. The
// authored inlet should mostly decorrelate within 2.5–5 ms at its anchor rate.
const wheelSound=pcmSamples('turbo-spool');
let tonalEnergy=0,peakCorrelation=0;
for(let i=160;i<wheelSound.length;i+=8)tonalEnergy+=wheelSound[i]**2;
for(let lag=80;lag<=160;lag++){
  let correlation=0;
  for(let i=160;i<wheelSound.length;i+=8)correlation+=wheelSound[i]*wheelSound[i-lag];
  peakCorrelation=Math.max(peakCorrelation,Math.abs(correlation)/tonalEnergy);
}
assert(peakCorrelation<.28,'airflow should dominate the sustained periodic tone');

const prefs=new TougeAudio();
prefs.setSoundVolume(.29);prefs.setMusicVolume(.73);prefs.setEnabled(false);
assert.equal(prefs.soundVolume,.29);assert.equal(prefs.musicVolume,.73);assert.equal(prefs.enabled,false);
prefs.context={currentTime:1};prefs.soundBus={gain:parameter()};prefs.musicBus={gain:parameter()};
prefs.setSoundVolume(1.2);prefs.setMusicVolume(-.4);
assert.equal(prefs.soundBus.gain.value,1);assert.equal(prefs.musicBus.gain.value,0);

// Run the real transmission and charge model. A vent must follow the driver's
// cut, and a later tailpipe ignition comes from the same tick as its game event.
require(path.join(dist,'js/drive.js'));
const flat={
  start:1,finish:10000,half:100,distance:9999,splits:[10000],
  sample(s){return {x:0,y:0,z:-s,s,i:0,fx:0,fz:-1,rx:1,rz:0,heading:0,curvature:0,grade:0,bank:0,offset:0};},
  nearest(x,z){return {...this.sample(-z),offset:x};}
};
const car=new TougeDrive(flat),dt=1/120;
const neutral = TougeAudio.driveTelemetry(car);
assert.equal(neutral.gravel, 0);
assert.equal(neutral.viewAngle, 0);
assert.equal(neutral.wall, null);
const roadside = { ...car, course: {half:4.85}, contact: {...car.contact, offset:3.98}, heading:.45 };
const edge = TougeAudio.driveTelemetry(roadside, {spray:{contactWater:[.2,.8]},orbitHeading:-.45});
assert(edge.gravel > .9 && edge.viewAngle === .90 && edge.waterLeft === .2 && edge.waterRight === .8,
  'an angled car can put a wheel on gravel while the centre is still in its lane');
roadside.heading = -.45;
roadside.contact.offset = -3.98;
assert(TougeAudio.driveTelemetry(roadside, {}).gravel < -.9);
function runFor(person,seconds,throttle) {
  const events=[];
  for(let i=0;i<Math.round(seconds/dt);i++){
    person.step(dt,{throttle});
    assert(person.boost>=0 && person.boost<=1);
    events.push(...person.events.splice(0).map(e=>({...e,at:i*dt})));
  }
  return events;
}
runFor(car,.24,.42);
assert(!runFor(car,.5,0).some(e=>e.type==='blowoff'||e.type==='afterfire'));
const shifts=runFor(car,7.1,1);
assert(shifts.filter(e=>e.type==='shift').length>=2);
assert(shifts.filter(e=>e.type==='blowoff').length>=2 && shifts.filter(e=>e.type==='afterfire').length>=2);
assert(car.boost>.8,'a sustained forward pull builds pressure');
const lifted=runFor(car,1.5,0),vents=lifted.filter(e=>e.type==='blowoff'),pops=lifted.filter(e=>e.type==='afterfire');
assert.equal(vents.length,1);assert.equal(pops.length,1);
assert(vents[0].strength>.6 && pops[0].strength>.5 && pops[0].at>vents[0].at && pops[0].at-vents[0].at<.15);
assert(car.boost<.01,'the bypass must empty the inlet after a lift');
car.recover();assert.equal(car.boost,0);assert.equal(car.afterfireTime,-1);

const flutter=new TougeDrive(flat);
runFor(flutter,7.1,1);
const releases=[];
for(let tick=0;tick<170;tick++){
  flutter.step(dt,{throttle:tick%15<3 ? 0 : 1});
  for(const e of flutter.events.splice(0))if(e.type==='blowoff')releases.push(tick*dt);
}
assert(releases.length>1 && releases.slice(1).every((t,i)=>t-releases[i]>=.22),
  'rapid pedal feathering must let the valve close and rebuild pressure before another vent');
const starts=[],audio=new TougeAudio();
audio.active=true;
audio.context={
  currentTime:2,createBufferSource(){return {playbackRate:{},connect(n){return n;},start(){starts.push(this.buffer);}};},
  createGain(){return {gain:{},connect(n){return n;}};}
};
for(const cue of ['blowoff','afterfire']){
  audio.buffers.set(cue,cue);audio.event(cue,.75);audio.event(cue,.66);
}
assert.deepEqual(starts,['blowoff','blowoff','afterfire','afterfire'],'the mixer must honor each physics event in a catch-up frame');
for(let i=0;i<32;i++) audio.event('afterfire',.65);
assert.equal(audio.playingCues.size,8,'an extreme burst cannot create unlimited one-shot nodes');
function release(gear, load, shifting) {
  const bank = new TougeAudio();
  bank.active = true;
  bank.update({gear, throttle:load, engineLoad:load, boost:load, rpm:7150});
  bank.context = {...audio.context, currentTime: 2};
  bank.buffers.set('shift', 'select');
  bank.buffers.set('afterfire', 'pop');
  if (shifting) bank.event('shift');
  bank.context.currentTime += .05;
  bank.event('afterfire', .90);
  return [...bank.playingCues].map(voice => voice.gain.gain.value);
}
const firstShift = release(1,1,true), thirdShift = release(3,1,true);
assert(firstShift[0] > thirdShift[0] && firstShift[0] > release(1,.2,true)[0]);
assert(firstShift[1] > thirdShift[1] && firstShift[1] < .60 * release(1,1,false)[0],
  'a full lift has a stronger exhaust report than a short shift cut');
// Restoring a parked turbo car and then choosing the original must clear the
// plenum, pending lift and RPM. The stock car can shift and engine brake on
// the same inputs without ever sending a turbo or flame event.
car.setVehicle('ae86');
assert.equal(car.rpm,car.idleRpm);
assert.equal(car.rollingRadius,.282);
assert(Math.abs(car.tune.torque(5200)-149.06)<.1);
assert(Math.abs(car.tune.torque(6600)*6600*Math.PI/30/735.49875-130)<.1);
const stockPull=runFor(car,10,1),stockLift=runFor(car,1.5,0);
assert(stockPull.filter(e=>e.type==='shift').length>=2 && car.kmh>85);
assert.equal(car.boost,0);assert.equal(car.turboSpeed,0);
assert(!stockPull.concat(stockLift).some(e=>e.type==='blowoff' || e.type==='afterfire'));
const stockAudio=new TougeAudio();stockAudio.setVehicle('ae86');stockAudio.active=true;
stockAudio.event('blowoff');stockAudio.event('afterfire');
stockAudio.update({...base,boost:1});assert.equal(stockAudio.telemetry.boost,0);assert.equal(stockAudio.pendingCue.size,0);
for(const stem of ['idle','low','drive','high','coast','intake']){
  const name=stockAudio.engineAsset('engine-'+stem);
  assert.equal(name,'trueno-'+stem);
  const pcm=pcmSamples(name);
  assert(pcmRms(name)>.19 && pcmRms(name)<.23);
  assert(Math.abs(pcm[0]-pcm[pcm.length-1])<.08, name+' must loop without a click');
}
car.setVehicle('neo86');assert.equal(car.rpm,1050);
assert(runFor(car,8,1).some(e=>e.type==='blowoff'));
// A perfectly repeated waveform reads like a stuck oscillator during a
// long pull. Consecutive 720-degree cycles should have some variation.
for (const prefix of ['engine', 'trueno', ...Object.keys(TougeRivals.cars)]) {
  const samples = pcmSamples(prefix + '-drive');
  const cycle = Math.round(32000 * 120 / 3600);
  let cross = 0, power = 0;
  for (let i = cycle; i < samples.length; i++) {
    cross += samples[i] * samples[i - cycle];
    power += samples[i] ** 2;
  }
  assert(cross / power < .96, prefix + ' needs cycle variation under steady load');
}
for(const id of Object.keys(TougeRivals.cars)){
  stockAudio.setVehicle(id);
  for(const layer of ['idle','low','drive','high','coast','intake']){
    const file=stockAudio.engineAsset('engine-'+layer),pcm=pcmSamples(file);
    assert.equal(file,id+'-'+layer);
    assert(pcmRms(file)>.19 && pcmRms(file)<.23);
    assert(Math.abs(pcm[0]-pcm[pcm.length-1])<.08,file+' must loop without a click');
  }
  car.setVehicle(id);assert.equal(car.rpm,TougeRivals.cars[id].idle);
  const pull=runFor(car,8,1);
  assert(pull.some(e=>e.type==='shift')&&pull.some(e=>e.type==='blowoff')&&car.kmh>95);
}
console.log('Tire squeal per-channel RMS targets: turn-in ' + onset.toFixed(1) +
  ' dBFS, held slide ' + sustained.toFixed(1) + ' dBFS. Six engine banks, turbo isolation, tire modes and faders passed.');
