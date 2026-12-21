import { useLayoutEffect, useRef } from 'react';
import { StyleSheet, Text, type TextProps } from 'react-native';

// React Native Web clamps lines but ignores adjustsFontSizeToFit.
export function FittedText(props: TextProps) {
  return props.adjustsFontSizeToFit && props.numberOfLines ? <MeasuredText {...props} /> : <Text {...props} />;
}

function MeasuredText(props: TextProps) {
  const ref = useRef<Text>(null);
  const { fontSize, fontFamily } = StyleSheet.flatten(props.style) ?? {};
  const { children, minimumFontScale = 0.6, numberOfLines } = props;
  useLayoutEffect(() => {
    const node = ref.current;
    if (!(node instanceof HTMLElement) || !fontSize) return;
    const min = fontSize * minimumFontScale;
    let measuredWidth = 0;
    const fit = () => {
      if (!node.clientWidth) return;
      let size = fontSize;
      node.style.overflowWrap = 'normal';
      node.style.fontSize = size + 'px';
      while (size > min) {
        // Integer scroll widths can hide a fraction of a pixel that triggers an ellipsis.
        const ratio = node.scrollWidth > node.clientWidth ? (node.clientWidth - 1) / node.scrollWidth : 1;
        const clipped = numberOfLines !== 1 && node.scrollHeight - node.clientHeight > size * 0.5;
        if (ratio >= 1 && !clipped) break;
        size = Math.max(min, Math.floor(size * (clipped ? 0.92 : ratio)));
        node.style.fontSize = size + 'px';
      }
      if (node.scrollWidth > node.clientWidth) node.style.overflowWrap = 'break-word';
      measuredWidth = node.clientWidth;
    };
    fit();
    let active = true;
    if (document.fonts.status === 'loading') {
      void document.fonts.ready.then(() => {
        if (active) fit();
      });
    }
    let frame = 0;
    const observer = new ResizeObserver(() => {
      if (node.clientWidth === measuredWidth) return;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(fit);
    });
    observer.observe(node);
    return () => {
      active = false;
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [children, fontFamily, fontSize, minimumFontScale, numberOfLines]);
  return <Text {...props} ref={ref} />;
}
