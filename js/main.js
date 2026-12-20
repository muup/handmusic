// =====================================================================
//  MAIN — App Entry Point
//  Wires together all modules: MediaPipe Hands, camera feed, audio,
//  gesture processing, and UI updates.
//
//  Dependency load order (enforced by script tags in index.html):
//    scales.js → audio.js → background.js → gestures.js → ui.js
//    → visualizer.js → main.js
// =====================================================================

const videoEl      = document.getElementById('input-video');
const outputCanvas = document.getElementById('output-canvas');
const canvasCtx    = outputCanvas.getContext('2d');
const startBtn     = document.getElementById('start-btn');

let currentNoteName = '–';

// Camera lifecycle: idle → starting → live (or error → retry)
let cameraState = 'idle';
const START_BTN_LABEL = startBtn ? startBtn.textContent.trim() : '🎬 Start Camera';

// ─── HAND SKELETON RENDERER ──────────────────────────────────────────

/**
 * Draw a single hand skeleton on the output canvas using gradient lines
 * and glowing joint dots.
 * @param {Array}  landmarks - 21 normalised {x,y,z} points from MediaPipe
 * @param {string} color1    - primary gradient colour (CSS colour string)
 * @param {string} color2    - secondary gradient colour
 */
function drawHand(landmarks, color1, color2) {
  const W = outputCanvas.width;
  const H = outputCanvas.height;

  // Mirror x-axis so the display matches the user's intuitive view
  const lm = landmarks.map(function (l) {
    return { x: (1 - l.x) * W, y: l.y * H };
  });

  const CONNECTIONS = [
    [0,1],[1,2],[2,3],[3,4],      // thumb
    [0,5],[5,6],[6,7],[7,8],      // index
    [0,9],[9,10],[10,11],[11,12], // middle
    [0,13],[13,14],[14,15],[15,16],// ring
    [0,17],[17,18],[18,19],[19,20],// pinky
    [5,9],[9,13],[13,17],          // palm
  ];

  // Draw bones
  canvasCtx.lineWidth = 2;
  for (const [a, b] of CONNECTIONS) {
    const grad = canvasCtx.createLinearGradient(lm[a].x, lm[a].y, lm[b].x, lm[b].y);
    grad.addColorStop(0, color1);
    grad.addColorStop(1, color2);
    canvasCtx.beginPath();
    canvasCtx.strokeStyle = grad;
    canvasCtx.shadowBlur  = 12;
    canvasCtx.shadowColor = color1;
    canvasCtx.moveTo(lm[a].x, lm[a].y);
    canvasCtx.lineTo(lm[b].x, lm[b].y);
    canvasCtx.stroke();
  }

  // Draw joints
  for (let i = 0; i < lm.length; i++) {
    const r = i === 0 ? 7 : (i % 4 === 0 ? 5 : 3);
    canvasCtx.beginPath();
    canvasCtx.arc(lm[i].x, lm[i].y, r, 0, Math.PI * 2);
    canvasCtx.fillStyle  = i % 4 === 0 ? color1 : 'rgba(255,255,255,0.9)';
    canvasCtx.shadowBlur = 10;
    canvasCtx.shadowColor = color1;
    canvasCtx.fill();
  }
  canvasCtx.shadowBlur = 0;
}

// ─── iOS TOUCH BUBBLE OVERLAY ────────────────────────────────────────

/**
 * Draw an iOS-style frosted pill badge near a hand's wrist position.
 * @param {number} x           - wrist x on canvas (pixels)
 * @param {number} y           - wrist y on canvas (pixels)
 * @param {string} line1       - primary label (note name / volume)
 * @param {string} line2       - secondary label (filter / reverb)
 * @param {string} accentColor - CSS colour for the accent strip + dot
 */
