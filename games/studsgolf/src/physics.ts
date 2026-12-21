import { clamp, courses, crabY, deckY, type Course } from './course';
import type { Seat, State } from './state';

const dt = 1 / 144;
const radius = 22;
const drag = 462;
const speed = 1135;
type Point = { x: number; y: number };
type Effect = 'wall' | 'pad' | 'knock' | 'splash' | 'boost' | 'pipe' | 'jump' | 'land' | 'sink' | 'close';
export type Hit = Point & { at: number; kind: Effect; index: number; pad?: number };
export type Frame = { time: number; balls: ReturnType<typeof snapshot>[]; at: number };

export function onDeck(round: number, x: number) {
  return round === 2 && x > 550 && x < 850;
}

export function riding(round: number, seat: Seat, from: number, to: number) {
  return onDeck(round, seat.x) ? seat.y + deckY(to) - deckY(from) : seat.y;
}

function launch(s: Seat, index: number) {
  const v = s.sunk ? 0 : s.power * speed;
  return {
    x: s.x, y: s.y, index, done: !!s.sunk, vx: v * Math.cos(s.angle), vy: v * Math.sin(s.angle),
    air: 0, boosted: false, jumped: false, pipe: false, wet: false, spin: 0,
  };
}
type Ball = ReturnType<typeof launch>;
function snapshot(b: Ball) {
  return { x: b.x, y: b.y, vx: b.vx, air: b.air, spin: b.spin, done: b.done, wet: b.wet };
}

class World {
  readonly course: Course;
  readonly hits: Hit[] = [];
  time: number;
  at = 0;
  slow = -Infinity;

  constructor(readonly round: number, readonly turn: number, start: number) {
    this.course = courses[round]!;
    this.time = start;
  }

  hit(b: Ball, kind: Effect, pad?: number) {
    this.hits.push({ kind, at: this.at, x: b.x, y: b.y, index: b.index, pad });
  }

  rebound(b: Ball, x: number, y: number, min: number, pad?: number) {
    const dx = b.x - x, dy = b.y - y, dist = Math.hypot(dx, dy);
    if (dist >= min || dist < 0.0001) return;
    const nx = dx / dist, ny = dy / dist;
    b.x = x + nx * (min + 0.05);
    b.y = y + ny * (min + 0.05);
    const v = nx * b.vx + ny * b.vy;
    if (v >= 0) return;
    const kick = pad !== undefined ? Math.min(1260, -v * 1.13 + 115) : -v * 0.84;
    b.vx += (kick - v) * nx;
    b.vy += (kick - v) * ny;
    if (pad !== undefined || v < -90) this.hit(b, pad === undefined ? 'wall' : 'pad', pad);
  }

  segment(b: Ball, ax: number, ay: number, bx: number, by: number, r: number, sx = 0, sy = 0) {
    const u = bx - ax, v = by - ay;
    const m = clamp(((b.x - ax) * u + (b.y - ay) * v) / (u * u + v * v || 1), 0, 1);
    const x = ax + m * u, y = ay + m * v;
    if ((b.x - x) ** 2 + (b.y - y) ** 2 >= r * r) return;
    b.vx -= sx;
    b.vy -= sy;
    this.rebound(b, x, y, r);
    b.vx += sx;
    b.vy += sy;
  }

  rails(b: Ball) {
    for (const part of this.course.parts) {
      for (let i = 0; i < part.length; i++) {
        const [x, y] = part[i]!, [a, d] = part[(i + 1) % part.length]!;
        if (x === a && (x === 550 || x === 850)) continue;
        this.segment(b, x, y, a, d, radius + 4);
      }
    }
  }

  knock(a: Ball, b: Ball) {
    if (a.done || b.done || a.wet || b.wet || a.air || b.air) return;
    const x = a.x - b.x, y = a.y - b.y, dist = Math.hypot(x, y);
    if (dist >= radius * 2 || !dist) return;
    const nx = x / dist, ny = y / dist, diff = (2 * radius - dist) * 0.5 + 0.01;
    a.x += nx * diff;
    a.y += ny * diff;
    b.x -= nx * diff;
    b.y -= ny * diff;
    const v = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
    if (v >= 0) return;
    a.vx -= 0.96 * v * nx;
    a.vy -= 0.96 * v * ny;
    b.vx += 0.96 * v * nx;
    b.vy += 0.96 * v * ny;
    if (v < -70) this.hit(a, 'knock');
  }

