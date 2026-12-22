import { View } from 'react-native';

import { cars, floors } from './floors';
import { base, bend, center, clamp, deck, ease, hookY, mix, predict, storey, tolerance, type Position } from './motion';
import type { Scene } from './scene';
import { callout, duration, results, stackAt, type Drop, type State } from './state';
import { hues, ink, Label } from './theme';

const { abs, sin, cos, min, max } = Math;

function beam(scene: Scene, i: number, j: number, x: number, y: number, width: number,
  angle = 0, height = storey, alpha = 1) {
  const size = width < 88 ? 0 : width < 122 ? 1 : 2;
  scene.art(floors[i]![size]![j % 3], x, y, width + height * 0.14, height * 64 / 57, angle, alpha);
}

function cable(scene: Scene, x: number, y: number, dx: number, dy: number, alpha: number) {
  scene.rect(ink.low, x + dx / 2, y + dy / 2, 4.4, Math.hypot(dx, dy), -Math.atan2(dx, dy), alpha);
}

function hoist(scene: Scene, i: number, j: number, w: number, pos: Position, lift: number, held: boolean, alpha: number) {
  const { rail, tilt } = pos;
  const x = mix(pos.x, rail, lift);
  const y = mix(pos.y - 33, hookY + 24, lift);
  for (const side of [-1, 1]) {
    cable(scene, rail + side * 6, hookY, x - rail - side, y - hookY, alpha);
    if (held && lift < 1) cable(scene, x, y - 2, side * w * 0.36 * cos(tilt) + 20 * sin(tilt),
      14 + side * w * 0.36 * sin(tilt), alpha * (1 - lift));
  }
  scene.art(cars[i], rail, 106, 76, 33, 0, alpha);
  scene.art(require('../assets/hook.png'), x, y - 11, 42, 28, -pos.angle * (1 - lift), alpha);
  if (held) beam(scene, i, j, x, y + 33, w, tilt, storey, (1 - lift) * alpha);
}

function burst(scene: Scene, d: Drop, i: number, age: number) {
  const t = age / 1000;
  const side = Math.sign(d.dx) || 1;
  if (d.missed) {
    beam(scene, i, d.previousCount, d.landing + side * t * 185, d.y - 21 - 135 * t + 795 * t * t,
      d.width, side * min(t * 4.8, 2.38), storey, clamp((0.72 - t) * 6));
    const a = (age - 210) / 1000;
    if (a >= 0) d.rubble.forEach((b, j) => {
      const row = d.rubble.length - j;
      beam(scene, i, d.previousCount - row, b.x + side * (190 - j * 39) * a,
        d.y + (row - 0.5) * storey - (152 + j * 41) * a + 945 * a * a,
        b.width, side * (2.5 + j * 0.75) * a, storey, clamp((0.55 - a) * 8));
    });
  }
  const count = d.missed || d.bonus ? 16 : d.perfect ? 11 : 4;
  for (let j = 0; j < count; j++) {
    const angle = j * 2.39;
    const x = d.landing + 138 * cos(angle) * t;
    const y = d.y - (109 + j * 41 % 239) * t + 525 * t * t;
    const opacity = clamp((0.45 + j % 6 * 0.05 - t) * 6);
    if (!opacity) continue;
    const size = d.missed ? 12 : 12 + j % 6 * 2;
    if (!d.missed) scene.art(require('../assets/star.png'), x, y, size, size, angle + t * 5, opacity);
    else scene.rect(j % 2 ? ink.cream : hues[i]!, x, y, size, size * 0.6, angle + t * 9, opacity, 2);
  }
}

