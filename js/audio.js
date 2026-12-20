// =====================================================================
//  AUDIO ENGINE
//  Wraps the Web Audio API. Builds the signal chain:
//    Oscillator → BiquadFilter → DryGain ──────────────────┐
//                              └→ Convolver → ReverbGain ──┤
//                                                          ↓
//                                                    MasterGain → Analyser → Destination
//  A vibrato LFO (VibratoOsc → VibratoGain) modulates the oscillator frequency.
// =====================================================================

let audioCtx     = null;
let masterGain, filterNode, reverbGain, dryGain, vibratoGain, vibratoOsc;
let osc          = null;
let convolverNode = null;
let analyser     = null;
let engineReady  = false;

/**
 * Generate a synthetic reverb impulse response buffer.
 * @param {AudioContext} ctx
 * @param {number} duration - length in seconds
 * @param {number} decay    - exponential decay factor
 */
async function buildImpulse(ctx, duration, decay) {
  duration = duration || 2;
  decay    = decay    || 2;
  const rate = ctx.sampleRate;
  const len  = Math.floor(rate * duration);
  const buf  = ctx.createBuffer(2, len, rate);
  for (let c = 0; c < 2; c++) {
    const d = buf.getChannelData(c);
    for (let i = 0; i < len; i++) {
      d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
    }
  }
  return buf;
}

/** Initialise the Web Audio context and build the full signal chain. */
async function initAudio() {
  if (audioCtx) return;
  audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  // If we're outside a user gesture (auto-start), try to unlock now;
  // browsers that require a gesture leave it suspended until first touch.
  if (audioCtx.state === 'suspended') audioCtx.resume().catch(function () {});

  analyser = audioCtx.createAnalyser();
  analyser.fftSize = 512;

  masterGain = audioCtx.createGain();
  masterGain.gain.value = 0.0;

  filterNode = audioCtx.createBiquadFilter();
  filterNode.type = 'lowpass';
  filterNode.frequency.value = 2000;
  filterNode.Q.value = 2;

  convolverNode = audioCtx.createConvolver();
  convolverNode.buffer = await buildImpulse(audioCtx);
  reverbGain = audioCtx.createGain();
  reverbGain.gain.value = 0.3;
  dryGain = audioCtx.createGain();
  dryGain.gain.value = 0.7;

  vibratoOsc = audioCtx.createOscillator();
  vibratoOsc.type = 'sine';
  vibratoOsc.frequency.value = 5;
  vibratoGain = audioCtx.createGain();
  vibratoGain.gain.value = 0;
  vibratoOsc.connect(vibratoGain);
  vibratoOsc.start();

  osc = audioCtx.createOscillator();
  osc.type = currentWave;
  osc.frequency.value = 261.63; // middle C

  vibratoGain.connect(osc.frequency);
  osc.connect(filterNode);
  filterNode.connect(dryGain);
  filterNode.connect(convolverNode);
  convolverNode.connect(reverbGain);
  dryGain.connect(masterGain);
  reverbGain.connect(masterGain);
  masterGain.connect(analyser);
  analyser.connect(audioCtx.destination);

  osc.start();
  engineReady = true;
}

/** Set oscillator frequency (smoothed). */
function setNote(freq) {
  if (!engineReady) return;
  osc.frequency.setTargetAtTime(freq, audioCtx.currentTime, 0.04);
}

/** Set master output gain 0–1 (smoothed). */
function setVolume(v) {
  if (!engineReady) return;
  masterGain.gain.setTargetAtTime(v, audioCtx.currentTime, 0.05);
}

/** Set lowpass filter cutoff frequency in Hz (smoothed). */
function setFilter(freq) {
  if (!engineReady) return;
  filterNode.frequency.setTargetAtTime(freq, audioCtx.currentTime, 0.08);
}

/** Set reverb wet mix 0–1 (dry is 1-wet). */
function setReverb(wet) {
  if (!engineReady) return;
  reverbGain.gain.setTargetAtTime(wet,     audioCtx.currentTime, 0.1);
  dryGain.gain.setTargetAtTime(1 - wet,   audioCtx.currentTime, 0.1);
}

/** Set vibrato depth 0–1 (maps to ±20 cents of frequency deviation). */
function setVibrato(depth) {
  if (!engineReady) return;
  vibratoGain.gain.setTargetAtTime(depth * 20, audioCtx.currentTime, 0.05);
}

/** Swap the oscillator waveform type. */
function setWave(type) {
  if (!engineReady || !osc) return;
  osc.type = type;
}