function drawBubble(x, y, line1, line2, accentColor) {
  const W   = outputCanvas.width;
  const H   = outputCanvas.height;
  const pad = 10;
  const lineH   = 18;
  const bubbleH = pad * 2 + lineH * (line2 ? 2 : 1) + (line2 ? 2 : 0);

  // Measure text width to size the pill dynamically
  canvasCtx.font = 'bold 15px -apple-system, Helvetica Neue, sans-serif';
  const w1 = canvasCtx.measureText(line1).width;
  canvasCtx.font = '500 11px -apple-system, Helvetica Neue, sans-serif';
  const w2 = line2 ? canvasCtx.measureText(line2).width : 0;
  const bubbleW = Math.max(w1, w2) + pad * 2.5;

  // Keep bubble inside canvas edges
  let bx = x + 18;
  let by = y - bubbleH - 12;
  if (bx + bubbleW > W - 8) bx = x - bubbleW - 18;
  if (by < 8) by = y + 18;

  const r = 12;

  // ── Background pill ──
  canvasCtx.shadowColor  = 'rgba(0,0,0,0.22)';
  canvasCtx.shadowBlur   = 14;
  canvasCtx.shadowOffsetX = 0;
  canvasCtx.shadowOffsetY = 4;
  canvasCtx.beginPath();
  canvasCtx.moveTo(bx + r, by);
  canvasCtx.lineTo(bx + bubbleW - r, by);
  canvasCtx.arcTo(bx + bubbleW, by, bx + bubbleW, by + r, r);
  canvasCtx.lineTo(bx + bubbleW, by + bubbleH - r);
  canvasCtx.arcTo(bx + bubbleW, by + bubbleH, bx + bubbleW - r, by + bubbleH, r);
  canvasCtx.lineTo(bx + r, by + bubbleH);
  canvasCtx.arcTo(bx, by + bubbleH, bx, by + bubbleH - r, r);
  canvasCtx.lineTo(bx, by + r);
  canvasCtx.arcTo(bx, by, bx + r, by, r);
  canvasCtx.closePath();
  canvasCtx.fillStyle = 'rgba(255,255,255,0.85)';
  canvasCtx.fill();

  // ── Accent top strip ──
  canvasCtx.shadowBlur    = 0;
  canvasCtx.shadowOffsetY = 0;
  canvasCtx.beginPath();
  canvasCtx.moveTo(bx + r, by);
  canvasCtx.lineTo(bx + bubbleW - r, by);
  canvasCtx.arcTo(bx + bubbleW, by, bx + bubbleW, by + r, r);
  canvasCtx.lineTo(bx + bubbleW, by + 4);
  canvasCtx.lineTo(bx, by + 4);
  canvasCtx.lineTo(bx, by + r);
  canvasCtx.arcTo(bx, by, bx + r, by, r);
  canvasCtx.closePath();
  canvasCtx.fillStyle = accentColor;
  canvasCtx.fill();

  // ── Text ──
  canvasCtx.textAlign  = 'left';
  canvasCtx.textBaseline = 'alphabetic';
  canvasCtx.font       = 'bold 15px -apple-system, Helvetica Neue, sans-serif';
  canvasCtx.fillStyle  = '#1c1c1e';
  canvasCtx.fillText(line1, bx + pad, by + pad + lineH);
  if (line2) {
    canvasCtx.font      = '500 11px -apple-system, Helvetica Neue, sans-serif';
    canvasCtx.fillStyle = 'rgba(60,60,67,0.65)';
    canvasCtx.fillText(line2, bx + pad, by + pad + lineH * 2 + 2);
  }

  // ── Wrist dot connector ──
  canvasCtx.beginPath();
  canvasCtx.arc(x, y, 5, 0, Math.PI * 2);
  canvasCtx.fillStyle   = accentColor;
  canvasCtx.shadowColor = accentColor;
  canvasCtx.shadowBlur  = 10;
  canvasCtx.fill();
  canvasCtx.shadowBlur    = 0;
  canvasCtx.shadowOffsetY = 0;
}


// ─── MEDIAPIPE RESULTS HANDLER ───────────────────────────────────────

/**
 * Called every frame by MediaPipe with the latest hand landmark data.
 * Reads gestures → updates audio parameters → renders UI.
 * @param {Object} results - MediaPipe Hands result object
 */
let latestResults = null;

/**
 * Called by MediaPipe whenever new hand landmark data arrives.
 * Processes gestures → updates audio engine → stores latestResults.
 * @param {Object} results - MediaPipe Hands result object
 */
