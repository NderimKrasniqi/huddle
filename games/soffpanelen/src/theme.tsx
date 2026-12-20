import { GameText, type GameTextProps } from '@huddle/ui/game-kit';
import { Image, type ImageStyle, type StyleProp } from 'react-native';

import { art } from './art';

export const ink = {
  plum: '#401534', brand: '#942148', name: '#5A1339', score: '#5C1741', berry: '#9E1842',
  chalk: '#FFF8E6', gold: '#FFD354', mint: '#C9FFBA', cream: '#FFF8D9', honey: '#E7AD55',
  wall: '#FFE7B7', stripe: '#FFF0CC', dark: '#390C2C', key: '#632044', button: '#692047',
  cocoa: '#705136',
};

export const tones = [
  { face: '#88EADC', edge: '#269895', text: '#163949' },
  { face: '#FF9E86', edge: '#D5554E', text: '#541932' },
  { face: '#C6A9FF', edge: '#805CC9', text: '#391854' },
  { face: '#FFDA5F', edge: '#E8971C', text: '#54203B' },
] as const;

const fonts = { title: 'Baloo2_800ExtraBold', logo: 'Shrikhand_400Regular', body: 'DMSans_900Black' };

export function Label({ size, face = 'body', color = ink.plum, style, ...props }: GameTextProps & {
  size: number;
  face?: keyof typeof fonts;
  color?: string;
}) {
  return (
    <GameText numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.65} align="center"
      style={[{ color, fontSize: size, fontFamily: fonts[face], includeFontPadding: false, letterSpacing: -0.035 * size }, style]}
      {...props} />
  );
}

export function Prop({ name, size, style }: {
  name: keyof typeof art;
  size: number;
  style?: StyleProp<ImageStyle>;
}) {
  return <Image source={art[name]} style={[{ width: size, height: size }, style]} resizeMode="contain" fadeDuration={0} accessible={false} />;
}
