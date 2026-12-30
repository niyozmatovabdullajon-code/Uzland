export type SoundType =
  | 'step'
  | 'jump'
  | 'land'
  | 'dash'
  | 'splash'
  | 'coin'
  | 'alert'
  | 'whisper'
  | 'shout'
  | 'win'
  | 'lose'
  | 'tea'
  | 'levelup'
  | 'pillow'
  | 'honk'
  | 'bark'
  | 'tug'
  | 'bell'
  | 'siren'
  | 'duo'
  | 'creak';

let sharedCtx: AudioContext | null = null;

function getAudioCtx(): AudioContext | null {
  try {
    if (!sharedCtx) {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (Ctx) sharedCtx = new Ctx();
    }
    if (sharedCtx && sharedCtx.state === 'suspended') {
      void sharedCtx.resume();
    }
    return sharedCtx;
  } catch {
    return null;
  }
}

export function computeStereoSpatial(
  camX: number,
  camZ: number,
  lookX: number,
  lookZ: number,
  srcX: number,
  srcZ: number
): { pan: number; distance: number } {
  const fx = lookX - camX;
  const fz = lookZ - camZ;
  const fl = Math.hypot(fx, fz) || 1;
  // Camera right vector = forward x up(0,1,0) => (-fz, fx) normalized
  const rx = -fz / fl;
  const rz = fx / fl;

  const dx = srcX - camX;
  const dz = srcZ - camZ;
  const distance = Math.hypot(dx, dz);
  if (distance < 0.05) return { pan: 0, distance: 0 };
  const pan = Math.max(-0.95, Math.min(0.95, (dx * rx + dz * rz) / distance));
  return { pan, distance };
}

function createOutputChain(
  ctx: AudioContext,
  pan = 0,
  distance = 0
): AudioNode {
  const clampedPan = Math.max(-1, Math.min(1, pan));
  const atten = distance > 0 ? 1 / (1 + distance * 0.055) : 1;

  const distGain = ctx.createGain();
  distGain.gain.setValueAtTime(Math.max(0.06, Math.min(1, atten)), ctx.currentTime);
  distGain.connect(ctx.destination);

  if (typeof ctx.createStereoPanner === 'function') {
    const panner = ctx.createStereoPanner();
    panner.pan.setValueAtTime(clampedPan, ctx.currentTime);
    panner.connect(distGain);
    return panner;
  }
  return distGain;
}

