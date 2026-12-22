import { createRoom, drawField, fitCanvas, halfWidth } from './room.js';

// [x, y, z] in metres: the 20 positions from the project's saved result.
const DIFFUSERS = [[0,4,1],[0,5,3],[0,1,3],[0,4,1],[0,10,4],[0,2,2],[0,3,3],[23,7,4],[23,7,2],[23,1,3],
  [22,14,4],[23,8,1],[23,11,3],[14,18,1],[14,18,2],[16,18,2],[6,17,4],[7,18,1],[16,17,1],[4,17,2]];
const LOOK = { gain: 5, rest: 0.07, idle: '#b4b6b0', high: '#8c8f98', low: '#14161c' };
const STEPS = 64;

/** Seen from above, move a position onto the wall it belongs to. */
function onWall([x, y]) {
  const half = halfWidth(Math.max(0.5, x));
  if (x > 0 && x < 22) return [x, half];
  return [x === 0 ? 0.15 : 23.85, Math.max(0.5 - half, Math.min(half, y - 9.5))];
}

export function initPlan(canvas, calm) {
  const room = createRoom();
  let ctx, w, h, frame = 0, played = false;
  room.pulse(3, 0);
  for (let i = 0; i < STEPS; i++) room.step();

  function paint() {
    const s = w / 24.8, at = (x, y) => [w / 2 + (x - 12) * s, h / 2 + y * s];
    ctx.clearRect(0, 0, w, h);
    drawField(ctx, room.field, at, s, LOOK);
    ctx.beginPath();
    for (let x = 0; x <= 24; x += 0.25) ctx.lineTo(...at(x, -halfWidth(x)));
    for (let x = 24; x >= 0; x -= 0.25) ctx.lineTo(...at(x, halfWidth(x)));
    ctx.closePath();
    ctx.strokeStyle = '#14161c'; ctx.lineWidth = 1.5; ctx.stroke();

    ctx.fillStyle = '#1f3bff';
    const long = 1.2 * s, thin = Math.max(5, 0.3 * s);
    for (const d of DIFFUSERS) {
      const [x, y] = onWall(d), [X, Y] = at(x, y), end = x < 1 || x > 23;
      const [a, b] = end ? [thin, long] : [long, thin];
      ctx.fillRect(X - a / 2, Y - b / 2, a, b);
    }
    const [X, Y] = at(3, 0);
    ctx.beginPath(); ctx.arc(X, Y, 8, 0, 7);
    ctx.fillStyle = '#f8f8f5'; ctx.fill(); ctx.lineWidth = 2; ctx.stroke();
    ctx.font = '500 15px Geist, sans-serif';
    label('Sound source', X + 16, Y + 5);
    const [DX, DY] = at(23, 2);
    label('Diffuser', DX - ctx.measureText('Diffuser').width - 14, DY + 5);
  }
  function label(text, x, y) {
    ctx.fillStyle = '#f8f8f5'; ctx.fillRect(x - 5, y - 15, ctx.measureText(text).width + 10, 21);
    ctx.fillStyle = '#14161c'; ctx.fillText(text, x, y);
  }
  function layout() {
    const width = canvas.getBoundingClientRect().width;
    canvas.style.height = `${(width * 19.6) / 24.6}px`;
    ({ ctx, w, h } = fitCanvas(canvas, (width * 19.6) / 24.6));
    paint();
  }
  layout();

  // One pulse the first time the plan is properly in view.
  new IntersectionObserver(([entry], self) => {
    if (!entry.isIntersecting || played || calm.matches) return;
    played = true; self.disconnect();
    room.clear(); room.pulse(3, 0);
    let n = 0;
    cancelAnimationFrame(frame);
    (function tick() { room.step(); paint(); if (++n < STEPS) frame = requestAnimationFrame(tick); })();
  }, { threshold: 0.5 }).observe(canvas);
  return layout;
}
