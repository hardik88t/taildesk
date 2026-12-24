import { feel } from './feel.js';

const SIZE = 148;
const LINGER_MS = 900;

// A round close-up of the pointer, shown only while the finger aims slowly.
export function createMagnifier({ stage, video, zoom, state }) {
  const canvas = document.createElement('canvas');
  canvas.id = 'magnifier';
  canvas.hidden = true;
  canvas.setAttribute('aria-hidden', 'true');
  stage.append(canvas);
  const ctx = canvas.getContext('2d', { alpha: false });
  let raf = 0;
  let hideAt = 0;

  function hide() {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    canvas.hidden = true;
  }

  function draw(now) {
    raf = 0;
    const { frame, viewport } = zoom;
    if (now >= hideAt || !frame || !viewport || !video.videoWidth) {
      hide();
      return;
    }
    const cssPerSource = frame.width / video.videoWidth;
    // Never magnify past 1.6 screen points for one desktop pixel: it only blurs.
    const target = Math.min(1.6, cssPerSource * 3.2);
    const source = SIZE / target;
    const sx = state.pos.x * video.videoWidth - source / 2;
    const sy = state.pos.y * video.videoHeight - source / 2;
    ctx.fillStyle = '#09090b';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(video, sx, sy, source, source, 0, 0, canvas.width, canvas.height);
    const x = frame.left - viewport.left + state.pos.x * frame.width - SIZE / 2;
    const y = frame.top - viewport.top + state.pos.y * frame.height - SIZE / 2;
    canvas.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0)';
    canvas.hidden = false;
    raf = requestAnimationFrame(draw);
  }

  return {
    hide,
    aim(speedPxPerMs) {
      const { frame } = zoom;
      if (!feel.magnifier || !frame || !video.videoWidth || frame.width / video.videoWidth >= 0.8) {
        hide();
        return;
      }
      if (speedPxPerMs > 0.4) {
        hide();
        return;
      }
      if (canvas.hidden && speedPxPerMs > 0.12) return;
      const dpr = Math.min(3, window.devicePixelRatio || 1);
      const px = Math.round(SIZE * dpr);
      if (canvas.width !== px) canvas.width = canvas.height = px;
      hideAt = performance.now() + LINGER_MS;
      if (!raf) raf = requestAnimationFrame(draw);
    },
  };
}