  terrain(b: Ball, prev: number) {
    const { x, y } = b;
    const t = this.time;
    const [jetX, jetY] = this.course.boost;
    if (!b.boosted && !b.air && prev < jetX && x >= jetX && Math.abs(y - jetY) < 45 && b.vx > 260) {
      b.boosted = true;
      const shot = Math.atan2(b.vy, b.vx);
      b.vx = 1195 * Math.cos(shot);
      b.vy = 1195 * Math.sin(shot);
      this.hit(b, 'boost');
    }
    if (this.round === 1) {
      if (!b.pipe && Math.hypot(x - 431, y - 518) < 52) {
        this.hit(b, 'pipe');
        b.x = 1650;
        b.y = 490;
        b.pipe = true;
        b.vx = 874;
        b.vy = -68;
      } else if (Math.hypot(x - 681, y - 202) < 223) {
        for (let j = 0; j < 4; j++) {
          const a = Math.PI * 0.5 * j + t * 0.95, dx = Math.sin(a), dy = -Math.cos(a);
          const len = clamp((x - 681) * dx + (y - 202) * dy, 49, 185);
          this.segment(b, 681 + dx * 49, 202 + dy * 49, 681 + dx * 185, 202 + dy * 185,
            radius + 16, -dy * len * 0.95, dx * len * 0.95);
        }
      }
      return;
    }
    if (!b.jumped && b.vx > 0 && prev < 479 && x >= 479 && Math.abs(y - this.course.ramp!) < 49) {
      b.jumped = true;
      b.air = 0.61;
      b.vx = clamp(b.vx * 1.04 + 120, 325, 1060);
      b.vy = clamp(b.vy * 0.34, -86, 86);
      if (this.round === 0) b.vy = Math.min(b.vy, (535 - y) / 0.61);
      this.hit(b, 'jump');
    }
    if (b.air > 0) {
      b.air = Math.max(0, b.air - dt);
      if (b.air) return;
      if (x > 850 && x < 947) b.y = clamp(b.y, 292, 502);
      this.hit(b, 'land');
    }
    if (x > 550 && x < 850) {
      const bridge = this.round === 0;
      const deck = bridge ? 377 : deckY(t);
      if (onDeck(this.round, prev)) b.y += deck - deckY(t - dt);
      if (Math.abs(b.y - deck) > (bridge ? 83 : 68)) {
        this.hit(b, 'splash');
        b.wet = true;
        b.vx = b.vy = 0;
      } else if (bridge) {
        this.segment(b, 549, 299, 851, 299, radius + 3);
        this.segment(b, 549, 456, 851, 456, radius + 3);
      } else if (Math.abs(b.y - deck) > 48) {
        b.y = deck + Math.sign(b.y - deck) * 48;
        b.vy *= -0.75;
      }
    }
    if (this.round === 2 && x > 890) {
      this.segment(b, 993, crabY(t), 1043, crabY(t), radius + 52, 0, 136 * Math.cos(t * 1.94));
    }
  }

  step(b: Ball) {
    if (b.done || b.wet) return;
    const prev = b.x, v = Math.hypot(b.vx, b.vy);
    if (v > 0) {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      const friction = b.air ? 18 : this.round === 0 && b.x > 550 && b.x < 850 ? drag * 0.7 : drag;
      const f = Math.max(0, 1 - friction * dt / v);
      b.vx *= f;
      b.vy *= f;
      b.spin += dt * (b.vx + b.vy) * 0.011;
    }
    this.terrain(b, prev);
    if (b.air || b.wet) return;
    this.rails(b);
    this.course.pads.forEach(([x, y, r], i) => this.rebound(b, x, y, radius + r, i));
    const [cx, cy] = this.course.cup, dx = cx - b.x, dy = cy - b.y;
    const d = Math.hypot(dx, dy);
    if (this.slow < 0 && this.turn === 1 && d < 160 && d > 28 && v > 70 &&
      Math.abs(dx * b.vy - dy * b.vx) / v < 45 && dx * b.vx + dy * b.vy > 0) {
      this.slow = this.at;
      this.hit(b, 'close');
    }
    if (d < 27 && (v < 725 || d < 13)) {
      b.x = cx;
      b.y = cy;
      b.done = true;
      b.vx = b.vy = 0;
      this.hit(b, 'sink');
    } else if (d < 42 && v < 150) {
      b.vx += dx * dt * 55;
      b.vy += dy * dt * 55;
    }
  }
}

