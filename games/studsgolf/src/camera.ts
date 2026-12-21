import { clamp, courses, width } from './course';
import type { Frame } from './physics';
import type { State } from './state';

export type Camera = { x: number; y: number; scale: number; focus: number };
export const initial: Camera = { x: 720, y: 394, scale: 1, focus: 0 };

export function follow(cam: Camera, s: State, frame: Frame, delta: number, close: boolean, reduced: boolean) {
  const moving = s.phase === 'roll';
  const [cupX, cupY] = courses[s.round]!.cup;
  const live = frame.balls.filter(b => !b.done);
  const xs = live.map(b => b.x);
  if (!xs.length || Math.max(...xs) > width - 1040) xs.push(cupX);
  const first = Math.min(...xs), last = Math.max(...xs), range = last - first;
  const wide = s.wide || reduced;
  let center = (first + last) / 2 + clamp(228 - range * 0.062, 75, 223);
  if (moving) center += Math.min(120, Math.max(0, ...live.map(b => b.vx)) * 0.143);
  const z = wide ? 1440 / width : clamp(1440 / (range + (moving ? 655 : 557)), 1440 / width, 1);
  const target = clamp(center, 720 / z, width - 720 / z);
  const ease = reduced ? 1 : 1 - Math.exp(-delta * (moving ? 8.8 : 6.7));
  const focus = wide ? 0 : cam.focus + ((close ? 1 : 0) - cam.focus) * ease;
  const scale = cam.scale + (z + focus * (1.12 - z) - cam.scale) * ease;
  const x = cam.x + (target * (1 - focus) + cupX * focus - cam.x) * ease;
  return { scale, x: clamp(x, 720 / scale, width - 720 / scale), y: 394 + (cupY - 394) * focus, focus };
}