export function paintTower(scene: Scene, s: State, i: number, at: number, pos: Position, roof: number,
  zoom: number, scale: number, reduced: boolean) {
  const p = s.seats[i]!;
  const n = s.seats.length;
  const x = center(i, n);
  const stack = stackAt(p, at);
  const h = stack.length;
  const top = stack[h - 1]!;
  const d = p.last;
  const falling = d && at < d.hit;
  const measuring = s.phase === 'measure' || results(s);
  const scan = s.phase === 'measure' ? at - s.offset : 0;
  const reset = s.phase === 'ready' ? ease(1 - (duration(s) - at + s.offset) / 550) : 0;
  const sway = reduced ? 0 : bend(p, at) * (1 - zoom);
  const age = d ? at - d.hit : 0;
  const hit = d && !d.missed && !reduced ? clamp(1 - age / 340) : 0;
  const compress = sin(hit * Math.PI) * hit * 0.081;
  const total = h + p.total / 3;
  const y = mix(mix(roof, deck - 4 * storey, reset), deck - total * scale, zoom);
  const step = mix(storey, scale, zoom) * (1 - compress);
  const width = mix(1, max(0.55, scale / storey), zoom);
  const visible = max(1, Math.ceil((deck - y) / step));
  const stride = Math.ceil(visible / 62);
  for (let row = 0; row < visible; row += stride) {
    const b = stack[max(0, h - 1 - row)]!;
    const bx = mix(x, b.x, width * (1 - reset)) + sway * clamp(1 - row / 6);
    const by = y + (row + stride / 2) * step;
    const w = mix(b.width, base(n), reset) * width;
    if (!row && d?.bonus && !reduced && age >= 0 && age < 740) {
      scene.rect(ink.cream, bx, by, w + 10, step + 10, 0, 1 - age / 740, 5);
    }
    beam(scene, i, max(0, h - 1 - row), bx, by, w, 0, stride * step + 0.6);
  }
  const mark = mix(x, top.x, width * (1 - reset)) + sway;
  scene.rect(ink.low, mark, y, top.width * width + 10, 9, 0, 1 - zoom);
  scene.rect(hues[i]!, mark, y - 1, top.width * width + 4, 4, 0, 1 - zoom);
  if (d && falling) {
    const t = clamp((at - d.at) / (d.hit - d.at));
    beam(scene, i, h, mix(d.x, d.landing, t), mix(d.fromY, d.y - storey / 2, t * t), d.width, d.tilt * (1 - t));
  }
  if (d && age >= 0 && age < 780 && !reduced) burst(scene, d, i, age);
  const retract = results(s) || (measuring && reduced) ? 1 : ease(scan / 500);
  if (retract < 1) {
    const lift = d && falling ? ease((at - d.at) / 240) : ease(((d?.ready ?? 0) - at) / 430);
    if (s.phase === 'practice' && !p.ready && !lift && !falling) {
      const { landing } = predict(pos, y, n);
      const aligned = abs(landing - mark) <= tolerance[s.pace] * top.width;
      const dy = y - pos.y - 49;
      scene.art(require('../assets/guide.png'), (pos.x + landing) / 2, pos.y + 25 + dy / 2,
        4, Math.hypot(landing - pos.x, dy), -Math.atan2(landing - pos.x, dy));
      scene.art(aligned ? require('../assets/pointer-go.png') : require('../assets/pointer.png'), landing, y - 18, 24, 18);
    }
    hoist(scene, i, h, top.width, pos, max(lift, retract), !falling, 1 - retract);
  }
  const note = d && !measuring && !p.ready ? callout(d, at) : '';
  if (!note || !d) return null;
  return <View key={i} style={{ position: 'absolute', left: x - 112, width: 224, alignItems: 'center',
    top: y - 75 - (reduced ? 0 : age / 40), opacity: clamp((720 - age) / 166),
    transform: [{ scale: reduced ? 1 : 0.91 + 0.09 * ease(age / 100) }] }}>
    <Label size={32} color={d.missed ? ink.salmon : d.perfect ? ink.gold : ink.cream}
      style={{ backgroundColor: ink.low, paddingHorizontal: 19, lineHeight: 54, borderRadius: 10, overflow: 'hidden' }}>{note}</Label>
  </View>;
}
