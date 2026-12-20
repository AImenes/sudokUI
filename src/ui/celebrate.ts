import type { Level } from '../engine/ratings';

// One canvas behind the card, with a finite score for each of the five
// published levels. Cues specify seconds from the win and a horizontal
// position. Matching times form a fan. Later pairs form a second wave.
type Cue = readonly [time: number, x: number];
const flights: Record<Level, readonly Cue[]> = {
  Easy: [[0, 0.50]],
  Medium: [[0, 0.21], [0.38, 0.79]],
  Hard: [[0, 0.16], [0, 0.84], [0.28, 0.50]],
  Unfair: [[0, 0.50], [0.23, 0.18], [0.23, 0.82], [0.86, 0.30], [0.86, 0.70]],
  Extreme: [[0, 0.16], [0.15, 0.84], [0.50, 0.30], [0.65, 0.70], [1.20, 0.12], [1.20, 0.88], [1.38, 0.50]]
};

export function showPlan(level: Level, smooth: boolean) {
  const launches = flights[level];
  const finale = level === 'Extreme';
  const trails = finale || level === 'Unfair';
  const volleys = smooth ? (trails ? [0] : []) :
    finale ? [0, 0.64, 1.38] : trails ? [0, 0.86] : level === 'Easy' ? [] : [0];
  const rainUntil = smooth || !trails ? 0 : finale ? 1.55 : 0.92;
  return { launches, volleys, trails, rainUntil };
}

/** no piece lives longer than this, so the show always ends */
export const BIT_SECONDS = 6;

/** Winter looks have their own palettes. Smoothened uses muted inks. */
export function paletteOf(theme: string | undefined, smooth = false): string[] {
  if (theme === 'night') return ['#f5f2e9', '#e2bd83', '#9cbfcf', '#b7d5cb'];
  if (theme === 'christmas') return ['#e6eeea', '#f2c75c', '#d4455f', '#4fa37d'];
  if (smooth) {
    if (theme === 'rose') return ['#ffdbd8', '#ecb3c9', '#f5ce80', '#f4eef6'];
    if (theme === 'light') return ['#fdedc7', '#9bc6bc', '#e3b56c', '#e6f1f1'];
    return ['#f2c776', '#fff1c8', '#bfd1b8', '#e4e3dc'];
  }
  return ['#ff5d6c', '#ffb02e', '#ffe14d', '#4fd08a', '#3fb6ff', '#8f7bff', '#ff7ad9'];
}

const CONFETTI = 0;
const SPARK = 1;
const ROCKET = 2;

interface Bit {
  kind: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
  size: number;
  color: string;
  /** a confetti piece's flip, and how fast it turns */
  spin: number;
  turn: number;
}

export interface Show {
  /** ends it now and clears the canvas */
  stop(): void;
  /** whether it is still asking for frames */
  running(): boolean;
}

const ended: Show = { stop() {}, running: () => false };

