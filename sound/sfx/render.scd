/*
   Original SuperCollider effects for Tofu Touge. Run render.py to cut and
   master the loops. The pitch reference is two events per shaft revolution
   even on the six, which fires three. Keep the loop lengths in render.py in
   whole multiples of the common 20-revolution variation.
*/
(
var output = "TOFU_SFX_RAW".getenv;
var options = ServerOptions.new.numOutputBusChannels_(1).numInputBusChannels_(0).sampleRate_(32000);
var recipes, render, makeEngine, engine, trueno, rivals;
var tires, shifter, lift, compressor, valve, afterfire, contact, bell, road;
var localServer = Platform.resourceDir +/+ "scsynth";

if(File.exists(localServer)) { Score.program = localServer.quote };

// Column order is NEO86, Trueno, FD, FC, GC8, R32. Each head has its own
// port timing and volume. Times through the exhaust branches are in ms,
// in firing order. The two rotaries repeat the pair across the two turns.
makeEngine = { |name, type|
    var rotary = (type==2) or: {type==3}, six = type==5;
    var count = if(six, 6, 4);
    var travel = [
        [1.56, 2.33, 1.31, 2.03], [1.24, 1.62, 1.39, 1.71],
        [1.18, 1.42, 1.18, 1.42], [1.27, 1.97, 1.27, 1.97],
        [1.32, 5.33, 1.48, 4.95], [1.50, 1.82, 1.43, 1.92, 1.52, 1.77]
    ][type];
    var fill = [
        [1.05, 0.86, 1.10, 0.95], [1.11, 0.92, 0.99, 0.89],
        [1.04, 0.95, 1.04, 0.95], [1.13, 0.86, 1.13, 0.86],
        [1.03, 0.80, 1.13, 0.89], [1.04, 0.94, 0.99, 0.91, 1.03, 0.96]
    ][type];
    var collectorTime = [3.50, 4.18, 2.79, 3.34, 4.72, 2.06][type] * 0.001;
    var pipeTime = [10.15, 9.93, 8.42, 9.62, 11.64, 10.3][type] * 0.001;
    var bass = [131, 194, 214, 163, 113, 151][type];
    var mouth = [376, 518, 674, 486, 301, 586][type];
    var bellmouth = [380, 639, 597, 460, 309, 741][type];
    var rasp = [1050, 1360, 1940, 1410, 862, 1690][type];
    var gas = [1.03, 0.82, 0.99, 1.09, 0.93, 0.94][type];
    var opening = [0.24, 0.08, 0.51, 0.39, 0.27, 0.16][type] * 0.001;
    var idleShake = [0.94, 0.67, 0.41, 1.13, 1.21, 0.59][type];

    SynthDef(name, { |firing=120, load=0.7, part=0, seed=23|
        var turns, phase, shake, cycle, revs, rate, voices, header, packet, ports, cams;
        var block, vibration, churn, mount, residue, collector, pipe, outlet, shell, bark, airbox, intake, case, motor, closed, layer;
        RandSeed.ir(1, seed + (type * 100));
        revs = ((firing - 32) / 188).clip(0,1);
        rate = firing * (count / 4);
        cycle = 4 / firing;
        // Keep the flywheel variation coherent while mixing different RPM
        // samples. Each ignition also varies a little in charge and timing.
        turns = Phasor.ar(0, firing * (0.25 / 32000), 0, 10);
        phase = turns * 2pi;
        shake = (((phase * 0.1 + 1.2).sin * 0.027)
            + ((phase * 0.2 + 0.6).sin * 0.013)
            + ((phase * 0.5 - 0.4).sin * 0.010)
            + ((phase + 0.3).sin * 0.009)
            + ((phase * count).sin * 0.003))
            * (idleShake * (1 - (revs * 0.78)));

        voices = Array.fill(count, { |i|
            var portPhase, spark, fuel, fire, pulse, fall, mass, crack, swirl, primary;
            var draw, shut, breath, inlet, lash, clack;
            portPhase = (turns + 1 - (i / count) + shake
                + (LFNoise2.ar(13 + i) * (0.0089 - (revs * 0.0047)))).frac;
            spark = HPZ1.ar(portPhase) < 0;
            fuel = Latch.ar((1 + (LFNoise2.ar(7 + i) * (0.35 - (revs * 0.11)))
                + (WhiteNoise.ar * (0.29 - (revs * 0.11)))), spark);
            fire = spark * fuel * fill[i];

            // As the exhaust opens the first pressure front is followed by
            // a depression, with shorter, sharper edges on a piston engine.
            pulse = Decay2.ar(fire, opening + (0.0001 * (1-load)), 0.0011 + (0.125 / rate));
            fall = Decay2.ar(DelayC.ar(fire,0.01,0.00091 + (0.096 / rate)),
                0.00061, 0.0021 + (0.164 / rate));
            mass = Decay2.ar(fire, 0.0005, 0.0016 + (0.33 / rate));
            crack = Decay2.ar(fire, 0.00008, 0.0007 + (0.027 / rate));
            // The high pressure edge and the turbulent stream downstream
            // have different spectra, envelopes and sensitivity to load.
            swirl = (BPF.ar(PinkNoise.ar, 490 + (revs * 290), 1.32) * 2.45)
                + (BPF.ar(WhiteNoise.ar, rasp, 0.99) * (0.61 + (load * 0.53)));
            primary = (pulse * 1.14) - (fall * 0.92)
                + (swirl * mass * gas * (0.56 + (load * 0.49)))
                + (BPF.ar(WhiteNoise.ar, 3320, 1.18) * crack * (0.79 + (revs * load * 0.85)));
            primary = DelayC.ar(primary, 0.008, travel[i] * 0.001);

            // A closing valve or port produces a short return into the
            // plenum after the draw. Quieter impacts travel through the head.
            draw = DelayC.ar(fire, 0.10, cycle * if(rotary, 0.206, 0.467));
            shut = DelayC.ar(draw, 0.05, cycle * if(rotary, 0.155, 0.247 + (0.005 * (i%3))));
            breath = Decay2.ar(draw, 0.00061 + (0.051 / rate), 0.0015 + (0.338 / rate));
            inlet = (Decay2.ar(shut, 0.0001, 0.0014 + (0.109 / rate)) - (breath * 0.59))
                + (breath * ((BPF.ar(PinkNoise.ar, 915, 1.12) * 2.1)
                + (BPF.ar(WhiteNoise.ar, 2640, 1.08) * 1.23)));
            inlet = DelayC.ar(inlet, 0.006, 0.00053 + ((i%3) * 0.00015));
            lash = shut + (DelayC.ar(spark, 0.09, cycle * 0.29) * 0.81);
            clack = (Decay2.ar(lash, 0.00009, 0.0015) * BPF.ar(WhiteNoise.ar, 3160, 1.18) * 1.50)
                + (Ringz.ar(lash, 1530 + (i * 92), 0.0035) * 0.21)
                + (Ringz.ar(lash, 3572 + (i * 123), 0.0019) * 0.095);
            [primary, inlet, clack, fire];
        });
        header = voices.collect { |v| v[0] }.sum;
        ports = voices.collect { |v| v[1] }.sum;
        cams = voices.collect { |v| v[2] }.sum * if(rotary, 0.12, 1.0);
        packet = voices.collect { |v| v[3] }.sum;

        // Reflections through the paired header, rear chamber and tailpipe.
        // Vary their contribution with flow so each octave has its own bite.
        residue = LPF.ar(DelayC.ar(header, 0.014, collectorTime), 2670);
        collector = header - (residue * 0.47)
            + (LPF.ar(DelayC.ar(residue, 0.014, collectorTime * 1.31), 1580) * 0.24);
        pipe = collector + (LPF.ar(DelayC.ar(collector, 0.022, pipeTime), 1390) * 0.39);
        outlet = BPF.ar(pipe, mouth + (revs * mouth * 0.31), 0.76) * 0.75
            + (BPF.ar(pipe, bass, 0.91) * (0.91 - (revs * 0.42)))
            + (LPF.ar(pipe, 870 + (load * 1330) + (revs * 1100)) * 0.76);
        shell = (Ringz.ar(packet, bass * 1.02, 0.022) * 0.13)
            + (Ringz.ar(packet, mouth, 0.013) * 0.19)
            + (Ringz.ar(packet, rasp, 0.006) * 0.088);
        bark = (BPF.ar(collector, rasp, 0.79) * (0.21 + (load * revs * 0.21)))
            + (BPF.ar(header, 2360 + (revs * 770), 0.84) * (0.087 + (revs * load * 0.12)));
        if(rotary) {
            // The alternately uncovered ports put a stronger edge through
            // the FD's second turbine, and a darker, looser beat on the FC.
            var cross = if(type==2, revs.linlin(0.51,0.64,0,1).clip(0,1), 0);
            bark = bark + (Ringz.ar(packet, rasp + (cross * 240), 0.0053) * (0.13 + (0.16 * revs)))
                + (BPF.ar(pipe, mouth * 1.27, 0.72) * 0.48);
        };
        if(six) {
            // Short, paired three-cylinder turbine feeds retain the third
            // order bark at the top of a pull.
            outlet = BPeakEQ.ar(outlet, 180, 0.86, -5.4);
            bark = bark + (Ringz.ar(packet, 1048, 0.0082) * 0.26)
                + (BPF.ar(header, 955 + (revs * 520), 0.88) * 0.67);
        };
        if(type==4) {
            bark = bark + (BPF.ar(pipe, 681, 0.74) * 0.68);
        };
        airbox = ports - (LPF.ar(DelayC.ar(ports, 0.01, collectorTime * 0.72), 2610) * 0.49);
        intake = (BPF.ar(airbox, bellmouth, 0.69) * 1.5)
            + (BPF.ar(airbox, bellmouth * 1.95, 0.80) * 0.79)
            + (BPF.ar(airbox, 2280, 0.85) * 0.56) + (LPF.ar(airbox, 4120) * 0.25)
            + (Ringz.ar(packet, bellmouth, 0.014) * 0.47) + (cams * 0.20);
        case = (Ringz.ar(packet, bass * 1.5, 0.014) * 0.21)
            + (Ringz.ar(packet, mouth * 1.74, 0.0048) * 0.21)
            + (cams * 0.44);
        // Short pulses travel directly through the block and mounts. Their
        // low orders remain audible even when the exhaust collector nulls a
        // firing frequency. Load makes the exhaust stream itself less even.
        block = Ringz.ar(packet, rate * 1.17, 2.42 / rate)
            * [0.14, 0.08, 0.21, 0.12, 0.10, 0.085][type];
        vibration = BPF.ar(header, firing * 0.52, 0.81)
            * [0.43, 0.18, 0.09, 0.19, 0.69, 0.21][type];
        churn = PinkNoise.ar * Decay2.ar(packet, 0.0007, 0.0028 + (0.13 / rate));
        churn = (BPF.ar(churn, 197, 1.04) * 1.8) + (BPF.ar(churn, 553, 0.91) * 0.94);
        mount = LPF.ar(Decay2.ar(packet, 0.00052, 0.0041), rate * 1.25)
            * revs.cubed * [0.74, 0.4, 0, 0.23, 0, 1.20][type];
        motor = (outlet + bark + shell).softclip + mount
            + (case * (0.56 - (load * 0.29))) + (intake * 0.10 * revs)
            + ((block + vibration) * (0.39 + (0.76 * revs)))
            + (churn * (0.50 + (revs * 0.69)));
        closed = (LPF.ar(pipe, 720) * 0.41) + (intake * 0.22) + (case * 0.83) + (shell * 0.36)
            + (block * 0.21) + (vibration * 0.66) + (churn * 0.61);
        layer = Select.ar(part, [motor, closed, intake]);
        Out.ar(0, LPF.ar(HPF.ar(layer, 32), 10400) * 0.21);
    })
};
engine = makeEngine.value(\tofuEngine, 0);
trueno = makeEngine.value(\truenoEngine, 1);
rivals = ["fd3s", "fc3s", "gc8", "bnr32"];

tires = SynthDef(\tofuTires, { |part=0, seed=64|
    var sand, shake, chatter, strain, grain, low, tearing, voiceA, voiceB, squeal;
    var adhesion, tread, front, locked, flex;
    RandSeed.ir(1, seed);
    sand = PinkNoise.ar + (WhiteNoise.ar * 0.21);
    shake = (LFNoise2.ar(3.1) * 0.075) + (LFNoise2.ar(17) * 0.021);
    chatter = LFTri.ar(34 + (LFNoise2.ar(8) * 13)).range(0.71, 1);
    strain = 1 + shake + (SinOsc.ar(8.2, 0, 0.014));
    grain = Decay2.ar(Dust2.ar(570), 0.00022, 0.0036);
    low = BPF.ar(sand, 472 * strain, 0.88) + (BPF.ar(sand, 1010 * strain, 0.69) * 0.65);
    tearing = (low * 1.12) + (BPF.ar(grain, 1590, 0.85) * 0.50) + (BPF.ar(sand, 2550, 0.75) * 0.47);
    // Two vibrating contact patches keep catching and letting go. Blend
    // strain-driven harmonics into the broad tearing sound as grip returns.
    adhesion = LFNoise2.ar(5.4).range(0.20, 0.87);
    flex = 1 + (LFNoise2.ar(8.3) * 0.052) + (shake * 0.56);
    voiceA = BPF.ar(WhiteNoise.ar, 924 * strain, 0.067) * 3.45
        + (SinOsc.ar(956 * strain, SinOsc.ar(70 + (shake * 52), 0, 0.64) + (sand * 0.25)) * 0.21);
    voiceB = BPF.ar(WhiteNoise.ar, 1480 * flex, 0.091) * 2.02
        + (SinOsc.ar(1502 * flex, SinOsc.ar(48, 0, 0.79)) * 0.12);
    tread = (BPF.ar(sand, 2190 * strain, 0.43) * 0.55) + (BPF.ar(grain, 2940, 0.61) * 0.23);
    squeal = (voiceA * (0.57 + (adhesion * 0.67)))
        + (voiceB * (1.06 - (adhesion * 0.52)))
        + (BPF.ar(sand, 2560 * flex, 0.15) * 0.55) + (tearing * 0.81) + tread;
    front = (BPF.ar(sand, 1610 * strain, 0.32) * 1.25) + (tread * 0.94)
        + (BPF.ar(WhiteNoise.ar, 1310 * flex, 0.073) * 1.67)
        + (SinOsc.ar(1330 * strain, SinOsc.ar(97, 0, 0.64)) * (0.09 + (adhesion * 0.094)))
        + (SinOsc.ar(2224 * flex, sand * 0.41) * 0.072);
    locked = (tearing * 1.46) + (BPF.ar(sand, 641 * strain, 0.22) * 1.64)
        + (LFTri.ar(635 * strain, 0, 0.155) * chatter) + (BPF.ar(grain, 1150, 0.53) * 1.4);
    Out.ar(0, HPF.ar((Select.ar(part, [tearing * chatter, squeal * chatter, front * chatter,
        locked * LFNoise2.ar(23).range(0.57, 1)]) * 1.34).softclip, 174));
});

compressor = SynthDef(\tofuCompressor, {
    var turbulence, wander, blade, whistle, air;
    RandSeed.ir(1, 106);
    turbulence = PinkNoise.ar + (WhiteNoise.ar * 0.27);
    wander = 1 + (LFNoise2.ar(12) * 0.007) + (LFNoise2.ar(3.8) * 0.017);
    blade = SinOsc.ar(1622 * wander, LPF.ar(WhiteNoise.ar, 93) * 0.35)
        * LFNoise2.ar(5.6).range(0.010, 0.034);
    whistle = BPF.ar(WhiteNoise.ar, 1715 * wander, 0.050) * 0.72;
    air = (BPF.ar(turbulence, 1290, 1.13) * 0.85)
        + (BPF.ar(turbulence, 2710, 0.89) * 0.47) + (BPF.ar(turbulence, 4130, 0.87) * 0.085);
    Out.ar(0, HPF.ar(air + whistle + blade, 559));
});

valve = SynthDef(\tofuBypassValve, {
    var edge, pressure, throat, noise, hiss, valve, flutter, breath;
    RandSeed.ir(1, 129);
    edge = Impulse.ar(0);
    pressure = EnvGen.ar(Env([0, 1, 0.86, 0.59, 0], [0.006, 0.048, 0.141, 0.28], [1, -2, -1, -3]));
    throat = XLine.ar(3150, 1230, 0.34) * (1 + (LFNoise2.ar(34) * 0.052));
    noise = WhiteNoise.ar * 0.45 + PinkNoise.ar;
    // Brief release, then progressively wider-spaced breaths as the
    // diaphragm settles. Keep the hiss moving without an oscillator sweep.
    valve = Ringz.ar(edge, 492, 0.013) * 0.14 + (Ringz.ar(edge, 1170, 0.009) * 0.11);
    flutter = LFTri.ar(XLine.ar(25, 8, 0.32), 0.5).range(0.08, 1.1);
    breath = BPF.ar(noise, 1055, 1.05) * 1.13 + (BPF.ar(noise, throat * 0.77, 0.22) * 0.97);
    hiss = BPF.ar(noise, throat, 0.81) * 1.25 + BPF.ar(noise, throat * 1.48, 0.96);
    Out.ar(0, HPF.ar(valve + ((hiss * (0.33 + (flutter * 0.66)) + (breath * flutter)) * pressure), 389));
});

afterfire = SynthDef(\tofuTailpipePop, {
    var edge, burst, gas, body, shell, outlet;
    RandSeed.ir(1, 148);
    edge = Impulse.ar(0);
    burst = edge + (DelayN.ar(edge, 0.08, 0.027) * 0.22) + (DelayN.ar(edge, 0.10, 0.069) * 0.12);
    gas = Decay2.ar(burst, 0.00014, 0.010) *
        ((BPF.ar(PinkNoise.ar, XLine.ar(2250, 577, 0.05), 1.35) * 2.22) + (WhiteNoise.ar * 0.48));
    body = BPF.ar(PinkNoise.ar, 195, 1.22) * Decay2.ar(burst, 0.00063, 0.023) * 4.0;
    shell = Ringz.ar(burst, 144, 0.067) * 0.51 + (Ringz.ar(burst, 279, 0.032) * 0.38)
        + (Ringz.ar(burst, 621, 0.019) * 0.18);
    outlet = (gas * 1.19) + (body * 0.73) + shell;
    Out.ar(0, HPF.ar((outlet - (LPF.ar(DelayC.ar(outlet, 0.025, 0.0112), 1520) * 0.37)).softclip, 48));
});

lift = SynthDef(\tofuLift, {
    var onset, puffs, exhaust, envelope, gas, packing;
    RandSeed.ir(1, 31);
    onset = Impulse.ar(0);
    puffs = onset + (DelayN.ar(onset, 0.11, 0.041) * 0.55)
        + (DelayN.ar(onset, 0.18, 0.117) * 0.22);
    envelope = Decay2.ar(puffs, 0.00095, 0.016);
    gas = (BPF.ar(BrownNoise.ar, 206, 1.15) * 3.8)
        + (BPF.ar(PinkNoise.ar, 635, 0.98) * 2.4)
        + (BPF.ar(WhiteNoise.ar, 1310, 0.85) * 1.05);
    exhaust = (Ringz.ar(puffs, 115, 0.046) * 0.34)
        + (Ringz.ar(puffs, 237, 0.026) * 0.26) + (envelope * gas * 1.7);
    packing = LPF.ar(DelayC.ar(exhaust, 0.025, 0.014), 980);
    Out.ar(0, HPF.ar((exhaust - (packing * 0.39)) * 0.46, 55));
});

// Wheel rotation, road texture and airflow have distinct speed curves in
// the game. Keep the air broad and slow, the spray short and bright, and
// leave isolated ticks in the gravel for stones thrown into the wheel well.
road = SynthDef(\tofuRoad, { |part=0, seed=93|
    var air, gust, wheel, hiss, ground, tread, seam, flex, grit, chip, gravel, water, spray, drops;
    RandSeed.ir(1, seed);
    gust = LFNoise2.ar(2.4).range(0.69, 1.0) * LFNoise2.ar(9).range(0.83, 1.0);
    air = PinkNoise.ar;
    air = ((BPF.ar(air, 173, 1.09) * 1.13)
        + (BPF.ar(air, 494 + (gust * 123), 1.21) * 0.64)
        + (BPF.ar(air, 1510, 1.1) * 0.42) + (BPF.ar(air, 4100, 0.97) * 0.13)) * gust;
    wheel = PinkNoise.ar;
    hiss = BPF.ar(wheel, 1180, 0.92) * 0.57 + (BPF.ar(wheel, 2140, 0.64) * 0.23);
    flex = 1 + (SinOsc.ar(14.3, LFNoise2.ar(17) * 0.42) * 0.065);
    tread = BPF.ar(wheel, 213, 0.54) + (BPF.ar(wheel, 467, 0.91) * 0.58);
    seam = Ringz.ar(Dust2.ar(15), 123, 0.047) * 0.12;
    ground = (flex * (tread + hiss) * LFNoise2.ar(8).range(0.72, 1)) + seam;
    grit = BPF.ar(PinkNoise.ar, 393, 0.96) * 1.17 + BPF.ar(PinkNoise.ar, 1440, 1.22);
    chip = Dust2.ar(121);
    gravel = grit * LFNoise2.ar(32).range(0.45, 1.1)
        + (Ringz.ar(chip, [157, 369, 1042, 2901], [0.041, 0.019, 0.009, 0.006],
            [0.29, 0.22, 0.15, 0.13]).sum)
        + (HPF.ar(WhiteNoise.ar, 2200) * Decay2.ar(chip, 0.00031, 0.0048) * 0.39);
    water = WhiteNoise.ar;
    drops = Decay2.ar(Dust.ar(2350), 0.00018, 0.0015);
    spray = BPF.ar(PinkNoise.ar, 541, 1.21) + (BPF.ar(water, 1930, 1.15) * 0.46)
        + (BPF.ar(water, 4580, 0.89) * (0.16 + (drops * 0.034)));
    spray = spray * LFNoise2.ar(16.3).range(0.59,1);
    Out.ar(0, HPF.ar(Select.ar(part, [air, ground, (gravel * 1.65).softclip * 0.76, spray * 0.93]).softclip, 51));
});

shifter = SynthDef(\tofuShift, {
    var onset, disengage, latch, seat, movement, housing, rebound;
    RandSeed.ir(1, 21);
    onset = Impulse.ar(0);
    disengage = Decay2.ar(onset, 0.0008, 0.008);
    latch = DelayN.ar(onset, 0.08, 0.056);
    rebound = DelayN.ar(latch, 0.06, 0.037);
    seat = Decay2.ar(latch + (rebound * 0.22), 0.00019, 0.0087);
    movement = (BPF.ar(PinkNoise.ar, 720, 1.2) * disengage * 2.7)
        + (BPF.ar(WhiteNoise.ar, 1650, 0.89) * seat * 1.46)
        + (BPF.ar(WhiteNoise.ar, 3180, 1.03) * seat * 0.46);
    housing = (Ringz.ar(latch + (onset * 0.25), 148, 0.031) * 0.37)
        + (Ringz.ar(rebound, 108, 0.055) * 0.40)
        + (Ringz.ar(latch, 364, 0.012) * 0.22) + (Ringz.ar(latch, 1050, 0.0053) * 0.13);
    Out.ar(0, HPF.ar(movement + housing, 63) * 0.57);
});

contact = SynthDef(\tofuContact, {
    var metal, bang, slide, thud, flecks, hit;
    RandSeed.ir(1, 39);
    hit = Impulse.ar(0);
    bang = EnvGen.ar(Env.perc(0.0005, 0.17, 1, -6));
    metal = Ringz.ar((WhiteNoise.ar * bang * 0.055) + (hit * 0.33),
        [195, 440, 791, 1652], [0.23, 0.15, 0.095, 0.061], [0.84, 0.62, 0.41, 0.22]).sum;
    slide = BPF.ar(PinkNoise.ar, XLine.ar(2070, 667, 0.28), 0.83)
        * EnvGen.ar(Env.perc(0.002, 0.33, 1, -2.75));
    thud = SinOsc.ar(XLine.ar(158, 48, 0.092)) * bang;
    flecks = Decay2.ar(Dust.ar(76), 0.0003, 0.0057)
        * HPF.ar(WhiteNoise.ar, 2200) * EnvGen.ar(Env.perc(0.006, 0.34));
    Out.ar(0, ((thud * 0.58) + metal + (slide * 1.49) + (flecks * 0.30)).softclip * 0.74);
});

bell = SynthDef(\tofuBell, { |freq=760, amp=0.38, duration=0.28|
    var env, strike, overtone, tone;
    env = EnvGen.ar(Env.perc(0.002, duration, 1, -5));
    strike = EnvGen.ar(Env.perc(0.001, 0.034, 1, -7));
    overtone = SinOsc.ar(freq * 2.001, 0, 0.18) + SinOsc.ar(freq * 3.98, 0, 0.09);
    tone = (SinOsc.ar(freq, 0, 0.86) + overtone) * env
        + (SinOsc.ar(freq * 5.61) * strike * 0.10);
    Out.ar(0, tone * amp);
});

// The engine, tire and air clips run continuously. render.py removes pre-roll
// and joins the matching ends. Cue recipes use time in seconds from onset.
recipes = [
    ["engine-idle", 5.35, engine, [[0, [\firing, 32, \load, 0.10, \seed, 33]]]],
    ["engine-low", 4.10, engine, [[0, [\firing, 80, \load, 0.80, \seed, 38]]]],
    ["engine-drive", 4.10, engine, [[0, [\firing, 120, \load, 0.92, \seed, 34]]]],
    ["engine-high", 4.60, engine, [[0, [\firing, 220, \load, 1, \seed, 35]]]],
    ["engine-coast", 4.10, engine, [[0, [\firing, 120, \load, 0.10, \part, 1, \seed, 36]]]],
    ["engine-intake", 4.65, engine, [[0, [\firing, 180, \load, 1, \part, 2, \seed, 37]]]],
    ["tire-scrub", 3.70, tires, [[0, [\part, 0, \seed, 64]]]],
    ["tire-squeal", 3.70, tires, [[0, [\part, 1, \seed, 75]]]],
    ["tire-front", 3.70, tires, [[0, [\part, 2, \seed, 76]]]],
    ["tire-lock", 3.70, tires, [[0, [\part, 3, \seed, 77]]]],
    ["turbo-spool", 3.82, compressor, [[0, []]]],
    ["blowoff", 0.50, valve, [[0, []]]],
    ["afterfire", 0.23, afterfire, [[0, []]]],
    ["road-air", 3.36, road, [[0, [\part, 0, \seed, 93]]]],
    ["road-roll", 3.86, road, [[0, [\part, 1, \seed, 94]]]],
    ["road-gravel", 2.92, road, [[0, [\part, 2, \seed, 95]]]],
    ["road-water", 2.96, road, [[0, [\part, 3, \seed, 96]]]],
    ["overrun", 0.27, lift, [[0, []]]],
    ["shift", 0.23, shifter, [[0, []]]],
    ["impact", 0.50, contact, [[0, []]]],
    ["checkpoint", 0.49, bell, [[0, [\freq, 932.33, \duration, 0.19]], [0.083, [\freq, 1244.51, \duration, 0.31]]]],
    ["go", 0.48, bell, [[0, [\freq, 1046.5, \duration, 0.36, \amp, 0.30]], [0, [\freq, 1567.98, \duration, 0.32, \amp, 0.15]]]],
    ["finish", 0.98, bell, [[0, [\freq, 783.99, \duration, 0.23]], [0.096, [\freq, 932.33, \duration, 0.22]], [0.20, [\freq, 1046.5, \duration, 0.23]],
        [0.32, [\freq, 1396.91, \duration, 0.52, \amp, 0.34]], [0.32, [\freq, 1046.5, \duration, 0.42, \amp, 0.16]]]]
];
// The same RPM anchors let all six cars use phase-locked pitch ramps.
recipes = recipes ++ recipes.select { |entry| entry[0].beginsWith("engine-") }.collect { |entry|
    [entry[0].replace("engine-", "trueno-"), entry[1], trueno, entry[3]]
};

rivals.do { |id, i|
    var def = makeEngine.value(id.asSymbol,i+2);
    recipes = recipes ++ recipes.select { |entry| entry[0].beginsWith("engine-") }.collect { |entry|
        [entry[0].replace("engine-", id ++ "-"), entry[1], def, entry[3]]
    };
};
if("TOFU_SFX_RIVALS".getenv == "1") {
    recipes = recipes.select { |entry| rivals.any { |id| entry[0].beginsWith(id ++ "-") } };
};
if("TOFU_SFX_ENGINE_ONLY".getenv == "1") {
    recipes = recipes.select { |entry|
        (entry[0].beginsWith("engine-")) or: { (entry[0] == "shift") or: { entry[0] == "overrun" } }
    };
};
if("TOFU_SFX_TURBO_TIRES".getenv == "1") {
    recipes = recipes.select { |entry| entry[0].beginsWith("road-") or: {
        entry[0].beginsWith("tire-") or: {
        ["turbo-spool", "blowoff", "afterfire"].includesEqual(entry[0]) } } };
};
if("TOFU_SFX_TRUENO".getenv == "1") {
    recipes = recipes.select { |entry| entry[0].beginsWith("trueno-") };
};
if(("TOFU_SFX_ONLY".getenv ? "").size > 0) {
    recipes = recipes.select { |entry| entry[0] == "TOFU_SFX_ONLY".getenv };
};

render = { |index|
    if(index >= recipes.size) {
        "Tofu Touge SFX renders complete".postln;
        0.exit;
    } {
        var entry = recipes[index], name = entry[0], def = entry[2];
        var commands = List[[0, [\d_recv, def.asBytes]]];
        entry[3].do { |layer, i|
            commands.add([0.008 + layer[0], [\s_new, def.name, 1000 + i, 0, 1] ++ layer[1]]);
        };
        Score(commands.asArray).recordNRT(
            oscFilePath: output +/+ (name ++ ".osc"),
            outputFilePath: output +/+ (name ++ ".wav"),
            sampleRate: 32000, headerFormat: "WAV", sampleFormat: "int16",
            options: options, duration: entry[1],
            action: { |code| { if(code != 0) { code.exit } { render.value(index + 1) } }.defer }
        );
    };
};
render.value(0);
)
