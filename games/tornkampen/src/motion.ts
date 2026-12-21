import { roundMs, type Seat, type State } from './state';

const { sin, cos, PI, min, max } = Math;
export const clamp = (x: number, lo = 0, hi = 1) => max(lo, min(hi, x));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export function ease(t: number) {
  const u = clamp(t);
  return u * u * (3 - 2 * u);
}

export const base = (n: number) => min(187, 1440 / n * 0.414);
export const center = (i: number, n: number) => (i + 0.5) * 1440 / n;
export const perfectZone = (s: State, w: number) => s.pace === 'original' ? max(10, w * 0.105)
  : s.pace === 'fast' ? max(7, w * 0.085) : max(6, w * 0.075);

function variation(seed: number, index: number, salt: number) {
  const v = sin(seed * 0.037 + index * 59.321 + salt * 13.903) * 32401.358;
  return v - Math.floor(v);
}

const decks = [
  ['classic'], ['accelerate', 'hesitate', 'classic', 'accelerate', 'hesitate'],
  ['feint', 'accelerate', 'hesitate', 'classic'], ['feint', 'hesitate', 'accelerate', 'feint', 'accelerate', 'hesitate'],
] as const;
const stretch = { classic: 1, accelerate: 1.13, hesitate: 1.18, feint: 1.52 };

function sweep(s: State, at: number, stage: number, index: number) {
  const next = at < 15000 ? 0 : at < 30000 ? 1 : at < 35000 ? 2 : 3;
  if (next !== stage) index = 0;
  const deck = decks[next]!;
  const lap = Math.floor(index / deck.length);
  const start = next === 2 && lap === 0 ? 0 : Math.floor(variation(s.seed, lap, next + 13) * deck.length);
  const dir = variation(s.seed, lap, next + 22) < 0.5 ? -1 : 1;
  const kind = s.pattern !== 'mixed' ? s.pattern : deck[(start + dir * (index % deck.length) + deck.length) % deck.length]!;
  const varied = s.pattern === 'mixed' && next > 0;
  return {
    kind, stage: next, index, kick: varied && next === 3,
    swing: varied ? 0.91 + 0.18 * variation(s.seed, index, next + 2) : 1,
    feint: varied ? 0.27 + 0.17 * variation(s.seed, index, 8) : 0.345,
    delay: varied ? 0.12 + 0.11 * variation(s.seed, index, 10) : 0.16,
  };
}

function path(p: ReturnType<typeof sweep>, u: number) {
  if (p.kind === 'feint') {
    if (u < 0.285) return mix(-1, -p.feint, ease(u / 0.285));
    if (u < 0.465) return mix(-p.feint, -0.78, ease((u - 0.285) / 0.18));
    const z = (u - 0.465) / 0.535;
    return mix(-0.78, 1, (1 - cos(PI * (p.kick ? z * (0.66 + 0.34 * z) : z))) * 0.5);
  }
  let q = u;
  if (p.kind === 'accelerate') q = u * (0.26 + 0.74 * u);
  if (p.kind === 'hesitate') {
    q = (u - 0.28 * ease((u - p.delay) / 0.45)) / 0.72;
    if (p.kick) q *= 0.78 + 0.22 * q;
  }
  return -cos(PI * q);
}

function rate(s: State, at: number) {
  const push = ease((at - 35000) / 1100);
  const rush = clamp((at - 35000) / 10000);
  const progress = clamp(at / 35000);
  if (s.pace === 'original') return 1.64 + 0.35 * progress + 0.64 * push + 0.29 * rush;
  return (2.18 + 0.65 * progress + 0.57 * push + 0.52 * rush) * (s.pace === 'turbo' ? 1.19 : 1);
}

export type Position = { x: number; rail: number; tilt: number; stage: number; index: number };

// The renderer can keep this cursor. The host samples the same 90 Hz path from the last reload.
export function crane(s: State, i: number) {
  const p = s.seats[i]!;
  const n = s.seats.length;
  const width = p.stack.at(-1)!.width;
  const x = center(i, n);
  const limit = 720 / n - width / 2 - 5;
  const reach = s.pace === 'original' ? base(n) * 0.56 : min(base(n) * (s.pace === 'turbo' ? 0.765 : 0.695), limit - 2);
  const ready = p.last?.ready ?? 0;
  const dt = 1 / 90;
  let step = 0;
  let dir = (i % 2 ? -1 : 1) * (p.drops && variation(s.seed, p.drops, 42) >= 0.5 ? -1 : 1);
  let u = p.drops ? 0 : [0.505, 0.05, 0.15, 0.28, 0.404, 0.17][i]!;
  let ride = sweep(s, ready, p.stage, p.index);
  let rail = x + reach * dir * path(ride, u);
  let speed = 0, sway = 0, velocity = 0;
  return (ms: number): Position => {
    const target = max(0, Math.floor((min(ms, roundMs) - ready) * 90 / 1000));
    if (target < step) return crane(s, i)(ms);
    while (step < target) {
      const t = ready + ++step * dt * 1000;
      u += dt * rate(s, t) * ride.swing / (PI * stretch[ride.kind]);
      if (u >= 1) {
        u--; dir *= -1;
        ride = sweep(s, t, ride.stage, ride.index + 1);
      }
      const next = x + reach * dir * path(ride, u);
      const v = (next - rail) / dt;
      const a = clamp((v - speed) / dt, -3500, 3500);
      velocity += (-156 * sway - 11 * velocity - a * 0.72) * dt;
      sway = clamp(sway + dt * velocity, -16, 16);
      rail = next; speed = v;
    }
    const pos = x + clamp(rail + 11 * Math.tanh(sway / 11) - x, -limit, limit);
    return { x: pos, rail, tilt: (rail - pos) * 0.009, stage: ride.stage, index: ride.index };
  };
}

export function lean(p: Seat, i: number, height: number, at: number) {
  const d = p.last;
  const wind = sin(at * 0.00152 + i) * min(0.046, max(0, height - 4) * 0.0023);
  if (!d || at < d.hit) return wind;
  const collapsed = d.missed && at >= d.resolved;
  const impulse = collapsed ? -1.35 * Math.sign(d.dx) : clamp(d.dx * 0.021, -1.7, 1.7);
  const t = (at - (collapsed ? d.resolved : d.hit)) / 1000;
  return wind + impulse * Math.exp(-3.05 * t) * sin(9.73 * t) / 9.73;
}

export function roof(height: number, tallest: number, shortest: number) {
  return min(646 - 50 * min(3, height), 646 - 57 * min(tallest, 5.25)
    + max(0, tallest - height) * min(57, 254 / max(tallest - shortest, 1)));
}