function onResults(results) {
  latestResults = results;

  let leftLM  = null; // user's left hand  (MediaPipe "Right" from camera POV)
  let rightLM = null; // user's right hand (MediaPipe "Left"  from camera POV)

  if (results.multiHandLandmarks && results.multiHandedness) {
    for (let i = 0; i < results.multiHandLandmarks.length; i++) {
      const handedness = results.multiHandedness[i].label;
      const lm = results.multiHandLandmarks[i];
      if (handedness === 'Right') leftLM = lm;
      else                        rightLM = lm;
    }
  }

  // ── Gesture → parameter targets ──
  const scale        = SCALES[currentScale];
  let targetPitch    = smooth.pitch;
  let targetVol      = smooth.vol;
  let targetFilter   = smooth.filter;
  let targetReverb   = smooth.reverb;
  let targetVibrato  = smooth.vibrato;
  let muted          = false;

  if (leftLM) {
    // Pitch: left wrist height
    const wristY = leftLM[0].y;
    const nIdx   = yToNoteIndex(wristY, scale);
    const midi   = BASE_MIDI + scale[nIdx];
    setNote(midiToFreq(midi));
    currentNoteName = midiToName(midi);
    highlightRuler(nIdx);

    // Filter: left hand finger spread
    targetFilter  = Math.min(fingerSpread(leftLM) * 5, 1);

    // Vibrato: left hand pinch tightness
    const pinch   = 1 - Math.min(pinchDistance(leftLM) * 8, 1);
    targetVibrato = Math.max(0, pinch - 0.2);
    targetPitch   = wristY;

    document.getElementById('note-badge').textContent = currentNoteName;
  } else {
    document.getElementById('note-badge').textContent = '–';
    highlightRuler(-1);
  }

  if (rightLM) {
    if (isFist(rightLM)) {
      // Fist gesture = mute
      muted     = true;
      targetVol = 0;
    } else {
      // Volume: right wrist height
      targetVol    = 1 - rightLM[0].y;
      // Reverb: right hand finger spread
      targetReverb = Math.min(fingerSpread(rightLM) * 5, 1) * 0.8;
    }
  }

  // ── Smooth all parameters ──
  smooth.pitch   = lerp(smooth.pitch,   targetPitch,   0.12);
  smooth.vol     = lerp(smooth.vol,     targetVol,     0.10);
  smooth.filter  = lerp(smooth.filter,  targetFilter,  0.08);
  smooth.reverb  = lerp(smooth.reverb,  targetReverb,  0.06);
  smooth.vibrato = lerp(smooth.vibrato, targetVibrato, 0.10);

  // ── Apply to audio engine ──
  const vol = leftLM ? Math.max(0.02, smooth.vol * 0.85) : 0;
  setVolume(muted ? 0 : vol);
  setFilter(200 + smooth.filter * 6000);
  setReverb(smooth.reverb);
  setVibrato(smooth.vibrato);

  updateParams();
}

/**
 * Main 60fps render loop — draws video feed and hand overlays onto canvas.
 */
