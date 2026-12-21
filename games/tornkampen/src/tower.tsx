import { View } from 'react-native';

import { cars, floors } from './floors';
import { base, center, clamp, ease, lean, mix, perfectZone, type Position } from './motion';
import type { Scene } from './scene';
import { callout, roundMs, stackAt, type Drop, type State } from './state';
import { hues, ink, Label } from './theme';

const { abs, sin, cos, min, max } = Math;

function beam(scene: Scene, i: number, j: number, x: number, y: number, width: number, angle = 0, height = 57) {
  const size = width < 122 ? 0 : width < 169 ? 1 : 2;
  scene.art(floors[i]![size]![j % 3], x, y + height / 2, width + 8, height * 64 / 57, angle);
}

function cable(scene: Scene, x: number, y: number, dx: number, dy: number) {
  scene.rect(ink.navy, x + dx / 2, y + dy / 2, 5, Math.hypot(dx, dy), -Math.atan2(dx, dy));
}

function hoist(scene: Scene, i: number, j: number, width: number, pos: Position, lift: number) {
  const { x, rail, tilt } = pos;
  const hook = mix(x, rail, 0.49);
  const y = 207 - lift;
  for (const side of [-1, 1]) {
    cable(scene, rail + side * 9, 99 - lift, hook - rail, 52);
    cable(scene, hook, y - 54, x - hook + 28 * sin(tilt) + side * width * 0.4 * cos(tilt), 52 + side * width * 0.4 * sin(tilt));
  }
  scene.art(cars[i], rail, 104 - lift, 80, 34);
  scene.art(require('../assets/hook.png'), hook, y - 59, 54, 38, tilt);
  beam(scene, i, j, x, y, width, tilt);
}

function burst(scene: Scene, d: Drop, i: number, age: number) {
  const t = age / 1000;
  const side = Math.sign(d.dx) || 1;
  const count = d.missed ? 24 : d.bonus ? 23 : d.perfect ? 13 : 5;
  if (d.missed) [d, ...d.rubble.slice().reverse()].forEach((b, j) => {
    beam(scene, i, d.previousCount - j, b.x + side * ((3 - j) * 10 + (155 - j * 24) * t),
      d.y + (j - 1) * 57 - (172 + j * 20) * t + 525 * t * t, b.width, side * (0.43 - j * 0.07 + (2.5 + j * 0.75) * t));
  });
  for (let j = 0; j < count; j++) {
    const smoke = d.missed && j % 2 === 0;
    const angle = j * 2.39;
    const x = d.x + (smoke ? 94 : 139) * cos(angle) * t;
    const y = d.y + (d.missed ? 21 : -27) - (109 + j * 41 % 239) * t + (smoke ? 182 : 525) * t * t;
    const opacity = clamp((0.45 + j % 6 * 0.05 - t) * 6);
    if (!opacity) continue;
    const size = smoke ? 38 : d.missed ? 14 : 12 + j % 6 * 2;
    const spin = angle * (1 + t * 0.42);
    if (!d.missed) scene.art(require('../assets/star.png'), x, y, size, size, spin, opacity);
    else scene.rect(smoke ? ink.cream : hues[i]!, x, y, size, size, spin, opacity * (smoke ? 0.55 : 1), smoke ? 19 : 2);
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
  const ready = d?.ready ?? 0;
  const theta = lean(p, i, h, at) * (1 - zoom);
  const mark = top.x + min(5, h) * 57 * theta;
  const aligned = abs(pos.x - mark) <= perfectZone(s, top.width);
  const free = at >= ready && at < roundMs;
  const falling = d && at >= d.at && at < d.hit;
  const breaking = d && d.missed && at >= d.hit && at < d.resolved;
  const slip = breaking && !reduced ? Math.sign(d.dx) * ease((at - d.hit) / 560) : 0;
  const note = d && at < roundMs + s.settleMs ? callout(d, at) : '';
  const end = breaking ? d.resolved : ready;
  const fade = clamp((end - at) / 166);
  const progress = d ? clamp((at - (breaking ? d.hit : d.resolved)) / (breaking ? 560 : d.ready - d.resolved)) : 0;
  const y = mix(roof, 646 - h * scale, zoom);
  const step = mix(57, scale, zoom);
  const width = mix(1, 0.76, zoom);
  const ground = y + h * step;
  const depth = min(5, h);
  const visible = min(h, Math.ceil((681 - y) / step));
  const cap = aligned ? ink.mint : ink.cream;

  if (ground < 681) scene.art(require('../assets/foundation.png'), x, ground + 27, base(n) * 1.27, 64);
  for (let row = visible - 1; row >= 0; row--) {
    const b = stack[h - 1 - row]!;
    const offset = breaking ? max(0, d.rubble.length - row) : 0;
    const bx = mix(x, b.x, width) + max(0, depth - row) * 57 * theta + slip * 12 * offset;
    const by = y + row * step;
    beam(scene, i, h - 1 - row, bx, by, b.width * width, theta * clamp(depth - row) + (offset ? slip * 0.2 : 0), step + 0.6);
    if (offset) scene.art(require('../assets/crack.png'), bx + slip * b.width * 0.12, by + 28, 32, 56);
  }
  if (free) {
    scene.art(require('../assets/guide.png'), pos.x, (259 + y - 25) / 2, 4, y - 284);
    scene.art(aligned ? require('../assets/pointer-go.png') : require('../assets/pointer.png'), pos.x, y - 21, 22, 18);
    scene.rect(ink.navy, mark, y - 2, top.width * 1.04 + 5, 14, theta);
    scene.rect(cap, mark, y - 2, top.width * 1.04, 8, theta);
    for (const side of [-1, 1]) {
      const px = mark + side * top.width / 2;
      const py = y - 8 + side * top.width / 2 * sin(theta);
      scene.rect(ink.navy, px, py, 15, 23, theta, 1, 3);
      scene.rect(aligned ? ink.mint : ink.gold, px, py, 9, 17, theta);
    }
  }
  if (d && (falling || breaking)) {
    const fy = breaking ? y - 57 + abs(slip) * 11 : mix(207, y - 57, clamp((at - d.at) / (d.hit - d.at)) ** 2);
    beam(scene, i, h, d.x + slip * 18, fy, d.width, breaking ? slip * 0.38 : d.tilt * (1 - ease((at - d.at) / 160)));
  }
  if (at < roundMs && (free || (!reduced && ready - at < 200))) hoist(scene, i, h, top.width, pos, max(0, ready - at) * 0.52);
  if (d && at >= d.resolved && at < d.ready && !reduced) burst(scene, d, i, at - d.resolved);
  if (!note || !d) return null;
  return <View key={i} style={{ position: 'absolute', left: x - 112, width: 224, alignItems: 'center',
      top: y - (breaking ? 128 : 73) - (reduced ? 0 : progress * 19), opacity: fade,
      transform: [{ scale: reduced ? 1 : 1 + 0.08 * sin(progress * Math.PI) }] }}>
      <Label size={32} color={d.missed ? ink.salmon : d.perfect ? ink.gold : ink.cream}
        style={{ backgroundColor: ink.navy, paddingHorizontal: 19, lineHeight: 55, borderRadius: 12, overflow: 'hidden' }}>{note}</Label>
    </View>;
}
