import { playroomColors, playroomCoverColors, playroomRadii } from '@huddle/design-tokens';
import { Image, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { playroomGameArt } from './playroom-artwork';

type PlayroomGameCoverProps = {
  readonly gameId: string;
  readonly height: number;
  readonly style?: StyleProp<ViewStyle>;
};

export function PlayroomGameCover({ gameId, height, style }: PlayroomGameCoverProps) {
  const source = playroomGameArt(gameId);
  const backgroundColor = playroomCoverColors[gameId] ?? playroomColors.raised;
  return (
    <View style={[styles.cover, { height, backgroundColor }, style]} accessible={false}>
      {source ? <Image source={source} style={styles.scene} resizeMode="contain" accessible={false} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  cover: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: playroomRadii.card,
    overflow: 'hidden',
  },
  scene: { width: '100%', height: '100%' },
});
