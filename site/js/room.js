// A 2D finite-difference wave simulation of the Kinkade Theater floor plan.
// Metres: the stage is at x = 0 and the room is 24 deep and 19 wide.
const DEPTH = 24, WIDTH = 19, PER_M = 5;
const W = DEPTH * PER_M, H = WIDTH * PER_M;

/** Half the room's width at depth x. The walls flare away from the stage. */
export function halfWidth(x) {
  if (x < 5) return 6;
  if (x < 9) return 6 + ((x - 5) / 4) * 1.5;
  if (x < 14) return 7.5 + ((x - 9) / 5) * 1.2;
  return 8.7 + Math.min(1, (x - 14) / 4) * 0.8;
}

const inside = new Uint8Array(W * H);
for (let j = 0; j < H; j++) {
  for (let i = 1; i < W - 1; i++) {
    const y = (j + 0.5) / PER_M - WIDTH / 2;
    inside[j * W + i] = Math.abs(y) < halfWidth((i + 0.5) / PER_M) - 0.1 ? 1 : 0;
  }
}

export function createRoom() {
  let now = new Float32Array(W * H), before = new Float32Array(W * H), next = new Float32Array(W * H);
  return {
    get field() { return now; },
    clear() { now.fill(0); before.fill(0); },
    /** Start a pulse at a point in metres, y measured from the centre line. */
    pulse(x, y, strength = 1.5) {
      const ci = x * PER_M, cj = (y + WIDTH / 2) * PER_M;
      for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
        const k = j * W + i, d = ((i - ci) ** 2 + (j - cj) ** 2) / 7;
        if (!inside[k] || d >= 6) continue;
        const v = strength * Math.exp(-d);
        now[k] += v; before[k] += v;
      }
    },
    /** Advance once. Returns the loudest pressure left in the room. */
    step() {
      let peak = 0;
      for (let j = 1; j < H - 1; j++) for (let i = 1; i < W - 1; i++) {
        const k = j * W + i;
        if (!inside[k]) continue;
        const c = now[k];
        const spread = (inside[k - 1] ? now[k - 1] : c) + (inside[k + 1] ? now[k + 1] : c)
          + (inside[k - W] ? now[k - W] : c) + (inside[k + W] ? now[k + W] : c) - 4 * c;
        const v = 1.993 * c - 0.993 * before[k] + 0.42 * spread;
        next[k] = v;
        if (Math.abs(v) > peak) peak = Math.abs(v);
      }
      [before, now, next] = [now, next, before];
      return peak;
    },
  };
}

export function fitCanvas(canvas, height) {
  const box = canvas.getBoundingClientRect(), h = height || box.height;
  const ratio = Math.min(2, devicePixelRatio || 1);
  canvas.width = Math.max(1, box.width * ratio);
  canvas.height = Math.max(1, h * ratio);
  const ctx = canvas.getContext('2d');
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  return { ctx, w: box.width, h };
}

/** Draw the field as squares whose size follows pressure. */
export function drawField(ctx, field, toPx, scale, { gain, rest, idle, high, low }) {
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const k = j * W + i;
    if (!inside[k]) continue;
    const v = field[k] * gain, a = Math.min(1, Math.abs(v));
    const r = (scale / PER_M) * (rest + a * 0.44);
    const [x, y] = toPx((i + 0.5) / PER_M, (j + 0.5) / PER_M - WIDTH / 2);
    ctx.fillStyle = a < 0.1 ? idle : v > 0 ? high : low;
    ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
}
