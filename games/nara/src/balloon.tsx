import type { GamePlayer } from '@huddle/domain';
import { AvatarPortrait } from '@huddle/ui/game-kit';
import { memo, useState, type ReactNode } from 'react';
import { Image, StyleSheet, View } from 'react-native';

import { ink, Layer } from './theme';

const envelopes = [
  require('../assets/balloon-0.png'), require('../assets/balloon-1.png'), require('../assets/balloon-2.png'),
  require('../assets/balloon-3.png'), require('../assets/balloon-4.png'), require('../assets/balloon-5.png'),
  require('../assets/balloon-6.png'), require('../assets/balloon-7.png'), require('../assets/balloon-8.png'),
  require('../assets/balloon-9.png'),
];

const Basket = memo(function Basket({ player, size }: { player?: GamePlayer; size: number }) {
  return (
    <>
      <View style={styles.passenger}>
        <AvatarPortrait avatarId={player?.avatar ?? 'puppy'} size={size * 0.438} displayName={player?.nickname} />
      </View>
      <Layer source={require('../assets/rim.png')} />
    </>
  );
});

export function Balloon({ player, index, size, winner, children }: {
  player?: GamePlayer; index: number; size: number; winner?: boolean; children: ReactNode;
}) {
  const [loaded, setLoaded] = useState(false);
  return (
    <View pointerEvents="none" style={{ width: size, height: size * 1.51, opacity: loaded ? 1 : 0 }}>
      <Image source={envelopes[index]} onLoadEnd={() => setLoaded(true)} resizeMode="stretch"
        style={styles.envelope} fadeDuration={0} accessible={false} />
      <View style={[styles.patch, { borderRadius: size, borderWidth: winner ? size * 0.024 : 0 }, winner && styles.win]}>
        {children}
      </View>
      <Basket size={size} player={player} />
    </View>
  );
}

const styles = StyleSheet.create({
  envelope: { width: '100%', height: '100%' },
  passenger: { position: 'absolute', top: '63%', height: '26%', width: '100%', alignItems: 'center', justifyContent: 'center' },
  patch: { position: 'absolute', left: '19%', top: '12%', width: '62%', aspectRatio: 1, justifyContent: 'center',
    alignItems: 'center', backgroundColor: ink.cream, borderColor: ink.cream },
  win: { backgroundColor: ink.yellow },
});