/** starts the show on a canvas that fills what it should cover; `random` is Math.random unless a test says otherwise */
export function startShow(canvas: HTMLCanvasElement, palette: string[], random: () => number = Math.random, smooth = false, level: Level = 'Extreme'): Show {
  let ctx: CanvasRenderingContext2D | null = null;
  try {
    ctx = canvas.getContext('2d');
  } catch {
    ctx = null;
  }
  if (!ctx || typeof requestAnimationFrame !== 'function' || !palette.length) return ended;
  const g = ctx;

  let w = 0;
  let h = 0;
  const fit = () => {
    const ratio = Math.min((typeof devicePixelRatio === 'number' && devicePixelRatio) || 1, 2);
    w = canvas.clientWidth || 0;
    h = canvas.clientHeight || 0;
    canvas.width = Math.max(1, Math.round(w * ratio));
    canvas.height = Math.max(1, Math.round(h * ratio));
    g.setTransform(ratio, 0, 0, ratio, 0, 0);
  };
  fit();
  if (w < 2 || h < 2) return ended;
  const onResize = () => fit();
  if (typeof addEventListener === 'function') addEventListener('resize', onResize);

  const between = (a: number, b: number) => a + (b - a) * random();
  const pick = () => palette[Math.floor(random() * palette.length) % palette.length];
  // fewer pieces on a phone than on a wide screen
  const crowd = Math.min(1, Math.max(0.45, (w * h) / (900 * 700)));
  // how hard things are thrown, by the height they have to cross
  const reach = Math.sqrt(h / 700);
  const { launches, volleys: volleysAt, trails, rainUntil } = showPlan(level, smooth);
  const easy = level === 'Easy';
  const gold = '#f2c776';
  // Keep the flight time similar on a phone and a tall desktop.
  const gravity = 2 * h / (0.66 * 0.66);
  const bits: Bit[] = [];
  const bit = (kind: number, x: number, y: number, vx: number, vy: number, life: number, size: number, color: string): Bit => ({
    kind,
    x,
    y,
    vx,
    vy,
    age: 0,
    life,
    size,
    color,
    spin: between(0, Math.PI * 2),
    turn: between(-12, 12)
  });

  /** both lower corners fire up and inwards */
  const volley = () => {
    const n = Math.round((smooth ? 20 : 70) * crowd);
    for (const side of [0, 1]) {
      for (let i = 0; i < n; i++) {
        const angle = between(0.87, 1.4); // 50 to 80 degrees up from the floor
        const speed = between(600, 1150) * reach;
        const vx = Math.cos(angle) * speed * (side ? -1 : 1);
        bits.push(bit(CONFETTI, side ? w : 0, h, vx, -Math.sin(angle) * speed, BIT_SECONDS, smooth ? between(3, 6) : between(6, 11), pick()));
      }
    }
  };

  // Stagger heights around the card. On narrow screens most of the
  // free space is above it, so even the outer pair burst near the top.
  const rocket = (target: number) => {
    const side = Math.abs(0.5 - target) * 2;
    const peak = h * (0.085 + side * (w < 740 ? 0.055 : 0.23));
    const vy = -Math.sqrt(2 * gravity * (h - peak));
    const life = -vy / gravity;
    const start = w * (0.5 + (target - 0.5) * 0.62);
    const vx = (w * target - start) / life;
    bits.push(bit(ROCKET, start, h, vx, vy, life, smooth ? 1.8 : 3, easy ? gold : pick()));
  };

  const burst = (x: number, y: number, color: string) => {
    const other = easy ? '#fff1c8' : pick();
    const n = Math.round((smooth ? 56 : 72) * crowd);
    const radius = Math.min(1.3, Math.max(0.68, Math.min(w, h) / 700));
    for (let i = 0; i < n; i++) {
      const angle = (i + random() * (smooth ? 0.45 : 0.9)) * 2 * Math.PI / n;
      const speed = (smooth ? between(150, 305) : between(140, 430)) * radius * (easy ? 0.8 : 1);
      const life = trails && i % 3 === 0 ? between(1.35, 1.65) : between(0.78, 1.15);
      bits.push(bit(SPARK, x, y, Math.cos(angle) * speed, Math.sin(angle) * speed, life,
        smooth ? between(1.25, 2.25) : between(2.2, 3.6), i % 5 === 0 ? other : color));
    }
  };

  let volleys = 0;
  let rockets = 0;
  let rain = 0;
  let t = 0;
  let last: number | null = null;
  let frame = 0;
  let live = true;

  const stop = () => {
    if (!live) return;
    live = false;
    if (frame && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(frame);
    frame = 0;
    if (typeof removeEventListener === 'function') removeEventListener('resize', onResize);
    g.clearRect(0, 0, w, h);
  };

  const tick = (now: number) => {
    if (!live) return;
    // Cap a long frame so a burst cannot jump across the screen.
    const dt = last === null ? 0 : Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    t += dt;

    while (volleys < volleysAt.length && t >= volleysAt[volleys]) {
      volley();
      volleys++;
    }
    while (rockets < launches.length && t >= launches[rockets][0]) {
      rocket(launches[rockets][1]);
      rockets++;
    }
    if (t < rainUntil) {
      rain += 60 * crowd * dt;
      while (rain >= 1) {
        rain--;
        bits.push(bit(CONFETTI, between(0, w), -12, between(-40, 40), between(80, 220), BIT_SECONDS, between(6, 10), pick()));
      }
    }

    g.clearRect(0, 0, w, h);
    for (let i = bits.length - 1; i >= 0; i--) {
      const b = bits[i];
      b.age += dt;
      if (b.kind === CONFETTI) {
        b.vy += 900 * dt;
        b.vx *= 1 - Math.min(1, 1.2 * dt);
        b.vy *= 1 - Math.min(1, 0.6 * dt);
        b.spin += b.turn * dt;
      } else if (b.kind === SPARK) {
        b.vy += 260 * dt;
        b.vx *= 1 - Math.min(1, 1.6 * dt);
        b.vy *= 1 - Math.min(1, 1.6 * dt);
      } else {
        // Integrate the launch arc at the midpoint of each interval.
        b.y -= 0.5 * gravity * dt * dt;
        b.vy += gravity * dt;
      }
      b.x += b.vx * dt;
      b.y += b.vy * dt;

      const spent = b.age >= b.life || b.y > h + 24 || b.x < -40 || b.x > w + 40 || (b.kind === ROCKET && b.vy >= 0);
      if (spent) {
        bits.splice(i, 1);
        if (b.kind === ROCKET) burst(b.x, b.y, b.color);
        continue;
      }
      if (b.kind === CONFETTI) {
        // a flat piece turning: its width comes and goes
        const flat = Math.max(0.15, Math.abs(Math.cos(b.spin)));
        g.globalAlpha = 1;
        g.fillStyle = b.color;
        g.fillRect(b.x - (b.size * flat) / 2, b.y - b.size * 0.3, b.size * flat, b.size * 0.6);
      } else {
        g.globalAlpha = b.kind === SPARK ? Math.max(0, 1 - b.age / b.life) : 1;
        g.strokeStyle = b.color;
        g.lineWidth = b.size;
        g.lineCap = 'round';
        g.beginPath();
        // Anchor streak length to velocity, so it also reads at 120 Hz.
        const tail = b.kind === ROCKET ? 0.045 : trails ? 0.065 : 0.035;
        g.moveTo(b.x - b.vx * tail, b.y - b.vy * tail);
        g.lineTo(b.x, b.y);
        g.stroke();
      }
    }
    g.globalAlpha = 1;

    if (t >= rainUntil && rockets >= launches.length && volleys >= volleysAt.length && bits.length === 0) {
      stop();
      return;
    }
    frame = requestAnimationFrame(tick);
  };
  frame = requestAnimationFrame(tick);

  return { stop, running: () => live };
}
