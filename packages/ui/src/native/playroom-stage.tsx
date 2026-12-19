import { playroomColors, playroomTv } from '@huddle/design-tokens';
import type { PropsWithChildren } from 'react';
import { Image, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { PLAYROOM_ARTWORK } from './playroom-artwork';
import { PlayroomWordmark } from './playroom-text';
import { useStageScale } from './stage-scale';

export type PlayroomTvStageProps = PropsWithChildren<{
  readonly wordmark?: boolean;
  readonly style?: StyleProp<ViewStyle>;
  readonly testID?: string;
}>;

export function PlayroomTvStage({ children, wordmark = true, style, testID }: PlayroomTvStageProps) {
  const scale = useStageScale();

  return (
    <View style={styles.viewport} testID={testID}>
      <View
        style={[styles.stage, { transform: [{ scale }] }, style]}
        pointerEvents="none"
        focusable={false}
      >
        <Image source={PLAYROOM_ARTWORK.brand.poster} style={styles.backdrop} resizeMode="stretch" accessible={false} />
        {wordmark ? (
          <PlayroomWordmark height={playroomTv.wordmarkHeight} style={styles.wordmark} testID="playroom-tv-wordmark" />
        ) : null}
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: { position: 'absolute', width: '100%', height: '100%' },
  viewport: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    backgroundColor: playroomColors.blue,
  },
  stage: {
    width: playroomTv.width,
    height: playroomTv.height,
    overflow: 'hidden',
    backgroundColor: playroomColors.blue,
  },
  wordmark: {
    position: 'absolute',
    left: playroomTv.safeX,
    top: playroomTv.safeY,
    zIndex: 2,
  },
});