export function guide(round: number, seat: Seat, time: number) {
  if (!seat.power) return [45, 70, 95, 120, 145].map(d => ({
    x: seat.x + Math.cos(seat.angle) * d, y: seat.y + Math.sin(seat.angle) * d, angle: seat.angle,
  }));
  const b = launch(seat, 0);
  const world = new World(round, 0, time);
  const points = [];
  let distance = 0;
  for (let j = 0; j < 180 && !b.done && distance < 228; j++) {
    const { x, y } = b;
    world.time += dt;
    world.step(b);
    if (b.wet || b.pipe) break;
    distance += Math.hypot(b.x - x, b.y - y);
    if (distance >= 52 + points.length * 25) {
      points.push({ x: b.x, y: b.y, angle: Math.atan2(b.vy, b.vx) });
    }
    if (!b.vx && !b.vy) break;
  }
  if (!points.length) points.push({
    x: seat.x + Math.cos(seat.angle) * 42, y: seat.y + Math.sin(seat.angle) * 42, angle: seat.angle,
  });
  return points;
}

function recover(world: World, balls: Ball[], seats: Seat[], start: number) {
  for (const b of balls) {
    if (!b.wet) continue;
    const origin = seats[b.index]!;
    const y = riding(world.round, origin, start, world.time);
    b.x = origin.x;
    b.y = y;
    for (let i = 0; i < 36; i++) {
      if (!balls.some(o => o !== b && !o.done && Math.hypot(o.x - b.x, o.y - b.y) < 45)) break;
      b.x = origin.x + Math.cos(i * 2.39) * (48 + 1.9 * i);
      b.y = y + Math.sin(i * 2.39) * (48 + 1.9 * i);
      if (origin.x < 550) b.x = Math.min(532, b.x);
      else if (origin.x > 850) b.x = Math.max(869, b.x);
      else {
        b.x = clamp(b.x, 560, 840);
        const deck = world.round === 2 ? deckY(world.time) : 377;
        b.y = clamp(b.y, deck - 48, deck + 48);
      }
      world.rails(b);
    }
  }
}

export function simulate({ seats, round, turn, time }: State, capture = false) {
  const world = new World(round, turn, time);
  const balls = seats.map(launch);
  const frames: Frame[] = [];
  const save = () => frames.push({ at: world.at, time: world.time, balls: balls.map(snapshot) });
  if (capture) save();
  for (let i = 1; i <= 648; i++) {
    world.time += dt;
    world.at += 1000 * dt / (world.at - world.slow < 900 ? 0.29 : 1);
    for (const b of balls) world.step(b);
    for (let j = 0; j < balls.length; j++) {
      for (let k = j + 1; k < balls.length; k++) world.knock(balls[j]!, balls[k]!);
    }
    const stop = balls.every(b => b.done || b.wet || (!b.air && Math.hypot(b.vx, b.vy) < 5));
    if (capture && (stop || i % 2 === 0)) save();
    if (stop) break;
  }
  recover(world, balls, seats, time);
  const landing = balls.map(b => ({
    ...seats[b.index]!, x: b.x, y: b.y, wet: b.wet, sunk: seats[b.index]!.sunk || (b.done ? turn : 0),
  }));
  const flightMs = Math.ceil(Math.max(world.at, ...world.hits.map(h =>
    h.at + (h.kind === 'splash' ? 450 : h.kind === 'sink' ? 370 : 0))));
  return { frames, hits: world.hits, flightMs, landing, landedAt: world.time };
}
