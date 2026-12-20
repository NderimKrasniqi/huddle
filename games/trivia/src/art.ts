import type { ImageSourcePropType } from 'react-native';

function nativeAsset(load: () => number): ImageSourcePropType {
  try {
    return load();
  } catch {
    return 0;
  }
}

export const TRIVIA_ART = {
  brass: nativeAsset(() => require('../assets/brass.png')),
  bulb: nativeAsset(() => require('../assets/bulb.png')),
  clock: nativeAsset(() => require('../assets/clock.png')),
  controller: nativeAsset(() => require('../assets/controller.jpg')),
  crown: nativeAsset(() => require('../assets/crown.png')),
  eye: nativeAsset(() => require('../assets/eye.png')),
  eyes: nativeAsset(() => require('../assets/eyes.png')),
  floor: nativeAsset(() => require('../assets/floor.png')),
  key: nativeAsset(() => require('../assets/key.png')),
  lock: nativeAsset(() => require('../assets/lock.png')),
  pause: nativeAsset(() => require('../assets/pause.png')),
  play: nativeAsset(() => require('../assets/play.png')),
  stage: nativeAsset(() => require('../assets/stage.jpg')),
  wing: nativeAsset(() => require('../assets/wing.png')),
} as const;
