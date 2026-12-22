import { bearing, clamp, courses, holeIndex, width } from './course';
import type { Frame } from './physics';
import { duration, nextPlayer, results, type State } from './state';

export type Camera = { x: number; y: number; scale: number };
export const initial: Camera = { x: width / 2, y: 470, scale: 1440 / width };

export function overview(s: State, reduced: boolean, at: number) {
  return s.wide || reduced || results(s) || (s.practice && !s.serial && s.phase === 'aim' && at < 1180);
}

export function follow(cam: Camera, s: State, frame: Frame, delta: number, close: boolean, reduced: boolean, kick: number) {
  if (reduced) return initial;
  const course = courses[holeIndex(s)]!;
  const [cx, cy] = course.cup;
  const b = frame.balls[s.active]!;
  const near = Math.hypot(cx - b.x, cy - b.y) < 643;
  const tee = b.x === course.tee.x && b.y === course.tee.y;
  const moving = s.phase === 'roll';
  const fixed = overview(s, reduced, frame.at);
  const turn = s.phase === 'aim' && s.serial ? Math.max(0, 1 - frame.at / 625) : 0;
  const next = s.phase === 'stop' && !s.practice ? s.seats[nextPlayer(s)] : undefined;
  const blend = next ? clamp((frame.at / duration(s) - 0.42) / 0.58, 0, 1) : 0;
  const pan = blend * blend * (3 - 2 * blend);
  const gap = next ? next.x - b.x : 0;
  const target = fixed ? initial.scale : (b.air ? 0.74 : near ? 1.06 : tee ? 0.79 : 0.91)
    + (close ? 0.14 : 0) - 0.18 * turn;
  const ease = 1 - Math.exp(-delta * (moving ? 7 : 5.7));
  const wide = Math.max(initial.scale, Math.min(target, 1360 / (Math.abs(gap) + 770)));
  const scale = cam.scale + (target + (wide - target) * pan - cam.scale) * ease;
  const half = 720 / scale;
  const lead = moving ? clamp(b.vx * 0.28, -249, 249) : near ? (cx - b.x) / 2
    : Math.sign(Math.cos(bearing(course, b.x, b.y))) * 354;
  const x = fixed ? width / 2 : clamp(b.x + lead * (1 - pan) + gap * 0.5 * pan, half, width - half);
  const y = fixed ? 470 : !moving && tee ? 414 : (near ? (cy + b.y) / 2 : b.y) + 52 - (b.air ? 55 : 0);
  return {
    x: clamp(cam.x + (x - cam.x) * ease + Math.sin(frame.at * 0.143) * kick, half, width - half),
    y: clamp(cam.y + (y - cam.y) * ease + Math.cos(frame.at * 0.161) * kick * 0.43, 397 / scale - 417, 1229 - 413 / scale),
    scale,
  };
}
