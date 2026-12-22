import { heightAt, practice, type Seat, type State, type Swing } from './state';

const { sin, cos, min, max, abs } = Math;
export const clamp = (x: number, lo = 0, hi = 1) => max(lo, min(hi, x));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export function ease(t: number) {
  const u = clamp(t);
  return u * u * (3 - 2 * u);
}

export const deck = 677;
export const storey = 42;
export const hookY = 111;
const cable = 154;
const dt = 1 / 90;
const speeds = { original: 2.09, fast: 2.52, turbo: 2.94 };
export const tolerance = { original: 0.51, fast: 0.465, turbo: 0.445 };
export const base = (n: number) => Math.round(min(187, 1440 / n * 0.414) * 0.7);
export const center = (i: number, n: number) => (i + 0.5) * 1440 / n;
export const perfectZone = (w: number) => max(6, w * 0.094);

type Settings = Pick<State, 'pace' | 'pattern'>;
function rate(settings: Settings, i: number, t: number, training: boolean) {
  const wave = i * 0.77 + t * 1.08;
  const pattern = settings.pattern === 'mixed'
    ? t < 15 ? 'classic' : t < 30 ? (i + Math.floor(t / 5)) % 2 ? 'hesitate' : 'accelerate'
      : ['accelerate', 'hesitate', 'feint'][(i + Math.floor(t / 4)) % 3]
    : settings.pattern;
  const push = pattern === 'accelerate' ? 0.22 * sin(wave)
    : pattern === 'hesitate' ? -0.43 * max(0, cos(wave)) ** 6
      : pattern === 'feint' ? 0.31 * sin(wave * 2) - 0.45 * max(0, sin(wave * 1.4)) ** 6 : 0;
  return speeds[settings.pace] * (1 + push + 0.16 * ease((t - 35) / 5)) * (training ? 0.92 : 1);
}

const reach = (n: number) => min(0.45 * 1440 / n - base(n) / 2, max(70, base(n) * 0.96));
function integrate(p: Swing, target: number, r: number) {
  const accel = (target - p.speed) * 3.65;
  p.speed += accel * dt;
  p.u += p.speed * dt;
  const drive = r * (cos(p.u) * accel - sin(p.u) * p.speed ** 2);
  p.spin += dt * (-1.24 * p.speed ** 2 * sin(p.theta) - 0.34 * p.speed * p.spin - drive / cable * cos(p.theta));
  p.theta = clamp(p.theta + p.spin * dt, -0.88, 0.88);
}

export function initialSwing(settings: Settings, i: number, n: number, round: number, training: boolean) {
  const u = [-0.82, 1.66, 3.8, 5.25, 0.25, 2.52][i]! + round * 0.86;
  const p = { u: u - 18, theta: 0, spin: 0, speed: 2.5 };
  const target = rate(settings, i, 0, training);
  for (let j = 0; j < 648; j++) integrate(p, target, reach(n) * 0.324);
  return p;
}

export type Position = { x: number; y: number; rail: number; tilt: number; angle: number; velocity: number; swing: Swing };

type Trajectory = (at: number) => Position;
const tracks: { key: string; sample: Trajectory }[] = [];

// Drops and frames share one fixed-step cursor per lane, independent of score updates.
export function crane(s: State, i: number): Trajectory {
  const origin = s.seats[i]!.swing;
  const n = s.seats.length;
  const key = [s.phase, s.offset, s.pattern, s.pace, n, origin.u, origin.theta, origin.spin, origin.speed].join(':');
  const track = tracks[i];
  if (track?.key === key) return track.sample;
  const sample = trajectory({ pattern: s.pattern, pace: s.pace }, i, n, origin, s.offset, practice(s), s.phase === 'play');
  tracks[i] = { key, sample };
  return sample;
}

function trajectory(settings: Settings, i: number, n: number, origin: Swing, start: number,
  training: boolean, playing: boolean): Trajectory {
  const range = reach(n);
  const r = range * 0.324;
  const p = { ...origin };
  function offset() {
    const arm = range - r * abs(sin(p.u)) * 0.35;
    return arm * 1.18 * Math.tanh(cable * sin(p.theta) / (arm * 1.02));
  }
  let step = 0;
  let previous = r * sin(p.u) + offset();
  let velocity = 0;
  return (at: number): Position => {
    const target = max(0, Math.floor((at - start) * 90 / 1000));
    if (target < step) return trajectory(settings, i, n, origin, start, training, playing)(at);
    while (step < target) {
      step++;
      integrate(p, rate(settings, i, playing ? step * dt : 0, training), r);
      const next = r * sin(p.u) + offset();
      velocity = (next - previous) / dt;
      previous = next;
    }
    const rail = center(i, n) + r * sin(p.u);
    const angle = Math.asin(clamp(offset() / cable, -0.8, 0.8));
    return { rail, x: rail + offset(), y: hookY + cable * cos(angle) + 33, angle, tilt: -angle * 0.47,
      velocity, swing: { ...p } };
  };
}

export function predict(pos: Position, y: number, n: number) {
  const seconds = Math.sqrt(max(0, 2 * (y - pos.y - storey / 2) / 2450));
  const limit = base(n) * 0.29;
  return { landing: pos.x + clamp(pos.velocity * 0.24 * seconds, -limit, limit), flight: Math.ceil(seconds * 1000) };
}

export function bend(p: Seat, at: number) {
  const d = p.last;
  if (!d || d.missed || at < d.hit) return 0;
  const t = (at - d.hit) / 1000;
  return clamp(d.dx * 2.7, -125, 125) * Math.exp(-3.5 * t) * sin(11 * t) / 11;
}

export function roof(p: Seat, tallest: number, at: number) {
  const h = heightAt(p, at);
  const y = deck - min(h * storey, (4 + clamp(tallest - 4, 0, 2.6)) * storey - clamp((tallest - h) * 15, 0, 93));
  const d = p.last;
  if (!d || at < d.resolved) return y;
  const impact = min(deck - storey, d.y - (h - d.previousCount) * storey);
  return mix(impact, y, 1 - Math.exp(-0.009 * (at - d.resolved)));
}
