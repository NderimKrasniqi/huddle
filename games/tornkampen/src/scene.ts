import type { ImageSourcePropType } from 'react-native';

export type Sprite = {
  source?: ImageSourcePropType; color?: string; radius?: number;
  x: number; y: number; w: number; h: number; angle: number; opacity: number;
};

export class Scene {
  readonly sprites: Sprite[] = [];

  art(source: ImageSourcePropType, x: number, y: number, w: number, h: number, angle = 0, opacity = 1) {
    if (opacity > 0) this.sprites.push({ source, x, y, w, h, angle, opacity });
  }

  rect(color: string, x: number, y: number, w: number, h: number, angle = 0, opacity = 1, radius = 0) {
    this.sprites.push({ color, x, y, w, h, angle, opacity, radius });
  }
}
