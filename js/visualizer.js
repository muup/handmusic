// =====================================================================
//  WAVEFORM VISUALIZER
//  Reads time-domain audio data from the shared `analyser` node
//  (defined in audio.js) and draws a glowing waveform on the viz canvas.
// =====================================================================

const vizCanvas = document.getElementById('viz-canvas');
const vizCtx    = vizCanvas.getContext('2d');
const vizData   = new Uint8Array(256);

/** Continuous render loop — starts immediately but draws nothing until audio is ready. */
function drawViz() {
  requestAnimationFrame(drawViz);
  if (!analyser) return; // analyser is declared in audio.js

  // Keep canvas resolution in sync with its CSS size
  const W = vizCanvas.offsetWidth;
  const H = vizCanvas.offsetHeight;
  if (vizCanvas.width  !== W || vizCanvas.width  === 0) vizCanvas.width  = Math.max(W, 1);
  if (vizCanvas.height !== H || vizCanvas.height === 0) vizCanvas.height = Math.max(H, 1);

  analyser.getByteTimeDomainData(vizData);
  vizCtx.clearRect(0, 0, W, H);

  // Gradient stroke: purple → cyan → purple
  const grad = vizCtx.createLinearGradient(0, 0, W, 0);
  grad.addColorStop(0,   'rgba(0,122,255,0.85)');
  grad.addColorStop(0.5, 'rgba(88,86,214,0.85)');
  grad.addColorStop(1,   'rgba(0,122,255,0.85)');

  vizCtx.beginPath();
  vizCtx.strokeStyle = grad;
  vizCtx.lineWidth   = 2;
  vizCtx.shadowBlur  = 6;
  vizCtx.shadowColor = '#007AFF';

  const sliceW = W / vizData.length;
  let x = 0;
  for (let i = 0; i < vizData.length; i++) {
    const v = vizData[i] / 128.0;
    const y = v * H / 2;
    if (i === 0) vizCtx.moveTo(x, y);
    else         vizCtx.lineTo(x, y);
    x += sliceW;
  }
  vizCtx.stroke();
}
drawViz();
