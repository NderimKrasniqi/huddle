import { clamp, courses, holeIndex, width } from './course';
import type { Frame } from './physics';
import type { State } from './state';

export type Camera = { x: number; y: number; scale: number; focus: number };
export const initial: Camera = { x: width / 2, y: 438, scale: 1440 / width, focus: 0 };

export function overview(s: State, reduced: boolean) {
  return s.wide || (reduced && s.phase !== 'aim');
}

export function follow(cam: Camera, s: State, frame: Frame, delta: number, close: boolean, reduced: boolean, kick: number) {
  if (reduced && overview(s, reduced)) return initial;
  const moving = s.phase === 'roll';
  const { cup: [cx, cy], aim, tee } = courses[holeIndex(s)]!;
  const live = frame.balls.filter(b => !b.done);
  const front = live[0] ?? { x: cx, y: cy, vx: 0 };
  const xs = live.map(b => b.x), ys = live.map(b => b.y);
  const near = Math.hypot(cx - front.x, cy - front.y) < 562;
  if (near) { xs.push(cx); ys.push(cy); }
  const first = Math.min(...xs), last = Math.max(...xs), range = last - first;
  const high = Math.min(...ys), low = Math.max(...ys);
  const flying = live.some(b => b.air && b.sky);
  let lead = near ? 0 : clamp((cx - front.x) * 0.22, -211, 211);
  if (!moving && s.turn === 1) lead = Math.sign(aim[0] - tee.x) * 211;
  if (moving) lead = clamp(front.vx * 0.33, -264, 264);
  const center = s.wide ? width / 2 : (first + last) / 2 + lead * clamp(1 - range / 1370, 0.12, 1);
  const z = s.wide ? initial.scale : clamp(Math.min(1440 / (range + (moving ? 655 : 557)),
    518 / (low - high + 337)), initial.scale, flying ? 0.73 : 1);
  const ease = reduced ? 1 : 1 - Math.exp(-delta * (moving ? 8.8 : 6.7));
  const focus = s.wide ? 0 : cam.focus + ((close ? 1 : 0) - cam.focus) * ease;
  const scale = cam.scale + (z + focus * (1.12 - z) + kick * 0.008 - cam.scale) * ease;
  const half = 720 / scale;
  const target = clamp(center * (1 - focus) + cx * focus, half, width - half);
  const x = cam.x + (target - cam.x) * ease + Math.sin(frame.time * 143) * kick;
  const idealY = s.wide ? 438 : (low + high) * 0.5 + 22 - (flying ? 65 : 0);
  const y = cam.y + (idealY * (1 - focus) + cy * focus - cam.y) * ease + Math.cos(frame.time * 161) * kick * 0.43;
  return { scale, x: clamp(x, half, width - half), y: clamp(y, 397 / scale - 418, 1228 - 413 / scale), focus };
}
