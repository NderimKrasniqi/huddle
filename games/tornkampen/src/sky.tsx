import { ease } from './motion';
import type { Scene } from './scene';

const { sin } = Math;

const clouds = [
  [92, 319, 0.86, 6], [489, 213, 0.45, 4], [995, 178, 0.32, 5], [1204, 332, 0.72, 8],
  [780, 392, 0.43, 4], [1411, 225, 0.63, 7], [289, 441, 0.74, 2],
] as const;

export function sky(scene: Scene, elapsed: number, clock: number, tallest: number, reduced: boolean) {
  const t = reduced ? 0 : clock / 1000;
  const seconds = elapsed / 1000;
  const night = ease((seconds - 7) / 32);
  const day = 1 - night;
  const lift = reduced ? 0 : ease((tallest - 4) / 18);
  const y = lift * 122;
  scene.art(require('../assets/day.jpg'), 720, 405, 1440, 810);
  scene.art(require('../assets/night.jpg'), 720, 405, 1440, 810, 0, night);
  scene.art(require('../assets/sun.png'), 1069, 370 + night * 234, 300, 300, 0, day);
  for (const [x, cy, size, speed] of clouds) {
    scene.art(require('../assets/cloud.png'), (x + t * speed + 160) % 1760 - 160, cy + lift * 75, 302 * size, 160 * size, 0, 0.91 * day);
  }
  scene.art(require('../assets/balloon-0.png'), 347 + t * 3 % 1400, 315 + sin(t) * 7 + lift * 40, 68, 90, 0.052 * sin(t * 1.3), day);
  for (let j = 0; j < 5; j++) {
    scene.art(require('../assets/bird.png'), (666 + j * 29 + t * 13) % 1500,
      284 + lift * 28 + Math.abs(2 - j) * 13, 23, 10 + 7 * sin(3.3 * t + 0.82 * j), 0, day);
  }
  if (seconds > 4 && seconds < 30 && !reduced) {
    scene.art(require('../assets/plane.png'), (seconds - 4) * 71 - 168, 297 - seconds * 4, 207, 63);
  }
  scene.art(require('../assets/satellite.png'), 1162 - 5 * t % 1360, 276 + 12 * sin(t * 0.4), 108, 91,
    -0.23 + 0.085 * sin(t), ease((night - 0.58) / 0.4));
  if (seconds > 35 && seconds < 45 && !reduced) {
    const glow = ease((seconds - 35) / 1.5) * ease((45 - seconds) / 0.9);
    for (const side of [-1, 1]) {
      const angle = side * (0.53 + 0.24 * sin(t * 0.86));
      const x = 720 - side * 492 + 270 * sin(angle);
      scene.rect('#FFCD2D', x, 360 + y, 93, 920, angle, glow * 0.06);
      scene.rect('#FFF9DC', x, 360 + y, 55, 920, angle, glow * 0.08);
    }
  }
  scene.art(require('../assets/harbor.png'), 720, 570 + y, 1440, 480);
  scene.art(require('../assets/dusk.png'), 720, 545 + y, 1440, 400, 0, night * 0.48);
  if (y < 69) scene.art(require('../assets/boat.png'), 460 + 7 * t % 1060, 617 + y + sin(t * 1.6) * 2, 105, 52);
}