function renderLoop() {
  requestAnimationFrame(renderLoop);

  if (!videoEl) return;

  // Sync canvas size to video aspect ratio
  if (videoEl.videoWidth > 0 && outputCanvas.width !== videoEl.videoWidth) {
    outputCanvas.width  = videoEl.videoWidth;
    outputCanvas.height = videoEl.videoHeight;
  }

  const W = outputCanvas.width || 1280;
  const H = outputCanvas.height || 720;

  // 1. Draw mirrored camera frame (always visible as soon as video plays)
  if (videoEl.videoWidth > 0 && videoEl.videoHeight > 0) {
    canvasCtx.save();
    canvasCtx.clearRect(0, 0, W, H);
    canvasCtx.translate(W, 0);
    canvasCtx.scale(-1, 1);
    canvasCtx.drawImage(videoEl, 0, 0, W, H);
    canvasCtx.restore();
  }

  // 2. Render latest hand landmarks and iOS touch bubbles on top
  if (latestResults && latestResults.multiHandLandmarks && latestResults.multiHandedness) {
    let leftLM  = null;
    let rightLM = null;

    for (let i = 0; i < latestResults.multiHandLandmarks.length; i++) {
      const handedness = latestResults.multiHandedness[i].label;
      const lm = latestResults.multiHandLandmarks[i];
      if (handedness === 'Right') {
        leftLM = lm;
        drawHand(lm, 'rgba(0,122,255,0.9)', 'rgba(88,86,214,0.9)');
      } else {
        rightLM = lm;
        drawHand(lm, 'rgba(52,199,89,0.9)', 'rgba(48,209,88,0.9)');
      }
    }

    // Draw iOS touch bubbles
    canvasCtx.save();
    if (leftLM) {
      const wx = (1 - leftLM[0].x) * W;
      const wy = leftLM[0].y * H;
      drawBubble(wx, wy, currentNoteName, 'Filter ' + Math.round(smooth.filter * 100) + '%', '#007AFF');
    }
    if (rightLM) {
      const wx     = (1 - rightLM[0].x) * W;
      const wy     = rightLM[0].y * H;
      const volPct = Math.round(smooth.vol * 100);
      const isMuted = smooth.vol < 0.01;
      drawBubble(wx, wy,
        isMuted ? '✕ Muted' : ('Vol ' + volPct + '%'),
        isMuted ? 'Right hand fist' : 'Reverb ' + Math.round(smooth.reverb * 100) + '%',
        isMuted ? '#FF3B30' : '#34C759'
      );
    }
    canvasCtx.restore();
  }
}

// ─── CAMERA PICKER ───────────────────────────────────────────────────

/**
 * Enumerate connected webcams and (re)build the #camera-select dropdown.
 * The "Default Camera" entry is always kept first, and the previous
 * selection is preserved when that device is still attached.
 * Note: device labels are only readable after camera permission has been
 * granted, so this runs again once the stream starts.
 */
async function populateCameras() {
  const select = document.getElementById('camera-select');
  if (!select) return;

  const previous = select.value;

  // Rebuild the option list from scratch
  select.innerHTML = '';
  const defaultOpt = document.createElement('option');
  defaultOpt.value = '';
  defaultOpt.textContent = 'Default Camera';
  select.appendChild(defaultOpt);

  try {
    if (navigator.mediaDevices && navigator.mediaDevices.enumerateDevices) {
      const devices = await navigator.mediaDevices.enumerateDevices();
      const cams = devices.filter(function (d) {
        return d.kind === 'videoinput' && d.deviceId;
      });
      cams.forEach(function (d, i) {
        const opt = document.createElement('option');
        opt.value = d.deviceId;
        opt.textContent = d.label || ('Camera ' + (i + 1));
        select.appendChild(opt);
      });
    }
  } catch (err) {
    diagLog('Could not list cameras: ' + (err.message || err), 'warn');
  }

  // Keep the user's current choice if that device is still connected,
  // otherwise fall back to the default camera
  const stillThere = Array.prototype.some.call(select.options, function (o) {
    return o.value === previous;
  });
  select.value = stillThere ? previous : '';
}

// ─── CAMERA INITIALISATION ───────────────────────────────────────────

