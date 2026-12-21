import { useRef, type ReactNode } from 'react';
import { Pressable, StyleSheet, View, type GestureResponderEvent } from 'react-native';

import { ink, Label, SymbolArt } from './theme';

type Adjust = { value: number; onChange: (value: number) => void; width: number };

export function Drag({ value, width, onChange, children, active }: Adjust & { children: ReactNode; active: boolean }) {
  const origin = useRef({ y: 0, value });
  return (
    <View pointerEvents={active ? 'auto' : 'none'} onStartShouldSetResponder={() => active}
      onResponderGrant={e => { origin.current = { y: e.nativeEvent.pageY, value }; }}
      onResponderMove={e => onChange(origin.current.value + (origin.current.y - e.nativeEvent.pageY) * 100 / width)}>
      {children}
    </View>
  );
}

export function Stepper({ value, width, onChange, onStep, disabled }: Adjust & { onStep: () => void; disabled: boolean }) {
  const diameter = Math.max(48, width * 0.188);
  const thumb = width * 0.088;
  const track = width * 0.8 - diameter * 2;
  const move = (e: GestureResponderEvent) => onChange((e.nativeEvent.locationX - thumb / 2) * 100 / (track - thumb));
  const step = (amount: number) => {
    if (disabled) return;
    onStep();
    onChange(value + amount);
  };
  const nudge = (plus: boolean) => {
    const off = disabled || value === (plus ? 100 : 0);
    return (
      <Pressable testID={plus ? 'nara-plus' : 'nara-minus'} disabled={off} accessibilityRole="button"
        accessibilityLabel={plus ? 'Öka med ett' : 'Minska med ett'} onPress={() => step(plus ? 1 : -1)}
        style={({ pressed }) => [styles.nudge, { width: diameter, height: diameter, borderRadius: diameter / 2 },
          pressed && styles.pressed, off && styles.dim]}>
        <View style={[styles.stroke, { width: width * 0.085 }]} />
        {plus ? <View style={[styles.stroke, { width: width * 0.085, transform: [{ rotate: '90deg' }] }]} /> : null}
      </Pressable>
    );
  };
  return (
    <View style={styles.row}>
      {nudge(false)}
      <View testID="nara-slider" accessibilityRole="adjustable" accessible accessibilityLabel="Din gissning"
        accessibilityState={{ disabled }} accessibilityValue={{ min: 0, max: 100, now: value }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={e => step(e.nativeEvent.actionName === 'increment' ? 1 : -1)}
        onStartShouldSetResponder={() => !disabled} onResponderGrant={move} onResponderMove={move}
        style={[styles.slider, { height: diameter, width: track }]}>
        <View pointerEvents="none" style={styles.line} />
        <View pointerEvents="none" style={[styles.thumb, { width: thumb, height: thumb, borderRadius: thumb / 2,
          left: (track - thumb) * value / 100, borderWidth: Math.max(3, thumb * 0.13) }]} />
        <View pointerEvents="none" style={styles.ends}>
          {[0, 100].map(n => <Label key={n} size={width * 0.053} color={ink.cream} style={styles.rangeLabel}>{n}</Label>)}
        </View>
      </View>
      {nudge(true)}
    </View>
  );
}

export function Action({ id, label, onPress, dark, width }: {
  id: string; label: string; onPress?: () => void; dark?: boolean; width: number;
}) {
  const fg = dark ? ink.cream : ink.navy;
  return (
    <Pressable testID={'nara-' + id} accessibilityRole="button" accessibilityLabel={label} disabled={!onPress}
      onPress={onPress} style={({ pressed }) => [styles.action, { height: Math.max(52, width * (dark ? 0.176 : 0.21)),
        borderRadius: width * 0.06 }, dark && styles.dark, pressed && styles.pressed]}>
      {id === 'lock' || id === 'locked' || id === 'again'
        ? <SymbolArt name={id === 'lock' ? 'lock' : id === 'again' ? 'reset' : 'check'} size={width * 0.081} tint={fg} /> : null}
      <Label display size={width * (dark ? 0.07 : 0.081)} color={fg} style={styles.actionLabel}>{label}</Label>
      {id === 'next' ? <SymbolArt name="arrow" size={width * 0.08} /> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { width: '100%', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  nudge: { backgroundColor: ink.cream, justifyContent: 'center', alignItems: 'center',
    shadowColor: ink.navy, shadowOpacity: 1, shadowRadius: 0, shadowOffset: { width: 0, height: 4 }, elevation: 3 },
  stroke: { position: 'absolute', height: 4, borderRadius: 3, backgroundColor: ink.navy },
  pressed: { transform: [{ scale: 0.966 }] },
  dim: { opacity: 0.56 },
  slider: { justifyContent: 'center' },
  line: { height: 8, backgroundColor: ink.navy, borderRadius: 10 },
  thumb: { position: 'absolute', borderColor: ink.navy, backgroundColor: ink.gold },
  ends: { position: 'absolute', width: '100%', top: '81%', flexDirection: 'row', justifyContent: 'space-between' },
  rangeLabel: { textShadowColor: ink.navy, textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 3 },
  action: { width: '100%', paddingHorizontal: 15, backgroundColor: ink.gold, alignItems: 'center', justifyContent: 'center',
    flexDirection: 'row', gap: 10, borderBottomWidth: 5, borderColor: ink.amber },
  dark: { backgroundColor: ink.deep, borderBottomWidth: 0 },
  actionLabel: { flexShrink: 1 },
});
