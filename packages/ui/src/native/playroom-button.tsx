import {
  playroomButtonEdge,
  playroomColors,
  playroomEasing,
  playroomFonts,
  playroomMotion,
  playroomPhone,
  playroomRadii,
} from '@huddle/design-tokens';
import {
  ActivityIndicator,
  Image,
  Pressable,
  StyleSheet,
  View,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming, ReduceMotion } from 'react-native-reanimated';

import { PLAYROOM_ARTWORK } from './playroom-artwork';
import { PlayroomBurst, PlayroomText } from './playroom-text';

export type PlayroomButtonVariant = 'primary' | 'secondary' | 'raised' | 'destructive' | 'link';

export type PlayroomButtonProps = {
  readonly label: string;
  readonly icon?: 'play' | 'tune' | 'scan';
  readonly onPress?: PressableProps['onPress'];
  readonly variant?: PlayroomButtonVariant;
  readonly disabled?: boolean;
  readonly busy?: boolean;
  readonly bursts?: boolean;
  readonly prominent?: boolean;
  readonly accessibilityLabel?: string;
  readonly accessibilityHint?: string;
  readonly style?: StyleProp<ViewStyle>;
  readonly testID?: string;
};

export function PlayroomButton({
  label,
  icon,
  onPress,
  variant = 'primary',
  disabled = false,
  busy = false,
  bursts = false,
  prominent = false,
  accessibilityLabel,
  accessibilityHint,
  style,
  testID,
}: PlayroomButtonProps) {
  const inactive = disabled || busy;
  const tone = disabled && variant !== 'link' ? TONES.disabled : TONES[variant];
  const scale = useSharedValue(1);
  const pressStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));
  const pressTo = (value: number) => {
    scale.set(withTiming(value, { duration: playroomMotion.press, reduceMotion: ReduceMotion.System, easing: Easing.bezier(...playroomEasing.out) }));
  };

  const button = (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: inactive, busy }}
      disabled={inactive}
      onPress={onPress}
      onPressIn={() => pressTo(playroomMotion.pressScale)}
      onPressOut={() => pressTo(1)}
      pressRetentionOffset={16}
      hitSlop={variant === 'link' ? 8 : undefined}
      testID={testID}
      style={bursts ? null : style}
    >
      <Animated.View style={[variant === 'link' ? styles.link : styles.button, prominent && (variant === 'primary' ? styles.hero : styles.large), tone.container, pressStyle]}>
        {icon && !busy ? <Image source={PLAYROOM_ARTWORK.props[icon]} accessible={false} resizeMode="contain"
          style={{ width: 22, height: 22, tintColor: playroomColors[tone.text] }} /> : null}
        <PlayroomText color={tone.text} style={[variant === 'link' ? styles.linkText : styles.label, prominent && (variant === 'primary' ? styles.heroText : styles.largeText), busy ? styles.hidden : null]}>
          {label}
        </PlayroomText>
        {busy ? <ActivityIndicator color={playroomColors[tone.text]} style={styles.spinner} /> : null}
      </Animated.View>
    </Pressable>
  );
  if (!bursts) return button;
  return (
    <View style={[styles.burstRow, style]}>
      <PlayroomBurst size={24} side="left" />
      <View style={styles.burstButton}>{button}</View>
      <PlayroomBurst size={24} side="right" />
    </View>
  );
}

const TONES = {
  primary: { container: { backgroundColor: playroomColors.accent, borderBottomWidth: 3, borderBottomColor: playroomButtonEdge }, text: 'black' as const },
  secondary: {
    container: { backgroundColor: playroomColors.surface, borderWidth: 1, borderColor: playroomColors.border },
    text: 'ink' as const,
  },
  raised: { container: { backgroundColor: playroomColors.raised }, text: 'ink' as const },
  destructive: {
    container: { backgroundColor: playroomColors.surface, borderWidth: 2, borderColor: playroomColors.danger },
    text: 'danger' as const,
  },
  link: { container: null, text: 'muted' as const },
  disabled: { container: { backgroundColor: playroomColors.disabled, borderWidth: 2, borderColor: playroomColors.border }, text: 'muted' as const },
};

const styles = StyleSheet.create({
  button: {
    flexDirection: 'row',
    gap: 10,
    minHeight: playroomPhone.buttonHeight,
    paddingVertical: 10,
    borderRadius: playroomRadii.button,
    paddingHorizontal: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  link: {
    minHeight: playroomPhone.minTarget,
    alignSelf: 'stretch',
    paddingHorizontal: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: { flexShrink: 1, ...playroomPhone.type.label, fontSize: 18, fontFamily: playroomFonts.heading, textAlign: 'center' },
  large: { minHeight: 69 },
  hero: { minHeight: 82 },
  largeText: { fontSize: 23, lineHeight: 30, fontFamily: playroomFonts.strong },
  heroText: { fontSize: 27, lineHeight: 34 },
  linkText: { ...playroomPhone.type.label, textAlign: 'center' },
  hidden: { opacity: 0 },
  spinner: { position: 'absolute' },
  burstRow: { flexDirection: 'row', alignItems: 'center' },
  burstButton: { flex: 1, marginHorizontal: 4 },
});