async function startCamera() {
  // Ignore repeat taps while starting, or once the camera is already live
  if (cameraState === 'starting' || cameraState === 'live') return;
  cameraState = 'starting';

  const statusBadge = document.getElementById('status-badge');
  statusBadge.textContent = '● LOADING';
  statusBadge.style.color = '#f59e0b';
  if (startBtn) {
    startBtn.disabled = true;
    startBtn.textContent = '⏳ Requesting camera…';
  }

  try {
    // 1) Request the camera FIRST — the browser's permission dialog
    //    appears automatically the moment getUserMedia() runs.
    const selectedId = document.getElementById('camera-select').value;
    const stream = await navigator.mediaDevices.getUserMedia({
      video: {
        deviceId: selectedId ? { exact: selectedId } : undefined,
        width:  { ideal: 1280 },
        height: { ideal: 720 },
      },
    });
    videoEl.srcObject = stream;
    videoEl.muted = true; // helps programmatic play() on iOS
    try {
      await videoEl.play();
    } catch (_) {}

    // 2) Audio engine
    await initAudio();

    outputCanvas.width  = videoEl.videoWidth  || 1280;
    outputCanvas.height = videoEl.videoHeight || 720;

    // Start 60fps camera feed & hand overlay loop
    renderLoop();

    // 3) MediaPipe hand tracking — non-fatal: if it fails to load the
    //    camera preview still works, so report it instead of aborting.
    try {
      const hands = new Hands({
        locateFile: function (file) {
          return 'assets/lib/hands/' + file;
        },
      });

      hands.setOptions({
        maxNumHands:            2,
        modelComplexity:        1,
        minDetectionConfidence: 0.6,
        minTrackingConfidence:  0.5,
      });

      hands.onResults(onResults);

      // Send frames to MediaPipe
      let isSending = false;
      async function sendLoop() {
        if (videoEl.videoWidth > 0 && !isSending) {
          isSending = true;
          try {
            await hands.send({ image: videoEl });
          } catch (_) {}
          isSending = false;
        }
        requestAnimationFrame(sendLoop);
      }
      requestAnimationFrame(sendLoop);
    } catch (mpErr) {
      diagLog('MediaPipe Hands failed to initialise: ' + (mpErr.message || mpErr), 'fail');
      const mpBanner = document.getElementById('error-banner');
      mpBanner.textContent = '🖐️ Camera is live, but hand tracking failed to load — reload the page to retry.';
      mpBanner.classList.remove('hidden');
    }

    // Permission granted → device labels are now readable; refresh picker
    await populateCameras();

    cameraState = 'live';
    if (startBtn) startBtn.textContent = '✓ Camera Live';
    document.getElementById('start-overlay').classList.add('hidden');
    statusBadge.textContent = '● LIVE';
    statusBadge.style.color = '#34d399';
    diagLog('Camera started successfully. Stream active: ' + videoEl.videoWidth + 'x' + videoEl.videoHeight, 'ok');
    updateDiagItem('diag-stream-status', videoEl.videoWidth + 'x' + videoEl.videoHeight + ' @ Live', 'ok');
    updateDiagItem('diag-perm-status', 'Granted', 'ok');
  } catch (e) {
    console.error(e);
    cameraState = 'error';

    let errDetail = 'Camera error: ' + (e.name || e.message || e);
    if (e.name === 'NotAllowedError' || e.name === 'PermissionDeniedError') {
      let permState = null;
      try {
        permState = (await navigator.permissions.query({ name: 'camera' })).state;
      } catch (_) {}
      if (permState === 'denied') {
        errDetail = '🔒 Camera access is blocked for this site. Allow the camera for this site in your browser settings, then reload the page.';
        updateDiagItem('diag-perm-status', 'Denied', 'fail');
      } else {
        // Prompt dismissed (or this browser requires a tap first): not a
        // hard failure — reset to a clean, tappable state instead.
        cameraState = 'idle';
        statusBadge.textContent = '● READY';
        statusBadge.style.color = '';
        if (startBtn) {
          startBtn.disabled = false;
          startBtn.textContent = START_BTN_LABEL;
        }
        const infoBanner = document.getElementById('error-banner');
        infoBanner.textContent = '📷 Tap “Start Camera” to allow camera access — the permission prompt appears automatically.';
        infoBanner.classList.remove('hidden');
        diagLog('Camera permission not granted yet — waiting for the Start button.', 'warn');
        return;
      }
    } else if (e.name === 'NotFoundError' || e.name === 'DevicesNotFoundError') {
      errDetail = '📷 No camera found. Please plug in a webcam and click "Re-Detect & Test Feed".';
      updateDiagItem('diag-cam-status', 'None Found', 'fail');
    } else if (e.name === 'NotReadableError' || e.name === 'TrackStartError') {
      errDetail = '⚠️ Camera is in use by another app (e.g. Zoom/Teams) or hardware error.';
      updateDiagItem('diag-cam-status', 'In Use / Locked', 'fail');
    }

    if (startBtn) {
      startBtn.disabled = false;
      startBtn.textContent = '🔄 Try Camera Again';
    }
    statusBadge.textContent = '● ERROR';
    statusBadge.style.color = '#f87171';
    diagLog('ERROR starting camera: ' + errDetail, 'fail');
    const errBanner = document.getElementById('error-banner');
    errBanner.textContent = errDetail;
    errBanner.classList.remove('hidden');
    document.getElementById('diag-drawer').classList.remove('hidden');
  }
}

