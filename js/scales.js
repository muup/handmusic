// =====================================================================
//  SCALES & MUSIC THEORY
//  Defines all available scales, note names, MIDI helpers,
//  and current state variables for scale and waveform selection.
// =====================================================================

const SCALES = {
  major:      [0,2,4,5,7,9,11,12,14,16,17,19,21,23,24],
  minor:      [0,2,3,5,7,8,10,12,14,15,17,19,20,22,24],
  pentatonic: [0,2,4,7,9,12,14,16,19,21,24],
  blues:      [0,3,5,6,7,10,12,15,17,18,19,22,24],
  dorian:     [0,2,3,5,7,9,10,12,14,15,17,19,21,22,24],
  chromatic:  [0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24],
};

const NOTE_NAMES = ['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];
const BASE_MIDI = 48; // C3

/** Convert a MIDI note number to its frequency in Hz */
function midiToFreq(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

/** Convert a MIDI note number to a human-readable name e.g. "C4" */
function midiToName(midi) {
  return NOTE_NAMES[midi % 12] + Math.floor(midi / 12 - 1);
}

// Active scale and waveform state (mutated by UI interactions)
let currentScale = 'major';
let currentWave  = 'sine';
