// =====================================================================
//  UI HELPERS
//  Functions that read state and update DOM elements:
//  the pitch ruler on the left side, the live parameter bars,
//  the header badges, and the hand-label overlays on the canvas.
// =====================================================================

/**
 * Build (or rebuild) the pitch ruler based on the currently active scale.
 * Notes are displayed top-to-bottom from highest to lowest pitch.
 * @param {string} scale - key into the SCALES object (from scales.js)
 */
function buildRuler(scale) {
  const ruler    = document.getElementById('pitch-ruler');
  ruler.innerHTML = '';
  const arr      = SCALES[scale];
  const displayed = arr.slice().reverse(); // highest note at top

  for (let i = 0; i < displayed.length; i++) {
    const midiNote = BASE_MIDI + displayed[i];
    const div      = document.createElement('div');
    div.className  = 'ruler-note';
    div.textContent = midiToName(midiNote);
    div.dataset.idx = String(arr.length - 1 - i);
    ruler.appendChild(div);
  }
}

/**
 * Highlight the ruler label that corresponds to the currently played note.
 * Pass -1 to clear all highlights.
 * @param {number} noteIdx - index into the active scale array
 */
function highlightRuler(noteIdx) {
  document.querySelectorAll('.ruler-note').forEach(function (n) {
    n.classList.toggle('active', parseInt(n.dataset.idx) === noteIdx);
  });
}

/**
 * Sync all sidebar parameter bars, values, and the volume strip
 * with the current values stored in `smooth` (from gestures.js).
 */
function updateParams() {
  const pitchPct   = Math.round((1 - smooth.pitch)   * 100);
  const volPct     = Math.round(smooth.vol            * 100);
  const filterPct  = Math.round(smooth.filter         * 100);
  const reverbPct  = Math.round(smooth.reverb         * 100);
  const vibratoPct = Math.round(smooth.vibrato        * 100);

  document.getElementById('bar-pitch').style.width    = pitchPct   + '%';
  document.getElementById('val-pitch').textContent    = pitchPct   + '%';

  document.getElementById('bar-vol').style.width      = volPct     + '%';
  document.getElementById('val-vol').textContent      = volPct     + '%';

  document.getElementById('bar-filter').style.width   = filterPct  + '%';
  document.getElementById('val-filter').textContent   = filterPct  + '%';

  document.getElementById('bar-reverb').style.width   = reverbPct  + '%';
  document.getElementById('val-reverb').textContent   = reverbPct  + '%';

  document.getElementById('bar-vibrato').style.width  = vibratoPct + '%';
  document.getElementById('val-vibrato').textContent  = vibratoPct + '%';

  // Vertical volume strip on the right edge of the camera view
  document.getElementById('vol-bar-fill').style.height = volPct + '%';
}

// Initialise ruler for the default scale
buildRuler(currentScale);