// ─── DIAGNOSTIC SYSTEM ───────────────────────────────────────────────

function diagLog(msg, level = 'info') {
  const consoleEl = document.getElementById('diag-console');
  if (!consoleEl) return;
  const time = new Date().toLocaleTimeString();
  const prefix = level === 'fail' ? '❌ ' : level === 'ok' ? '✅ ' : level === 'warn' ? '⚠️ ' : 'ℹ️ ';
  consoleEl.textContent += `[${time}] ${prefix}${msg}\n`;
  consoleEl.scrollTop = consoleEl.scrollHeight;
}

function updateDiagItem(id, text, type) {
  const el = document.getElementById(id);
  if (!el) return;
  el.textContent = text;
  el.className = 'diag-val ' + (type || 'pending');
}

async function runDiagnostics() {
  diagLog('--- Starting Full System Diagnostic ---');

  // 1. MediaDevices API
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    updateDiagItem('diag-cam-status', 'API Unsupported', 'fail');
    diagLog('MediaDevices API not supported in this browser context!', 'fail');
    return;
  }

  // 2. Camera Devices & Permissions
  try {
    const devices = await navigator.mediaDevices.enumerateDevices();
    const videoDevs = devices.filter(d => d.kind === 'videoinput');
    diagLog(`Found ${videoDevs.length} camera device(s).`);

    if (videoDevs.length === 0) {
      updateDiagItem('diag-cam-status', '0 Found', 'fail');
      diagLog('No webcam hardware detected on system.', 'warn');
    } else {
      const activeDev = videoDevs[0].label || 'Camera (Generic)';
      updateDiagItem('diag-cam-status', `${videoDevs.length} Detected`, 'ok');
      diagLog(`Primary device: "${activeDev}"`);
    }

    const hasLabels = videoDevs.some(d => d.label.length > 0);
    updateDiagItem('diag-perm-status', hasLabels ? 'Granted' : 'Unknown / Prompt', hasLabels ? 'ok' : 'warn');
  } catch (err) {
    updateDiagItem('diag-cam-status', 'Enumeration Fail', 'fail');
    diagLog('Device enumeration error: ' + err.message, 'fail');
  }

  // 3. Video Element & Stream status
  if (videoEl && videoEl.srcObject) {
    const tracks = videoEl.srcObject.getVideoTracks();
    if (tracks.length > 0 && tracks[0].enabled && tracks[0].readyState === 'live') {
      updateDiagItem('diag-stream-status', `${videoEl.videoWidth}x${videoEl.videoHeight} Live`, 'ok');
      diagLog(`Video stream active: ${videoEl.videoWidth}x${videoEl.videoHeight}, track: ${tracks[0].label}`, 'ok');
    } else {
      updateDiagItem('diag-stream-status', 'Track Stopped', 'fail');
      diagLog('Video track is not in live state.', 'warn');
    }
  } else {
    updateDiagItem('diag-stream-status', 'Not Started', 'pending');
    diagLog('Camera stream not started yet. Click "Start Camera" to initialize.', 'info');
  }

  // 4. MediaPipe WASM Status
  if (typeof Hands !== 'undefined') {
    updateDiagItem('diag-wasm-status', 'Ready', 'ok');
    diagLog('MediaPipe Hands JS module loaded.', 'ok');
  } else {
    updateDiagItem('diag-wasm-status', 'Missing', 'fail');
    diagLog('MediaPipe Hands JS script tag missing or failed to load!', 'fail');
  }

  // 5. AudioContext Status
  if (typeof audioCtx !== 'undefined' && audioCtx) {
    updateDiagItem('diag-audio-status', audioCtx.state, audioCtx.state === 'running' ? 'ok' : 'warn');
    diagLog(`Web Audio Context state: ${audioCtx.state}`, 'info');
  } else {
    updateDiagItem('diag-audio-status', 'Uninitialized', 'pending');
    diagLog('AudioContext waiting for user start gesture.', 'info');
  }
}

