import type { ImageSourcePropType } from 'react-native';

function nativeAsset(load: () => number): ImageSourcePropType {
  try {
    return load();
  } catch {
    return 0;
  }
}

export const TRIVIA_ART = {
  stage: nativeAsset(() => require('../assets/table.png')),
  controller: nativeAsset(() => require('../assets/controller.png')),
  rule: nativeAsset(() => require('../assets/rule.png')),
  laurel: nativeAsset(() => require('../assets/laurel.png')),
} as const;
