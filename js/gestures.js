// =====================================================================
//  GESTURE MATH
//  Pure functions that interpret MediaPipe hand landmark data.
//  All functions take a `landmarks` array of {x, y, z} objects
//  normalised to the range [0, 1] relative to the camera frame.
// =====================================================================

/**
 * Linear interpolation helper used for smoothing parameter changes.
 * @param {number} a - start value
 * @param {number} b - target value
 * @param {number} t - blend factor [0, 1]
 */
function lerp(a, b, t) {
  return a + (b - a) * t;
}

/**
 * Smoothed parameter state — values are updated every frame using lerp()
 * so changes feel fluid rather than snappy.
 */
const smooth = {
  pitch:   0.5,
  vol:     0.5,
  filter:  0.3,
  reverb:  0.2,
  vibrato: 0,
};

/**
 * Map a normalised wrist Y position (0=top, 1=bottom) to a scale index.
 * Higher hand → higher index → higher pitch.
 * @param {number} y       - wrist Y in [0, 1]
 * @param {Array}  scaleArr - active scale semitone array
 * @returns {number} index into scaleArr
 */
function yToNoteIndex(y, scaleArr) {
  const idx = Math.round((1 - y) * (scaleArr.length - 1));
  return Math.max(0, Math.min(scaleArr.length - 1, idx));
}

/**
 * Estimate finger spread by measuring the distance between
 * the index fingertip (landmark 8) and the pinky tip (landmark 20).
 * @param {Array} landmarks
 * @returns {number} distance in normalised units
 */
function fingerSpread(landmarks) {
  const i = landmarks[8];
  const p = landmarks[20];
  return Math.sqrt((i.x - p.x) ** 2 + (i.y - p.y) ** 2);
}

/**
 * Measure the pinch gap between thumb tip (4) and index tip (8).
 * A small value means the fingers are nearly touching.
 * @param {Array} landmarks
 * @returns {number} distance in normalised units
 */
function pinchDistance(landmarks) {
  const thumb = landmarks[4];
  const index = landmarks[8];
  return Math.sqrt((thumb.x - index.x) ** 2 + (thumb.y - index.y) ** 2);
}

/**
 * Count how many of the four fingers (excluding thumb) are extended.
 * A finger is "up" when its tip Y is above its PIP joint Y.
 * @param {Array} landmarks
 * @returns {number} 0–4
 */
function countFingersUp(landmarks) {
  const tips = [8, 12, 16, 20];
  const pips = [6, 10, 14, 18];
  let count = 0;
  for (let i = 0; i < 4; i++) {
    if (landmarks[tips[i]].y < landmarks[pips[i]].y) count++;
  }
  return count;
}

/**
 * Detect a closed-fist gesture (all four fingers curled inward).
 * @param {Array} landmarks
 * @returns {boolean}
 */
function isFist(landmarks) {
  return countFingersUp(landmarks) === 0;
}