// ─── EVENT LISTENERS ─────────────────────────────────────────────────

document.getElementById('start-btn').addEventListener('click', startCamera);

// Diagnostic drawer controls
const diagDrawer = document.getElementById('diag-drawer');
document.getElementById('diag-btn').addEventListener('click', () => {
  diagDrawer.classList.toggle('hidden');
  if (!diagDrawer.classList.contains('hidden')) {
    runDiagnostics();
  }
});
document.getElementById('diag-close-btn').addEventListener('click', () => {
  diagDrawer.classList.add('hidden');
});
document.getElementById('diag-retest-btn').addEventListener('click', async () => {
  await populateCameras();
  await runDiagnostics();
});

// Populate camera list as soon as the page loads
populateCameras();
runDiagnostics();

// ── Automatic camera permission flow ─────────────────────────────────
// • Already granted → start the camera immediately, no tap needed.
// • Not decided yet → ask right away; the browser shows its permission
//   dialog automatically. If the browser insists on a tap first (Safari),
//   startCamera() falls back to the Start button cleanly.
// • Blocked → show fix-it instructions in the banner.
async function autoRequestCamera() {
  try {
    if (!navigator.permissions || !navigator.permissions.query) return;
    const status = await navigator.permissions.query({ name: 'camera' });

    if (status.state === 'granted') {
      diagLog('Camera permission already granted — starting automatically.', 'ok');
      await startCamera();
    } else if (status.state === 'denied') {
      const banner = document.getElementById('error-banner');
      banner.textContent = '🔒 Camera access is blocked for this site. Allow the camera for this site in your browser settings, then reload the page.';
      banner.classList.remove('hidden');
    } else {
      diagLog('Requesting camera permission automatically…');
      await startCamera(); // triggers the permission prompt right now
    }

    // Keep up with permission changes made while the page is open
    status.onchange = function () {
      if (status.state === 'granted' && cameraState === 'idle') startCamera();
      if (status.state === 'denied') {
        const banner = document.getElementById('error-banner');
        banner.textContent = '🔒 Camera access was blocked for this site.';
        banner.classList.remove('hidden');
      }
    };
  } catch (_) {
    // Permissions API unsupported here — the Start button still works
  }
}
autoRequestCamera();

// Browsers keep the AudioContext suspended until a real user gesture;
// resume it on the first interaction so audio works after auto-start.
['pointerdown', 'touchstart', 'keydown'].forEach(function (ev) {
  window.addEventListener(ev, function () {
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(function () {});
    }
  }, { passive: true });
});

document.querySelectorAll('.scale-btn').forEach(function (btn) {
  btn.addEventListener('click', function () {
    document.querySelectorAll('.scale-btn').forEach(function (b) { b.classList.remove('active'); });
    btn.classList.add('active');
    currentScale = btn.dataset.scale;
    buildRuler(currentScale);
  });
});

document.querySelectorAll('.wave-btn').forEach(function (btn) {
  btn.addEventListener('click', function () {
    document.querySelectorAll('.wave-btn').forEach(function (b) { b.classList.remove('active'); });
    btn.classList.add('active');
    currentWave = btn.dataset.wave;
    setWave(currentWave);
  });
});

// ── Fullscreen toggle ─────────────────────────────────────────────
const fsBtn = document.getElementById('fullscreen-btn');
function updateFSUI(isFS) {
  fsBtn.textContent = isFS ? '✕' : '⛶';
  fsBtn.title = isFS ? 'Exit Fullscreen' : 'Toggle Fullscreen';
}

fsBtn.addEventListener('click', function () {
  const appEl = document.getElementById('app');
  const isFSNow = appEl.classList.toggle('fullscreen-active');

  if (!document.fullscreenElement) {
    document.documentElement.requestFullscreen().catch(function () {});
  } else {
    document.exitFullscreen().catch(function () {});
  }
  updateFSUI(isFSNow || !!document.fullscreenElement);
});

document.addEventListener('fullscreenchange', function () {
  const isFS = !!document.fullscreenElement;
  document.getElementById('app').classList.toggle('fullscreen-active', isFS);
  updateFSUI(isFS);
});
