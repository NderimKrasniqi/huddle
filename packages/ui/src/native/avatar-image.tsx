import type { ComponentProps, ComponentType } from 'react';
import { Image, Platform, View, type ImageSourcePropType, type ImageStyle, type StyleProp } from 'react-native';

// Android TV can focus an ImageView unless focus is explicitly disabled.
const Artwork = Image as ComponentType<ComponentProps<typeof Image> & { readonly focusable?: boolean }>;

type Props = {
  readonly source: ImageSourcePropType;
  readonly width: number;
  readonly height: number;
  readonly outlineColor?: string;
  readonly style?: StyleProp<ImageStyle>;
};

export function AvatarImage({ source, width, height, outlineColor, style }: Props) {
  const image = <Artwork source={source} resizeMode="contain" accessible={false} focusable={false} style={[{ width, height }, style]} />;
  if (!outlineColor) return image;

  const r = Math.max(1, Math.min(width, height) * 0.02);
  const offsets = [[-r, 0], [r, 0], [0, -r], [0, r]] as const;
  if (Platform.OS === 'web') {
    const filter = offsets.map(([x, y]) => `drop-shadow(${x}px ${y}px 0 ${outlineColor})`).join(' ');
    return <View style={{ width, height, filter }}>{image}</View>;
  }
  return (
    <View style={{ width, height }} focusable={false}>
      {offsets.map(([left, top]) => (
        <Artwork key={`${left},${top}`} source={source} resizeMode="contain" accessible={false} focusable={false}
          style={{ position: 'absolute', width, height, left, top, tintColor: outlineColor }} />
      ))}
      {image}
    </View>
  );
}
