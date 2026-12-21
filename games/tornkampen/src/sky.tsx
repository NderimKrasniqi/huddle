import { clamp, ease } from './motion';
import type { Scene } from './scene';

const { sin, cos, max } = Math;

export function sky(scene: Scene, at: number, tallest: number, reduced: boolean) {
  const t = reduced ? 0 : at / 1000;
  const progress = at / 39000;
  const a = clamp(progress + clamp(((tallest - 4) / 26 - progress) * 0.38, -0.025, 0.023));
  const day = ease(a / 0.36);
  const space = ease((a - 0.68) / 0.19);
  const drift = reduced ? 0 : a * 1660;
  const delta = reduced ? 0 : 1230 * (a - 0.41) + 1800 * max(0, a - 0.62);
  const slide = reduced ? 0 : 195 * a + 1800 * max(0, a - 0.42);
  const fade = reduced ? 1 - ease((a - 0.4) / 0.22) : 1;
  if (space < 1 && (drift > 70 || reduced)) scene.art(require('../assets/day.jpg'), 720, 405, 1440, 810);
  scene.art(require('../assets/orbit.jpg'), 720, 405, 1440, 810, 0, space);
  if (space > 0) scene.art(require('../assets/satellite.png'), 268 + sin(t * 0.27) * 92,
    328 + 19 * cos(t * 0.7) - (reduced ? 0 : (1 - space) * 570), 174, 118, 0.085 * sin(t), space);
  if (a < 0.45) {
    if (!reduced) scene.art(require('../assets/haze.png'), 720, drift - 147, 1440, 296);
    scene.art(require('../assets/city.jpg'), 720, 405 + drift, 1440, 810, 0, reduced ? 1 - day : 1);
  }
  if (a > 0.26 && a < 0.87) scene.art(require('../assets/sun.png'),
    1000, 308 + delta - (reduced ? 0 : max(0.4 - a, 0) * 1100), 226, 226, 0, 1 - space);
  if (space < 1) for (let j = 0; j < 11; j++) {
    const x = (j * 337 - t * (6 + j % 4 * 3) + 3400) % 1740 - 148;
    const y = j * 71 - 225 + delta;
    const size = 0.44 + j % 4 * 0.22;
    if (y > 8 && y < 770) scene.art(require('../assets/cloud.png'), x, y, 300 * size, 170 * size,
      0, reduced ? day * (1 - space) : 1);
  }
  if (a > 0.16 && a < 0.62 && !reduced) for (let j = 0; j < 4; j++) {
    scene.art(require('../assets/cloud.png'), 165 + j * 400,
      630 + sin(j * 3 + t * 0.25) * 32 + delta + max(0, 0.35 - a) * 2590, 540, 306);
  }
  if (a < 0.72) {
    scene.art(require('../assets/balloon-0.png'), 330 + 62 * sin(t * 0.4), 296 + slide + 16 * cos(t * 0.47),
      94 + 53 * day, 125 + 71 * day, 0.052 * sin(t * 1.3), fade);
    scene.art(require('../assets/balloon-1.png'), 1322 + 25 * cos(t * 0.51), 281 + slide + 9 * sin(t * 0.58),
      59 + 52 * day, 78 + 69 * day, 0.05 * cos(t), fade);
    if (a > 0.1) scene.art(require('../assets/balloon-2.png'), 784 + 55 * sin(t * 0.48),
      160 + slide * 2 + 15 * sin(t * 0.9) - (reduced ? 0 : 1200 * max(0, 0.41 - a)), 108, 143, 0, fade);
  }
  if (a < 0.3) for (let j = 0; j < 4; j++) {
    scene.art(require('../assets/bird.png'), (t * 25 + 587 + 39 * j) % 1500 - 30,
      269 + 15 * cos(j * 2.7) + sin(t + j) * 8 + a * 455, 34, 20 + 9 * sin(t * 5 + j));
  }
  if (a > 0.38 && a < 0.84) scene.art(require('../assets/plane.png'), reduced ? 671 : -282 + (t * 137 + 1110) % 1980,
    323 + 58 * sin(t * 0.38) + (reduced ? 0 : 2350 * max(0, a - 0.68)), 440, 141, 0, 1 - space);
}
