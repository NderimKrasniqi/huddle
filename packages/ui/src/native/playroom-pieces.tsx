import type { GameSettingIcon } from '@huddle/contracts';
import { playroomColors, playroomFonts } from '@huddle/design-tokens';
import type { ReactNode } from 'react';
import {
  Image,
  StyleSheet,
  View,
  type ImageStyle,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';

import { AvatarImage } from './avatar-image';
import {
  PLAYROOM_ARTWORK,
  PLAYROOM_SETTING_ICONS,
  type PlayroomStatusArt,
} from './playroom-artwork';
import { PlayroomText } from './playroom-text';

export type PlayroomPillProps = {
  readonly children: ReactNode;
  readonly icon?: ReactNode;
  readonly tone?: 'raised' | 'surface' | 'disabled' | 'success';
  readonly textStyle?: StyleProp<TextStyle>;
  readonly style?: StyleProp<ViewStyle>;
  readonly testID?: string;
};

export function PlayroomPill({ children, icon, tone = 'raised', textStyle, style, testID }: PlayroomPillProps) {
  const { backgroundColor, color } = PILL_TONES[tone];
  return (
    <View style={[styles.pill, { backgroundColor }, style]} testID={testID}>
      {icon}
      <PlayroomText color={color} style={[styles.pillText, textStyle]}>
        {children}
      </PlayroomText>
    </View>
  );
}

const PILL_TONES = {
  raised: { backgroundColor: playroomColors.raised, color: 'ink' as const },
  surface: { backgroundColor: playroomColors.surface, color: 'ink' as const },
  disabled: { backgroundColor: playroomColors.disabled, color: 'muted' as const },
  success: { backgroundColor: playroomColors.successSurface, color: 'success' as const },
};

export type PlayroomSettingIconProps = {
  readonly icon: GameSettingIcon | undefined;
  readonly size: number;
  readonly style?: StyleProp<ImageStyle>;
};

export function PlayroomSettingIcon({ icon, size, style }: PlayroomSettingIconProps) {
  return (
    <Image
      source={PLAYROOM_SETTING_ICONS[icon ?? 'count']}
      style={[{ width: size, height: size }, style]}
      resizeMode="contain"
      accessible={false}
    />
  );
}

export type PlayroomStatusImageProps = {
  readonly art: PlayroomStatusArt;
  readonly outlined?: boolean;
  readonly width: number;
  readonly height: number;
  readonly style?: StyleProp<ImageStyle>;
};

export function PlayroomStatusImage({ art, width, height, outlined, style }: PlayroomStatusImageProps) {
  return (
    <AvatarImage
      source={PLAYROOM_ARTWORK.status[art]}
      width={width}
      height={height}
      outlineColor={outlined ? playroomColors.ink : undefined}
      style={style}
    />
  );
}

const styles = StyleSheet.create({
  pill: {
    alignSelf: 'center',
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 999,
    paddingHorizontal: 18,
    paddingVertical: 6,
  },
  pillText: {
    fontFamily: playroomFonts.label,
    textAlign: 'center',
  },
});