export function playSound(type: SoundType, muted: boolean, pan = 0, distance = 0): void {
  if (muted) return;
  const ctx = getAudioCtx();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const out = createOutputChain(ctx, pan, distance);

    if (type === 'step') {
      // Soft grounded footstep thud + ultra-short crisp earth transient
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(118 + Math.random() * 18, now);
      osc.frequency.exponentialRampToValueAtTime(48, now + 0.05);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.06, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
      osc.connect(gain);
      gain.connect(out);
      osc.start(now);
      osc.stop(now + 0.06);
      return;
    }

    if (type === 'bell') {
      // Clean metallic dual-partial bicycle bell chime
      [0, 0.13].forEach((offset) => {
        [1567.98, 3135.96].forEach((freq, idx) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = idx === 0 ? 'sine' : 'triangle';
          osc.frequency.setValueAtTime(freq, now + offset);
          gain.gain.setValueAtTime(0.001, now + offset);
          gain.gain.linearRampToValueAtTime(idx === 0 ? 0.11 : 0.045, now + offset + 0.006);
          gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.24);
          osc.connect(gain);
          gain.connect(out);
          osc.start(now + offset);
          osc.stop(now + offset + 0.25);
        });
      });
      return;
    }

    if (type === 'siren') {
      // Clean YPX patrol two-tone chirp without harsh buzzing
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1650, now);
      osc.frequency.setValueAtTime(680, now);
      osc.frequency.linearRampToValueAtTime(920, now + 0.16);
      osc.frequency.linearRampToValueAtTime(680, now + 0.34);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.11, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.003, now + 0.36);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(out);
      osc.start(now);
      osc.stop(now + 0.37);
      return;
    }

    if (type === 'duo') {
      // Warm serene acoustic blessing chime
      const chord = [261.63, 329.63, 392.0, 523.25];
      chord.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
        const start = now + idx * 0.085;
        osc.frequency.setValueAtTime(freq, start);
        gain.gain.setValueAtTime(0.001, start);
        gain.gain.linearRampToValueAtTime(0.085, start + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.002, start + 0.58);
        osc.connect(gain);
        gain.connect(out);
        osc.start(start);
        osc.stop(start + 0.6);
      });
      return;
    }

    if (type === 'creak') {
      // Soft woody hinge creak when the courtyard Darvoza automatically swings open
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(240, now);
      filter.frequency.linearRampToValueAtTime(420, now + 0.35);
      filter.Q.setValueAtTime(5.5, now);
      osc.frequency.setValueAtTime(115, now);
      osc.frequency.linearRampToValueAtTime(175, now + 0.25);
      osc.frequency.linearRampToValueAtTime(128, now + 0.55);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.09, now + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.002, now + 0.58);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(out);
      osc.start(now);
      osc.stop(now + 0.6);
      return;
    }

    if (type === 'jump') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(235, now);
      osc.frequency.exponentialRampToValueAtTime(530, now + 0.15);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.12, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.003, now + 0.17);
      osc.connect(gain);
      gain.connect(out);
      osc.start(now);
      osc.stop(now + 0.18);
      return;
    }

    if (type === 'land') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(135, now);
      osc.frequency.exponentialRampToValueAtTime(54, now + 0.085);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.11, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.003, now + 0.09);
      osc.connect(gain);
      gain.connect(out);
      osc.start(now);
      osc.stop(now + 0.095);
      return;
    }

    if (type === 'dash') {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(900, now);
      filter.Q.setValueAtTime(1.1, now);
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.exponentialRampToValueAtTime(680, now + 0.16);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.13, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.004, now + 0.18);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(out);
      osc.start(now);
      osc.stop(now + 0.19);
      return;
    }

    if (type === 'splash') {
      const bufferSize = Math.floor(ctx.sampleRate * 0.24);
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.34));
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(980, now);
      filter.frequency.exponentialRampToValueAtTime(320, now + 0.24);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.004, now + 0.24);
      noise.connect(filter);
      filter.connect(gain);
      gain.connect(out);
      noise.start(now);
      return;
    }

    if (type === 'whisper') {
      const duration = 1.25;
      const bufferSize = Math.floor(ctx.sampleRate * duration);
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        const t = i / ctx.sampleRate;
        const syllableEnv =
          0.5 + 0.5 * Math.sin(t * Math.PI * 6.5) * Math.sin(t * Math.PI * 1.4);
        const fade = Math.sin((t / duration) * Math.PI);
        data[i] = (Math.random() * 2 - 1) * syllableEnv * fade;
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(2200, now);
      filter.Q.setValueAtTime(2.6, now);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.006, now + duration);
      noise.connect(filter);
      filter.connect(gain);
      gain.connect(out);
      noise.start(now);

      const osc = ctx.createOscillator();
      const oscGain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(392, now);
      osc.frequency.setValueAtTime(440, now + 0.32);
      oscGain.gain.setValueAtTime(0.06, now);
      oscGain.gain.exponentialRampToValueAtTime(0.002, now + 0.72);
      osc.connect(oscGain);
      oscGain.connect(out);
      osc.start(now);
      osc.stop(now + 0.75);
      return;
    }

    if (type === 'shout') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(460, now);
      osc.frequency.linearRampToValueAtTime(620, now + 0.08);
      osc.frequency.linearRampToValueAtTime(410, now + 0.2);
      gain.gain.setValueAtTime(0.13, now);
      gain.gain.exponentialRampToValueAtTime(0.004, now + 0.21);
      osc.connect(gain);
      gain.connect(out);
      osc.start(now);
      osc.stop(now + 0.22);
      return;
    }

    if (type === 'coin') {
      // Sparkling crisp coin chime
      const notes = [880, 1318.51, 1760];
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = idx === 2 ? 'sine' : 'triangle';
        const start = now + idx * 0.045;
        osc.frequency.setValueAtTime(freq, start);
        gain.gain.setValueAtTime(0.001, start);
        gain.gain.linearRampToValueAtTime(idx === 2 ? 0.075 : 0.12, start + 0.006);
        gain.gain.exponentialRampToValueAtTime(0.002, start + 0.18);
        osc.connect(gain);
        gain.connect(out);
        osc.start(start);
        osc.stop(start + 0.19);
      });
      return;
    }

    if (type === 'alert') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(360, now);
      osc.frequency.linearRampToValueAtTime(540, now + 0.15);
      gain.gain.setValueAtTime(0.13, now);
      gain.gain.exponentialRampToValueAtTime(0.004, now + 0.2);
      osc.connect(gain);
      gain.connect(out);
      osc.start(now);
      osc.stop(now + 0.21);
      return;
    }

    if (type === 'win') {
      const melody = [
        { freq: 392, start: 0, dur: 0.15 },
        { freq: 493.88, start: 0.14, dur: 0.15 },
        { freq: 587.33, start: 0.28, dur: 0.18 },
        { freq: 783.99, start: 0.48, dur: 0.46 },
      ];
      melody.forEach((n) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(1600, now + n.start);
        osc.frequency.setValueAtTime(n.freq, now + n.start);
        gain.gain.setValueAtTime(0.001, now + n.start);
        gain.gain.linearRampToValueAtTime(0.13, now + n.start + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.003, now + n.start + n.dur);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(out);
        osc.start(now + n.start);
        osc.stop(now + n.start + n.dur + 0.02);
      });
      return;
    }

    if (type === 'tea') {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + idx * 0.13);
        gain.gain.setValueAtTime(0.085, now + idx * 0.13);
        gain.gain.exponentialRampToValueAtTime(0.003, now + idx * 0.13 + 0.42);
        osc.connect(gain);
        gain.connect(out);
        osc.start(now + idx * 0.13);
        osc.stop(now + idx * 0.13 + 0.44);
      });
      return;
    }

    if (type === 'levelup') {
      const notes = [440, 554.37, 659.25, 880];
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + idx * 0.08);
        gain.gain.setValueAtTime(0.12, now + idx * 0.08);
        gain.gain.exponentialRampToValueAtTime(0.003, now + idx * 0.08 + 0.3);
        osc.connect(gain);
        gain.connect(out);
        osc.start(now + idx * 0.08);
        osc.stop(now + idx * 0.08 + 0.32);
      });
      return;
    }

    if (type === 'pillow') {
      const bufferSize = Math.floor(ctx.sampleRate * 0.15);
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.3));
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(580, now);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.24, now);
      gain.gain.exponentialRampToValueAtTime(0.004, now + 0.15);
      noise.connect(filter);
      filter.connect(gain);
      gain.connect(out);
      noise.start(now);
      return;
    }

    if (type === 'honk') {
      [370, 466].forEach((freq) => {
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(1250, now);
        osc.frequency.setValueAtTime(freq, now);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.08, now + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.003, now + 0.16);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(out);
        osc.start(now);
        osc.stop(now + 0.17);
      });
      return;
    }

    if (type === 'bark') {
      // Punchy dual village dog barks without harsh static buzz
      [0, 0.15].forEach((offset) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(680, now + offset);
        filter.Q.setValueAtTime(2.6, now + offset);
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(300, now + offset);
        osc.frequency.exponentialRampToValueAtTime(135, now + offset + 0.1);
        gain.gain.setValueAtTime(0.001, now + offset);
        gain.gain.linearRampToValueAtTime(0.18, now + offset + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.004, now + offset + 0.11);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(out);
        osc.start(now + offset);
        osc.stop(now + offset + 0.12);
      });
      return;
    }

    if (type === 'tug') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(145, now);
      osc.frequency.exponentialRampToValueAtTime(62, now + 0.1);
      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.004, now + 0.11);
      osc.connect(gain);
      gain.connect(out);
      osc.start(now);
      osc.stop(now + 0.115);
      return;
    }

    if (type === 'lose') {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(820, now);
      osc.frequency.setValueAtTime(270, now);
      osc.frequency.linearRampToValueAtTime(110, now + 0.34);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.004, now + 0.34);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(out);
      osc.start(now);
      osc.stop(now + 0.35);
    }
  } catch {
    // Ignore audio context blocked errors
  }
}

export interface Spatial8DFrame {
  muted: boolean;
  waterPan?: number;
  waterGain?: number;
  windGain?: number;
  windPan?: number;
  musicPan?: number;
  musicGain?: number;
}

export interface Spatial8DController {
  update: (frame: Spatial8DFrame) => void;
  dispose: () => void;
}

/**
 * Clean silent spatial controller: preserves all call sites without generating
 * continuous background pink-noise loops, hums, or static drone beds.
 * All audio feedback is delivered via crisp event-driven Web Audio synthesis.
 */
export function createSpatial8DAmbient(): Spatial8DController {
  return {
    update: () => {},
    dispose: () => {},
  };
}
