// =====================================================================
//  ANIMATED BACKGROUND
//  Renders a field of slow-drifting glowing particles on a fixed canvas
//  behind the main UI to give the app a premium ambient feel.
// =====================================================================

const bgCanvas = document.getElementById('bg-canvas');
const bgCtx    = bgCanvas.getContext('2d');

/** Resize the background canvas to fill the viewport. */
function resizeBg() {
  bgCanvas.width  = window.innerWidth;
  bgCanvas.height = window.innerHeight;
}
resizeBg();
window.addEventListener('resize', resizeBg);

// Initialise particle pool
const particles = [];
for (let i = 0; i < 60; i++) {
  particles.push({
    x:     Math.random() * window.innerWidth,
    y:     Math.random() * window.innerHeight,
    r:     Math.random() * 1.5 + 0.3,
    dx:    (Math.random() - 0.5) * 0.3,
    dy:    (Math.random() - 0.5) * 0.3,
    alpha: Math.random() * 0.25 + 0.08,
    hue:   Math.random() > 0.5 ? 211 : 258, // iOS blue or iOS purple
  });
}

/** Main animation loop — called every frame via requestAnimationFrame. */
function animateBg() {
  bgCtx.clearRect(0, 0, bgCanvas.width, bgCanvas.height);
  for (const p of particles) {
    // Move particle and wrap around viewport edges
    p.x += p.dx;
    p.y += p.dy;
    if (p.x < 0)              p.x = bgCanvas.width;
    if (p.x > bgCanvas.width) p.x = 0;
    if (p.y < 0)              p.y = bgCanvas.height;
    if (p.y > bgCanvas.height) p.y = 0;

    bgCtx.beginPath();
    bgCtx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    bgCtx.fillStyle = `hsla(${p.hue},80%,70%,${p.alpha})`;
    bgCtx.fill();
  }
  requestAnimationFrame(animateBg);
}
animateBg();
