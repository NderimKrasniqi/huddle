import type { ImageSourcePropType } from 'react-native';

function nativeAsset(load: () => number): ImageSourcePropType {
  try {
    return load();
  } catch {
    return 0;
  }
}

export const TRIVIA_ART = {
  again: nativeAsset(() => require('../assets/again.png')),
  beams: nativeAsset(() => require('../assets/beams.png')),
  blink: nativeAsset(() => require('../assets/blink.png')),
  check: nativeAsset(() => require('../assets/check.png')),
  chevron: nativeAsset(() => require('../assets/chevron.png')),
  clock: nativeAsset(() => require('../assets/clock.png')),
  close: nativeAsset(() => require('../assets/close.png')),
  controller: nativeAsset(() => require('../assets/controller.jpg')),
  crown: nativeAsset(() => require('../assets/crown.png')),
  glint: nativeAsset(() => require('../assets/glint.png')),
  lock: nativeAsset(() => require('../assets/lock.png')),
  more: nativeAsset(() => require('../assets/more.png')),
  pause: nativeAsset(() => require('../assets/pause.png')),
  planet: nativeAsset(() => require('../assets/planet.png')),
  play: nativeAsset(() => require('../assets/play.png')),
  rays: nativeAsset(() => require('../assets/rays.png')),
  stage: nativeAsset(() => require('../assets/stage.jpg')),
  tv: nativeAsset(() => require('../assets/tv.png')),
  wing: nativeAsset(() => require('../assets/wing.png')),
} as const;
