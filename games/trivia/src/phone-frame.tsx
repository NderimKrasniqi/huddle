import type { PhoneSafeAreaInsets } from '@huddle/domain';
import { useContext, useState, type ReactNode } from 'react';
import { Animated, Image, Pressable, ScrollView, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { TRIVIA_ART } from './art';
import { easeOut, Motion, MotionEnabled } from './motion';
import { ink } from './table';

export function PressScale({ children, onPress, label, expanded, testID, style, slot, disabled, selected }: {
  children: ReactNode;
  onPress: () => void;
  label: string;
  expanded?: boolean;
  disabled?: boolean;
  selected?: boolean;
  testID: string;
  style?: StyleProp<ViewStyle>;
  slot?: StyleProp<ViewStyle>;
}) {
  const enabled = useContext(MotionEnabled);
  const [pressed] = useState(() => new Animated.Value(0));
  const to = (value: number) => {
    Animated.timing(pressed, { toValue: value, duration: 120, easing: easeOut, useNativeDriver: true }).start();
  };
  const transform = [
    { translateY: pressed.interpolate({ inputRange: [0, 1], outputRange: [0, 3] }) },
    { scale: pressed.interpolate({ inputRange: [0, 1], outputRange: [1, 0.97] }) },
  ];
  return (
    <Pressable disabled={disabled} onPress={onPress} onPressIn={() => to(1)} onPressOut={() => to(0)}
      accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ expanded, disabled, selected }}
      testID={testID} style={slot}>
      <Animated.View style={[style, enabled ? { transform } : {
        opacity: pressed.interpolate({ inputRange: [0, 1], outputRange: [1, 0.78] }),
      }]}>{children}</Animated.View>
    </Pressable>
  );
}

export function Surface({ insets, chromeTop, chromeBottom, children, testID }: {
  insets?: PhoneSafeAreaInsets;
  chromeTop?: number;
  chromeBottom?: number;
  children: ReactNode;
  testID: string;
}) {
  return (
    <View style={styles.screen} testID={testID}>
      <Image source={TRIVIA_ART.controller} resizeMode="stretch" style={styles.backdrop} accessible={false} fadeDuration={0} />
      <Motion>
        <ScrollView contentContainerStyle={[styles.scroll, {
          paddingLeft: (insets?.left ?? 0) + 21, paddingRight: (insets?.right ?? 0) + 21,
          paddingTop: (insets?.top ?? 0) + (chromeTop ?? 0) + 10,
          paddingBottom: (insets?.bottom ?? 0) + (chromeBottom ?? 0) + 14,
        }]} showsVerticalScrollIndicator={false} testID="trivia-phone-scroll">
          {children}
        </ScrollView>
      </Motion>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: ink.stage },
  backdrop: { position: 'absolute', width: '100%', height: '100%' },
  scroll: { flexGrow: 1, alignSelf: 'center', width: '100%', maxWidth: 520 },
});
