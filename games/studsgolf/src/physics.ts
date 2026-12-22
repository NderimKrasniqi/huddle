import { actorAt, clamp, courses, crossingAt, deckY, holeIndex, panes, type Course } from './course';
import type { Cue, Seat, State } from './state';

const dt = 1 / 144;
const radius = 22;
const drag = 462;
const speed = 1135;
type Point = { x: number; y: number };
type Effect = Cue['kind'] | 'wall' | 'pad' | 'splash' | 'land' | 'sink' | 'close' | 'stress' | 'whale';
export type Hit = Point & { at: number; kind: Effect; index: number; pad?: number };
export type Frame = { time: number; balls: ReturnType<typeof snapshot>[]; at: number };

export function riding(hole: number, seat: Seat, from: number, to: number) {
  const span = crossingAt(courses[hole]!, seat.x);
  return span?.kind === 'ferry' ? seat.y + deckY(span, to) - deckY(span, from) : seat.y;
}

function launch(s: Seat, index: number) {
  const v = s.sunk ? 0 : s.power * speed;
  return {
    x: s.x, y: s.y, index, done: !!s.sunk, vx: v * Math.cos(s.angle), vy: v * Math.sin(s.angle),
    air: 0, airTime: 0, boosted: false, jumped: 0, pipe: 0, wet: false, spin: 0, mask: s.mask,
    current: 0, detonated: 0, landing: 0, thinAt: 0, cracking: 0, broke: false,
    sand: false, ice: false, sky: false, missed: v === 0,
  };
}
type Ball = ReturnType<typeof launch>;
function snapshot(b: Ball) {
  return { mask: b.mask, x: b.x, y: b.y, vx: b.vx, air: b.air, airTime: b.airTime, sky: b.sky, spin: b.spin, done: b.done, wet: b.wet };
}

export function starAim(course: Course, pos: Point, angle: number, power: number) {
  if (!course.sky) return false;
  const [u, v, , , minimum] = course.sky;
  const x = u - pos.x, y = v - pos.y;
  const ahead = Math.cos(angle) * x + Math.sin(angle) * y;
  const miss = Math.abs(Math.cos(angle) * y - Math.sin(angle) * x);
  return ahead > 0 && miss < 41 && (power * speed) ** 2 > minimum ** 2 + 2 * drag * ahead;
}

function inside(b: Ball, [x, y, w, h]: [number, number, number, number, ...number[]]) {
  return ((x - b.x) / w) ** 2 + ((y - b.y) / h) ** 2 < 1;
}

function playable(course: Course, b: Ball, time: number) {
  const s = crossingAt(course, b.x);
  if (s) return s.kind === 'bridge' ? Math.abs(b.y - s.y) <= 83
    : s.kind === 'ferry' && Math.abs(b.y - deckY(s, time)) < 70;
  return course.parts.some(part => {
    let within = false;
    for (let i = 0, j = part.length - 1; i < part.length; j = i++) {
      const [x, y] = part[i]!, [u, v] = part[j]!;
      if ((y > b.y) !== (v > b.y) && b.x < x + (u - x) * (b.y - y) / (v - y)) within = !within;
    }
    return within;
  });
}

class World {
  readonly course: Course;
  readonly hits: Hit[] = [];
  time: number;
  at = 0;
  slow = -Infinity;

  constructor(readonly hole: number, readonly turn: number, start: number) {
    this.course = courses[hole]!;
    this.time = start;
  }

  hit(b: Ball, kind: Effect, pad?: number, x = b.x, y = b.y) {
    this.hits.push({ kind, at: this.at, x, y, index: b.index, pad });
  }

  splash(b: Ball) {
    this.hit(b, 'splash');
    b.wet = true;
    b.vx = b.vy = b.air = 0;
  }

