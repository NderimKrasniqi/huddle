import { memo } from 'react';
import { View } from 'react-native';

import type { Scene } from './scene';
import { Art } from './theme';

const SpriteImage = memo(Art);

export function Surface({ scene }: { scene: Scene }) {
  const counts = new Map<number, number>();
  return <>{scene.sprites.map(({ source, x, y, w, h, angle, color, radius, opacity }, i) => {
    if (source) {
      const id = typeof source === 'number' ? source : i;
      const count = counts.get(id) ?? 0;
      counts.set(id, count + 1);
      return <SpriteImage key={id + ':' + count} source={source} x={x} y={y} w={w} h={h} angle={angle} opacity={opacity} />;
    }
    return <View key={i} style={{ position: 'absolute', width: w, height: h, left: 0, top: 0,
      backgroundColor: color, borderRadius: radius, opacity,
      transform: [{ translateX: x - w / 2 }, { translateY: y - h / 2 }, { rotate: angle + 'rad' }] }} />;
  })}</>;
}
