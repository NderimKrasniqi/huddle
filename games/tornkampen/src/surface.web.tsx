import { useLayoutEffect, useRef } from 'react';

import type { Scene } from './scene';

export function Surface({ scene }: { scene: Scene }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const latest = useRef<() => void>(undefined);
  const images = useRef(new Map<string, HTMLImageElement>());
  useLayoutEffect(() => {
    const c = ref.current?.getContext('2d');
    if (!c) return;
    function draw(c: CanvasRenderingContext2D) {
      for (const { source, x, y, w, h, angle, color, radius, opacity } of scene.sprites) {
        const uri = source && typeof source === 'object' && 'uri' in source ? source.uri : '';
        let image = uri ? images.current.get(uri) : undefined;
        if (uri && !image) {
          image = new Image();
          image.onload = () => latest.current?.();
          image.src = uri;
          images.current.set(uri, image);
        }
        c.save();
        c.globalAlpha = opacity;
        c.translate(x, y);
        if (angle) c.rotate(angle);
        if (image?.naturalWidth) c.drawImage(image, -w / 2, -h / 2, w, h);
        else if (color) {
          c.fillStyle = color;
          c.beginPath();
          c.roundRect(-w / 2, -h / 2, w, h, radius ?? 0);
          c.fill();
        }
        c.restore();
      }
    }
    latest.current = () => draw(c);
    draw(c);
    return () => { latest.current = undefined; };
  }, [scene]);
  return <canvas aria-hidden width={1440} height={810} ref={ref} style={{ position: 'absolute', inset: 0 }} />;
}
