import { GameText, themedGameText } from '@huddle/ui/game-kit';
import { Image, StyleSheet, View } from 'react-native';
import { TRIVIA_ART } from './art';

export const ink = {
  deep: '#033835',
  stage: '#042B2B',
  gold: '#FFDB78',
  brass: '#A46329',
  cream: '#FFF8DF',
  pale: '#CAE7DD',
  red: '#FFB99B',
  mint: '#A6F4CE',
  green: '#007363',
  coral: '#BC452E',
  purple: '#5849AE',
  blue: '#1A63A0',
  chosen: '#FFDF8A',
  yes: '#B4F7CF',
  no: '#FFC1AB',
  shadow: '#B6AE8F',
  chosenEdge: '#CC9752',
  yesEdge: '#5DC499',
  noEdge: '#C88168',
  soft: '#105C51',
  white: '#FFFFFF',
} as const;

export const fonts = {
  show: 'Shrikhand_400Regular',
  display: 'BricolageGrotesque_800ExtraBold',
  label: 'DMSans_700Bold',
  bold: 'DMSans_800ExtraBold',
  black: 'DMSans_900Black',
};

export const TableText = themedGameText(fonts, { weight: 'label', color: ink.cream, leading: 1.16 });

export type IconName = 'again' | 'chevron' | 'check' | 'clock' | 'close' | 'lock' | 'more' | 'pause' | 'play' | 'tv' | 'wing' | 'crown';

export function Icon({ name, size, color, mirror }: { name: IconName; size: number; color?: string; mirror?: boolean }) {
  return (
    <Image source={TRIVIA_ART[name]} resizeMode="contain" accessible={false} fadeDuration={0}
      style={{ width: size, height: size, tintColor: color, transform: [{ scaleX: mirror ? -1 : 1 }] }} />
  );
}

export function Wordmark({ size }: { size: number }) {
  return (
    <View style={styles.logo}>
      <Icon name="wing" size={size * 0.45} color={ink.gold} mirror />
      <GameText maxFontSizeMultiplier={1} style={{
        color: ink.gold, fontFamily: fonts.show, fontSize: size, letterSpacing: -size * 0.025,
        paddingHorizontal: size * 0.06, includeFontPadding: false,
      }}>Trivia</GameText>
      <Icon name="wing" size={size * 0.45} color={ink.gold} />
    </View>
  );
}

export function Clock({ seconds, tv = false }: { seconds: number; tv?: boolean }) {
  const urgent = seconds <= 3;
  return (
    <View style={[styles.clock, { gap: tv ? 14 : 5 }]}>
      <Icon name="clock" size={tv ? 51 : 21} color={urgent ? ink.red : tv ? ink.gold : ink.pale} />
      <GameText style={[styles.time, { color: urgent ? ink.red : tv ? ink.cream : ink.pale, fontSize: tv ? 59 : 21 }]}
        maxFontSizeMultiplier={1.12} testID={tv ? 'trivia-tv-clock' : 'trivia-phone-clock'}
        accessibilityLabel={seconds + ' seconds remaining'}>{seconds + 's'}</GameText>
    </View>
  );
}

export function letter(index: number) {
  return String.fromCharCode(65 + index);
}

const styles = StyleSheet.create({
  logo: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '-5deg' }] },
  clock: { flexDirection: 'row', alignItems: 'center' },
  time: { fontFamily: fonts.bold, fontVariant: ['tabular-nums'] },
});
