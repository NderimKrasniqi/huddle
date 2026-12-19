import { GameText, themedGameText } from '@huddle/ui/game-kit';
import { useEffect, useState, type ReactNode } from 'react';
import { Animated, Easing, Image, StyleSheet, View } from 'react-native';
import { TRIVIA_ART } from './art';

export const ink = {
  felt: '#053C33',
  deep: '#032D28',
  gold: '#F4CD7D',
  cream: '#FFF5DC',
  pale: '#C6DFCF',
  red: '#FFB6A1',
  mint: '#B3F5B4',
} as const;

export const fonts = {
  serif: 'LibreBaskerville_400Regular',
  italic: 'LibreBaskerville_700Bold_Italic',
  label: 'DMSans_700Bold',
};

export const TableText = themedGameText(fonts, { weight: 'serif', color: ink.cream, leading: 1.4 });

export function Wordmark({ tv = false }: { readonly tv?: boolean }) {
  return (
    <View style={styles.center}>
      <GameText style={{ color: ink.gold, fontFamily: fonts.italic, fontSize: tv ? 86 : 38, paddingHorizontal: 10 }}>
        Trivia
      </GameText>
      <Image source={TRIVIA_ART.rule} style={{ width: tv ? 440 : 174, height: tv ? 28 : 12 }} resizeMode="contain" accessible={false} />
    </View>
  );
}

export function Entrance({ children, reduced }: { readonly children: ReactNode; readonly reduced?: boolean }) {
  const [value] = useState(() => new Animated.Value(reduced === false ? 0 : 1));
  useEffect(() => {
    if (reduced !== false) {
      value.setValue(1);
      return;
    }
    const animation = Animated.timing(value, {
      toValue: 1, duration: 230, easing: Easing.out(Easing.cubic), useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [value, reduced]);
  return (
    <Animated.View style={{ opacity: value, transform: [{ translateY: value.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) }] }}>
      {children}
    </Animated.View>
  );
}

export function clock(seconds: number) {
  return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
}

const styles = StyleSheet.create({ center: { alignItems: 'center' } });
