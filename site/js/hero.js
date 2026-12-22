import { createRoom, drawField, fitCanvas, halfWidth } from './room.js';

const LOOK = { gain: 5.5, rest: 0.075, idle: '#c4c5c0', high: '#1f3bff', low: '#14161c' };

export function initHero(canvas, calm) {
  const room = createRoom();
  let ctx, w, h, scale, toPx, toRoom, frame = 0, quiet = 0, visible = true;

  function layout() {
    ({ ctx, w, h } = fitCanvas(canvas));
    if (w <= 820) { // phone: the stage is at the top
      scale = w / 15.4;
      const top = w * 0.52 + 70;
      toPx = (x, y) => [w / 2 + y * scale, top + x * scale];
      toRoom = (X, Y) => [(Y - top) / scale, (X - w / 2) / scale];
    } else {
      scale = Math.max((h * 0.98) / 19, (w * 0.64) / 24);
      const ox = w * 1.03 - 24 * scale, oy = h * 0.5;
      toPx = (x, y) => [ox + x * scale, oy + y * scale];
      toRoom = (X, Y) => [(X - ox) / scale, (Y - oy) / scale];
    }
    paint();
  }
  function paint() {
    ctx.clearRect(0, 0, w, h);
    drawField(ctx, room.field, toPx, scale, LOOK);
  }
  function tick() {
    frame = 0;
    room.step();
    quiet = room.step() < 0.02 ? quiet + 1 : 0;
    paint();
    if (quiet < 20) play();
  }
  function play() {
    if (!frame && visible && !calm.matches) frame = requestAnimationFrame(tick);
  }

  // Start mid-wave, so the first frame is already a picture.
  room.pulse(3, 0);
  for (let i = 0; i < 78; i++) room.step();
  layout();
  play();

  canvas.addEventListener('click', (e) => {
    const box = canvas.getBoundingClientRect();
    const [x, y] = toRoom(e.clientX - box.left, e.clientY - box.top);
    if (x < 0.3 || x > 23.7 || Math.abs(y) > halfWidth(x) - 0.3) return;
    room.pulse(x, y);
    quiet = 0;
    if (calm.matches) { for (let i = 0; i < 50; i++) room.step(); paint(); } else play();
  });
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) play(); else { cancelAnimationFrame(frame); frame = 0; }
  }).observe(canvas);
  return layout;
}
