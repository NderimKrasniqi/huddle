import { playroomColors, playroomShadows } from '@huddle/design-tokens';
import type { AvatarId } from '@huddle/contracts';
import {
  Pressable,
  View,
  type ImageSourcePropType,
  type ImageStyle,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { AvatarImage } from './avatar-image';
import { PLAYROOM_AVATARS } from './playroom-artwork';

export type AvatarPortraitProps = {
  readonly avatarId: AvatarId;
  readonly source?: ImageSourcePropType;
  readonly outlineColor?: string;
  readonly size?: number;
  readonly selected?: boolean;
  readonly disabled?: boolean;
  readonly displayName?: string;
  readonly onPress?: () => void;
  readonly onOpenMenu?: () => void;
  readonly testID?: string;
  readonly style?: StyleProp<ViewStyle>;
  readonly imageStyle?: StyleProp<ImageStyle>;
};

export function AvatarPortrait({
  avatarId,
  source = PLAYROOM_AVATARS[avatarId],
  outlineColor,
  size = 56,
  selected = false,
  disabled = false,
  displayName,
  onPress,
  onOpenMenu,
  testID,
  style,
  imageStyle,
}: AvatarPortraitProps) {
  const label = displayName === undefined ? `${avatarId} avatar` : `${displayName}'s avatar`;
  const image = (
    <View
      focusable={false}
      accessible={onPress === undefined}
      accessibilityRole={onPress === undefined ? 'image' : undefined}
      accessibilityLabel={onPress === undefined ? label : undefined}
      style={[styles.circle, { width: size, height: size }]}
    >
      <AvatarImage
        source={source}
        width={size}
        height={size}
        outlineColor={outlineColor}
        style={imageStyle}
      />
    </View>
  );
  const frameStyle = [
    styles.frame,
    { width: size + 8, height: size + 8, borderRadius: (size + 8) / 2 },
    selected ? styles.selected : null,
    disabled ? styles.disabled : null,
    style,
  ];

  if (onOpenMenu) {
    return (
      <Pressable testID="game-menu" accessibilityRole="button" accessibilityLabel="Game menu"
        hitSlop={4} onPress={onOpenMenu} style={({ pressed }) => [frameStyle, pressed && styles.pressed]}>
        {image}
        <View style={styles.menu} pointerEvents="none">
          {[0, 1, 2].map(i => <View key={i} style={styles.dot} />)}
        </View>
      </Pressable>
    );
  }
  if (onPress === undefined) {
    return <View testID={testID} focusable={false} style={frameStyle}>{image}</View>;
  }

  return (
    <Pressable
      testID={testID}
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled, selected }}
      style={({ pressed }) => [frameStyle, pressed && !disabled ? styles.pressed : null]}
    >
      {image}
    </Pressable>
  );
}

const styles = {
  menu: {
    position: 'absolute', right: -3, bottom: -1, width: 25, height: 16, borderRadius: 9,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 2,
    backgroundColor: playroomColors.black, borderColor: playroomColors.white, borderWidth: 1.5,
  } satisfies ViewStyle,
  dot: { width: 3, height: 3, borderRadius: 2, backgroundColor: playroomColors.white } satisfies ViewStyle,
  frame: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
    borderColor: 'transparent',
    borderWidth: 2,
  } satisfies ViewStyle,
  circle: {
    overflow: 'hidden',
  } satisfies ViewStyle,
  selected: {
    borderColor: playroomColors.accent,
    ...playroomShadows.card,
  } satisfies ViewStyle,
  disabled: {
    opacity: 0.38,
  } satisfies ViewStyle,
  pressed: {
    opacity: 0.8,
    transform: [{ scale: 0.96 }],
  } satisfies ViewStyle,
} as const;