  rebound(b: Ball, x: number, y: number, min: number, pad?: number) {
    const dx = b.x - x, dy = b.y - y, dist = Math.hypot(dx, dy);
    if (dist >= min || dist < 0.0001) return;
    const nx = dx / dist, ny = dy / dist;
    b.x = x + nx * (min + 0.05);
    b.y = y + ny * (min + 0.05);
    const v = nx * b.vx + ny * b.vy;
    if (v >= 0) return;
    const kick = pad !== undefined ? Math.min(1120, -v * 1.05 + 85) : -v * 0.81;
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
        if (b.x < Math.min(x, a) - 26 || b.x > Math.max(x, a) + 26) continue;
        if (x === a && this.course.spans?.some(s => x === s.left || x === s.right)) continue;
        this.segment(b, x, y, a, d, radius + 4);
      }
    }
  }

  mechanism(b: Ball) {
    switch (this.course.mechanism) {
      case 'lock':
        if (!b.mask && Math.hypot(b.x - 690, b.y - 416) < 72) {
          b.mask = 1;
          this.hit(b, 'gate', undefined, 690, 416);
        }
        if (!b.mask) this.segment(b, 1132, 214, 1132, 390, radius + 14);
        break;
      case 'bank': {
        const vy = b.vy;
        this.segment(b, 747, 197, 1080, 197, radius + 16);
        if (vy < -48 && b.vy > 0) {
          b.vx *= 1.11;
          b.vy *= 1.02;
          this.hit(b, 'bank');
        }
        break;
      }
      case 'glass':
        panes.forEach(([x, y, z], i) => {
          if ((b.mask & (1 << i)) || Math.hypot(x - b.x, b.y - clamp(b.y, y, z)) > radius + 14) return;
          const vx = b.vx;
          if (Math.abs(vx) < 470) {
            this.segment(b, x, y, x, z, radius + 14);
            if (vx * b.vx < 0) this.hit(b, 'weak');
          } else {
            b.mask |= 1 << i;
            b.vx *= 0.87;
            this.hit(b, i ? 'glass2' : 'glass1');
          }
        });
    }
  }

  elements(b: Ball) {
    const { x, y, vx, vy } = b;
    const course = this.course;
    if (course.sky && !b.sky) {
      const [u, v, a, d, minimum] = course.sky;
      const dx = u - course.tee.x, dy = v - course.tee.y, len = Math.hypot(dx, dy);
      const approach = Math.hypot(vx, vy) || 1;
      const nx = this.hole === 17 ? vx / approach : dx / len;
      const ny = this.hole === 17 ? vy / approach : dy / len;
      const along = (x - u) * nx + (y - v) * ny, off = (y - v) * nx - (x - u) * ny;
      const forward = vx * nx + vy * ny;
      if (forward > minimum && along >= 0 && along < 17 && Math.abs(off) < (this.hole === 7 ? 43 : 51)
        && (this.hole !== 17 || vx > 0)) {
        const lateral = vy * nx - vx * ny;
        const ideal = this.hole === 17 ? 857 : Math.sqrt(Math.max(0, speed ** 2 - 2 * drag * len));
        const range = Math.hypot(a - u, d - v), runout = Math.min(155, range * 0.23);
        const target = Math.atan2(d - v, a - u) + off * 0.00168 + Math.atan2(lateral, forward) * 0.32;
        const reach = range - runout + clamp((forward - ideal) * 0.57, -118, 82);
        b.airTime = b.air = 0.42 + reach / 1575;
        b.sky = true;
        b.x = u;
        b.y = v;
        const airborne = reach / b.airTime + 9 * b.airTime;
        b.vx = airborne * Math.cos(target);
        b.vy = airborne * Math.sin(target);
        b.landing = Math.sqrt(2 * drag * runout) * clamp(1 + (forward - ideal) * 0.001, 0.76, 1.05);
        this.hit(b, 'sky');
        return;
      }
    }
    for (const [u, v, a] of course.tnt ?? []) {
      const velocity = Math.hypot(vx, vy);
      if (b.detonated === u || Math.hypot(x - u, y - v) > 60 || velocity < 35) continue;
      const miss = ((y - v) * vx - (x - u) * vy) / velocity;
      const heading = a + clamp(miss * 0.0053, -0.32, 0.32);
      b.detonated = u;
      b.x = u;
      b.y = v;
      const kick = clamp(velocity * 0.36 + 827, 855, 1240);
      b.vx = kick * Math.cos(heading);
      b.vy = kick * Math.sin(heading);
      this.hit(b, 'bang');
    }
    for (const f of course.flow ?? []) {
      if (b.current === f[0] || !inside(b, f) || Math.hypot(vx, vy) < 24) continue;
      b.current = f[0];
      b.vx = 0.79 * vx + 397 * Math.cos(f[4]);
      b.vy = 0.79 * vy + 397 * Math.sin(f[4]);
      this.hit(b, 'river');
    }
    const weak = course.thin?.find(f => inside(b, f));
    if (weak && !b.missed) {
      b.cracking = (b.thinAt === weak[0] ? b.cracking : 0) + dt;
      b.thinAt = weak[0];
      if (b.cracking === dt) this.hit(b, 'stress', undefined, weak[0], weak[1]);
      if (b.cracking > 0.46 || Math.hypot(b.vx, b.vy) < 6) {
        this.hit(b, 'crack', undefined, weak[0], weak[1]);
        this.splash(b);
        b.broke = true;
      }
    } else {
      b.cracking = b.thinAt = 0;
    }
  }

  terrain(b: Ball, prev: number) {
    const { course, time } = this;
    const { x, y } = b;
    if (!b.air) {
      this.mechanism(b);
      this.elements(b);
    }
    if (b.wet) return;
    if (course.boost && !b.boosted && !b.air && prev < course.boost[0] && x >= course.boost[0]
      && Math.abs(y - course.boost[1]) < 45 && b.vx > 160) {
      b.boosted = true;
      const shot = Math.atan2(b.vy, b.vx);
      b.vx = 1195 * Math.cos(shot);
      b.vy = 1195 * Math.sin(shot);
      this.hit(b, 'boost');
    }
    for (const s of course.spans ?? []) {
      if (!s.jump || b.air || b.jumped === s.left || b.vx <= 0 || x < s.left - 83
        || x >= s.left || Math.abs(y - s.jump) > 51) continue;
      b.jumped = s.left;
      b.air = b.airTime = 0.6 + Math.max(0, s.right - s.left - 320) / 850;
      b.vx = clamp(b.vx * 0.94 + 202, 345, 1030);
      b.vy = clamp(((s.kind === 'whale' ? 365 : s.jump) - y) * 1.48 + b.vy * 0.24, -185, 144);
      this.hit(b, s.kind === 'whale' ? 'whale' : 'jump');
    }
    if (b.air) {
      b.air = Math.max(0, b.air - dt);
      if (b.air) return;
      if (!playable(course, b, time)) return this.splash(b);
      if (b.landing) {
        const k = b.landing / (Math.hypot(b.vx, b.vy) || 1);
        b.vx *= k;
        b.vy *= k;
        b.landing = 0;
      }
      this.hit(b, 'land');
    }
    const span = crossingAt(course, x);
    if (span?.kind === 'bridge') {
      if (Math.abs(y - span.y) > 81) return this.splash(b);
      b.y = span.y + clamp(y - span.y, -53, 53);
      if (y !== b.y) b.vy = -Math.sign(y - b.y) * Math.abs(b.vy) * 0.78;
    } else if (span?.kind === 'ferry') {
      const deck = deckY(span, time);
      if (crossingAt(course, prev) === span) b.y += deck - deckY(span, time - dt);
      if (Math.abs(b.y - deck) > 69) return this.splash(b);
      if (Math.abs(b.y - deck) > 49) {
        b.y = deck + Math.sign(b.y - deck) * 49;
        b.vy *= -0.75;
      }
    } else if (span) return this.splash(b);

    for (const [u, v, a, d, angle] of course.pipes ?? []) {
      if (b.pipe === u || Math.hypot(x - u, y - v) >= 52) continue;
      const velocity = Math.hypot(b.vx, b.vy);
      const offset = clamp(((y - v) * b.vx - (x - u) * b.vy) / (52 * (velocity || 1)), -1, 1);
      const kick = clamp((0.65 * velocity + 151) * (1 - 0.24 * Math.abs(offset)), 370, 844);
      b.x = a;
      b.y = d;
      b.pipe = u;
      b.vx = kick * Math.cos(angle + 0.24 * offset);
      b.vy = kick * Math.sin(angle + 0.24 * offset);
      this.hit(b, 'pipe', undefined, u, v);
      return;
    }
    this.obstacles(b);
  }

  obstacles(b: Ball) {
    const { course, time } = this;
    const { x, y } = b;
    if (course.mill && Math.hypot(x - 681, y - 48) < 223) {
      for (let j = 0; j < 4; j++) {
        const angle = Math.PI * 0.5 * j + time * 0.95, dx = Math.sin(angle), dy = -Math.cos(angle);
        const len = clamp((x - 681) * dx + (y - 48) * dy, 49, 185);
        this.segment(b, 681 + dx * 49, 48 + dy * 49, 681 + dx * 185, 48 + dy * 185,
          radius + 16, -dy * len * 0.95, dx * len * 0.95);
      }
    }
    if (course.crab) {
      const [u, v, amp] = course.crab, center = v + amp * Math.sin(time * 1.48);
      this.segment(b, u - 25, center, u + 25, center, radius + 49, 0, amp * 1.48 * Math.cos(time * 1.48));
    }
    for (const [u, v, r] of course.pots ?? []) this.rebound(b, u, v, radius + r);
    for (const [u, v, rx, ry] of course.isles ?? []) {
      const a = rx + radius, h = ry + radius, dx = b.x - u, dy = b.y - v, d = Math.hypot(dx / a, dy / h);
      if (d >= 1) continue;
      const nx = dx / (a * a), ny = dy / (h * h), n = Math.hypot(nx, ny) || 1;
      b.x = u + (d ? dx / d : 0);
      b.y = v + (d ? dy / d : h);
      this.rebound(b, b.x - (d ? nx / n : 0) * (radius - 1), b.y - (d ? ny / n : 1) * (radius - 1), radius);
    }
    for (const spec of course.actors ?? []) {
      if (Math.abs(x - spec[1]) > 115) continue;
      const ob = actorAt(spec, time), train = ob.kind === 'train', off = train ? 27 : 0;
      const r = train ? 46 : ob.kind === 'float' ? 32 : ob.kind === 'penguin' ? 39 : 47;
      this.segment(b, ob.x, ob.y - off, ob.x, ob.y + off, radius + r, 0, ob.vy);
    }
    for (const [gx, gy, r, rate] of course.gates ?? []) {
      if (Math.hypot(x - gx, y - gy) > r + 48) continue;
      const dx = Math.cos(rate * time), dy = Math.sin(rate * time);
      const l = clamp((x - gx) * dx + (y - gy) * dy, -r, r);
      this.segment(b, gx - dx * r, gy - dy * r, gx + dx * r, gy + dy * r, radius + 19, -dy * l * rate, dx * l * rate);
    }
  }

  step(b: Ball) {
    if (b.done || b.wet) return;
    const prev = b.x, v = Math.hypot(b.vx, b.vy);
    if (v > 0) {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      const ice = !!this.course.ice?.some(p => inside(b, p));
      const sand = !!this.course.sand?.some(p => inside(b, p));
      const friction = b.air ? 18 : b.thinAt ? drag * 0.37 : ice ? drag * 0.23
        : sand ? drag * 2.9 : crossingAt(this.course, b.x) ? drag * 0.72 : drag;
      if (v > 220 && ((ice && !b.ice) || (sand && !b.sand))) this.hit(b, ice ? 'ice' : 'sand');
      b.ice = ice;
      b.sand = sand;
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

export function guide(hole: number, seat: Seat, time: number) {
  const b = launch({ ...seat, power: seat.power || 0.64 }, 0);
  const world = new World(hole, 0, time);
  const [x, y] = world.course.cup;
  const reach = Math.hypot(b.x - x, b.y - y) < 380 ? 385 : seat.power ? clamp(300 + seat.power * 537, 280, 837) : 337;
  const points = [];
  let distance = 0;
  for (let j = 0; j < 224 && distance < reach; j++) {
    const { x, y } = b;
    world.time += dt;
    world.step(b);
    if (b.wet || b.pipe || b.detonated || b.air) break;
    distance += Math.hypot(b.x - x, b.y - y);
    if (b.done || (!b.vx && !b.vy)) return { points, stop: { x: b.x, y: b.y, done: b.done } };
    if (distance >= 52 + points.length * 25) {
      points.push({ x: b.x, y: b.y, angle: Math.atan2(b.vy, b.vx) });
    }
  }
  return { points };
}

export function simulate(state: State, capture = false) {
  const { seats, turn, active } = state;
  const seat = seats[active]!;
  const world = new World(holeIndex(state), turn, seat.elapsed);
  const balls = seats.map(launch);
  const b = balls[active]!;
  const frames: Frame[] = [];
  const save = () => frames.push({ at: world.at, time: world.time, balls: balls.map(snapshot) });
  if (capture) save();
  for (let i = 1; i <= 648; i++) {
    world.time += dt;
    world.at += 1000 * dt / (world.at - world.slow < 900 ? 0.43 : 1);
    world.step(b);
    const stop = b.done || b.wet || (!b.air && Math.hypot(b.vx, b.vy) < 5);
    if (capture && (stop || i % 2 === 0)) save();
    if (stop) break;
  }
  if (!b.done && !b.wet) {
    const weak = world.course.thin?.find(p => inside(b, p));
    if (weak) {
      b.broke = true;
      world.hit(b, 'crack', undefined, weak[0], weak[1]);
    }
    if (weak || b.air || !playable(world.course, b, world.time)) world.splash(b);
    if (capture && b.wet) save();
  }
  const landing = {
    x: b.wet ? seat.x : b.x, y: b.wet ? riding(world.hole, seat, seat.elapsed, world.time) : b.y,
    elapsed: world.time, mask: b.mask, wet: b.wet, broke: b.broke, sunk: b.done ? turn : 0,
  };
  const cues: Cue[] = [];
  for (const hit of world.hits) {
    const kind = hit.kind === 'whale' ? 'jump' : hit.kind;
    if (kind === 'wall' || kind === 'stress' || kind === 'sink' || kind === 'close'
      || kind === 'splash' || kind === 'pad' || kind === 'land' || cues.length >= 12) continue;
    if (!cues.some(c => c.kind === kind && hit.at - c.at < 280)) cues.push({ kind, at: Math.round(hit.at) });
  }
  const flightMs = Math.ceil(Math.max(world.at, ...world.hits.map(h =>
    h.at + (h.kind === 'splash' ? 450 : h.kind === 'sink' ? 370 : 0))));
  return { frames, cues, hits: world.hits, flightMs, landing };
}
