import { Pressable, StyleSheet, View } from 'react-native';

import { ink, Label, SymbolArt } from './theme';

export function Action({ id, label, onPress, dark, width }: {
  id: string; label: string; onPress?: () => void; dark?: boolean; width: number;
}) {
  const fg = dark || !onPress ? ink.cream : ink.navy;
  return (
    <Pressable testID={'nara-' + id} accessibilityRole="button" accessibilityLabel={label} disabled={!onPress}
      onPress={onPress} style={({ pressed }) => [styles.action, { height: Math.max(52, width * (dark ? 0.176 : 0.205)),
        borderRadius: width * 0.045 }, (dark || !onPress) && styles.dark, pressed && styles.pressed]}>
      {id === 'lock' || id === 'locked' || id === 'again'
        ? <SymbolArt name={id === 'lock' ? 'lock' : id === 'again' ? 'reset' : 'check'} size={width * 0.074} tint={fg} /> : null}
      <Label display size={width * (dark ? 0.07 : 0.074)} color={fg} style={styles.actionLabel}>{label}</Label>
      {id === 'next' ? <SymbolArt name="arrow" size={width * 0.08} /> : null}
    </Pressable>
  );
}

export function Pad({ width, change }: { width: number; change: (key: string) => void }) {
  const gap = width * 0.027;
  const height = Math.max(46, width * 0.207);
  return (
    <View testID="nara-pad" style={{ gap }}>
      {['123', '456', '789', ''].map(row => (
        <View key={row} style={{ gap, flexDirection: 'row' }}>
          {(row ? [...row] : ['100', '0', 'erase']).map(key => {
            const dark = key.length > 1;
            return <Pressable key={key} testID={'nara-key-' + key} accessibilityRole="button"
              accessibilityLabel={key === 'erase' ? 'Radera en siffra' : key} onPress={() => change(key)}
              style={({ pressed }) => [styles.key, { height, borderRadius: gap * 1.4 }, dark && styles.special, pressed && styles.pressed]}>
              {key === 'erase' ? <View style={styles.erase}>
                <View style={styles.tip} />
                <View style={styles.cross} /><View style={[styles.cross, { transform: [{ rotate: '-45deg' }] }]} />
              </View> : <Label size={width * (dark ? 0.09 : 0.112)} color={dark ? ink.cream : ink.navy} display>{key}</Label>}
            </Pressable>;
          })}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  key: { flex: 1, alignItems: 'center', justifyContent: 'center', borderBottomWidth: 4, backgroundColor: ink.cream, borderColor: ink.bevel },
  special: { backgroundColor: ink.navy, borderColor: ink.question },
  pressed: { opacity: 0.8, transform: [{ scale: 0.97 }] },
  action: { width: '100%', paddingHorizontal: 13, backgroundColor: ink.gold, alignItems: 'center', justifyContent: 'center',
    flexDirection: 'row', gap: 10, borderBottomWidth: 5, borderColor: ink.amber },
  dark: { backgroundColor: ink.deep, borderBottomWidth: 0 },
  actionLabel: { flexShrink: 1 },
  erase: { width: 25, height: 22, borderWidth: 2.5, borderLeftWidth: 0, borderColor: ink.cream,
    alignItems: 'center', justifyContent: 'center', marginLeft: 8 },
  tip: { position: 'absolute', left: -8, width: 16, height: 16, borderBottomWidth: 2.5, borderLeftWidth: 2.5,
    borderColor: ink.cream, transform: [{ rotate: '45deg' }] },
  cross: { position: 'absolute', width: 14, height: 2.5, backgroundColor: ink.cream, transform: [{ rotate: '45deg' }] },
});
