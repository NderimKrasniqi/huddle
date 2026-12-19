import type { PhoneSafeAreaInsets } from '@huddle/domain';
import { useState, type ReactNode } from 'react';
import { Animated, Easing, Image, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { TRIVIA_ART } from './art';
import { ink, Wordmark } from './table';

export function PressScale({
  children,
  onPress,
  disabled = false,
  reduceMotion,
  accessibilityLabel,
  accessibilityState,
  testID,
  style,
}: {
  readonly children: ReactNode;
  readonly onPress: () => void;
  readonly disabled?: boolean;
  readonly reduceMotion: boolean | undefined;
  readonly accessibilityLabel: string;
  readonly accessibilityState?: { readonly disabled?: boolean; readonly selected?: boolean };
  readonly testID?: string;
  readonly style?: object;
}) {
  const scale = useState(() => new Animated.Value(1))[0];
  const to = (value: number) => {
    if (reduceMotion !== false) return;
    Animated.timing(scale, {
      toValue: value,
      duration: value === 1 ? 150 : 90,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  };
  return (
    <Pressable
      onPress={onPress}
      onPressIn={() => to(0.97)}
      onPressOut={() => to(1)}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={accessibilityState ?? { disabled }}
      testID={testID}
      style={styles.pressable}
    >
      <Animated.View style={[style, { transform: [{ scale }] }]}>{children}</Animated.View>
    </Pressable>
  );
}

export function Surface({ insets, chromeTop, children, testID }: {
  readonly insets: PhoneSafeAreaInsets;
  readonly chromeTop: number;
  readonly children: ReactNode;
  readonly testID: string;
}) {
  return (
    <View style={styles.screen} testID={testID}>
      <Image source={TRIVIA_ART.controller} resizeMode="stretch" style={styles.backdrop} accessible={false} />
      <ScrollView
        contentContainerStyle={[styles.scroll, {
          paddingLeft: insets.left + 28, paddingRight: insets.right + 28,
          paddingTop: insets.top + chromeTop + 12, paddingBottom: insets.bottom + 26,
        }]}
        showsVerticalScrollIndicator={false}
        testID="trivia-phone-scroll"
      >
        <Wordmark />
        {children}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: ink.deep },
  backdrop: { position: 'absolute', width: '100%', height: '100%' },
  scroll: { flexGrow: 1, alignSelf: 'center', width: '100%', maxWidth: 560, gap: 16 },
  pressable: { width: '100%' },
});
