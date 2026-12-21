import { GameText, themedGameText } from '@huddle/ui/game-kit';
import { Image, StyleSheet, View } from 'react-native';
import { TRIVIA_ART } from './art';

export const ink = {
  deep: '#003731',
  stage: '#002120',
  gold: '#FFDA79',
  brass: '#CFA455',
  light: '#FFDF87',
  cream: '#FFF6D8',
  pale: '#FCEDC3',
  red: '#FFB390',
  mint: '#97F4C8',
  green: '#006757',
  coral: '#BA412F',
  purple: '#5144AB',
  blue: '#15629D',
  cabinet: '#002E28',
  winner: '#095746',
  rose: '#FF92AB',
  aqua: '#5DE7CA',
  lilac: '#AE9BFF',
} as const;

export const fonts = {
  show: 'Shrikhand_400Regular',
  display: 'BricolageGrotesque_800ExtraBold',
  label: 'DMSans_700Bold',
  bold: 'DMSans_800ExtraBold',
  black: 'DMSans_900Black',
};

export const TableText = themedGameText(fonts, { weight: 'label', color: ink.cream, leading: 1.16 });

type IconName = 'bulb' | 'lock' | 'clock' | 'pause' | 'play' | 'eye' | 'eyes' | 'wing' | 'crown';

export function Icon({ name, size, color }: { name: IconName; size: number; color?: string }) {
  return (
    <Image source={TRIVIA_ART[name]} resizeMode="contain" accessible={false} fadeDuration={0}
      style={{ width: size, height: size, tintColor: color }} />
  );
}

export function Wordmark({ size }: { size: number }) {
  return (
    <View style={styles.logo}>
      <Icon name="wing" size={size * 0.6} color={ink.gold} />
      <GameText maxFontSizeMultiplier={1} style={{
        color: ink.gold, fontFamily: fonts.show, fontSize: size, letterSpacing: -size * 0.035,
        textShadowColor: ink.brass, textShadowOffset: { width: 0, height: size * 0.047 }, textShadowRadius: 1,
        paddingHorizontal: size * 0.055, includeFontPadding: false,
      }}>Trivia</GameText>
      <View style={styles.mirror}><Icon name="wing" size={size * 0.6} color={ink.gold} /></View>
    </View>
  );
}

export function Clock({ seconds, tv = false, compact = false }: { seconds: number; tv?: boolean; compact?: boolean }) {
  const urgent = seconds <= 5;
  return (
    <View style={[styles.clock, { gap: tv ? 16 : 6 }]}>
      <Icon name="clock" size={tv ? 68 : compact ? 22 : 28} color={urgent ? ink.red : ink.gold} />
      <GameText style={[styles.time, { color: urgent ? ink.red : ink.cream, fontSize: tv ? 75 : compact ? 26 : 34 }]}
        maxFontSizeMultiplier={1.12} testID={tv ? 'trivia-tv-clock' : 'trivia-phone-clock'}
        accessibilityLabel={seconds + ' seconds remaining'}>
        {Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0')}
      </GameText>
    </View>
  );
}

export function letter(index: number) {
  return String.fromCharCode(65 + index);
}

const styles = StyleSheet.create({
  logo: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '-5deg' }] },
  mirror: { transform: [{ scaleX: -1 }] },
  clock: { flexDirection: 'row', alignItems: 'center' },
  time: { fontFamily: fonts.bold, fontVariant: ['tabular-nums'], letterSpacing: -1 },
});
