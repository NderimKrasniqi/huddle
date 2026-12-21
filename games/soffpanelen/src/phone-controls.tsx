import type { PropsWithChildren } from 'react';
import { Animated, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { usePressMotion } from './motion';
import type { Option } from './state';
import { ink, Label, Prop, tones } from './theme';

type Action = {
  label: string;
  id: string;
  onPress: () => void;
};

function Key({ children, label, id, onPress, style, slot }: PropsWithChildren<Action & {
  style: StyleProp<ViewStyle>;
  slot?: StyleProp<ViewStyle>;
}>) {
  const motion = usePressMotion();
  return (
    <Pressable onPress={onPress} onPressIn={motion.onPressIn} onPressOut={motion.onPressOut}
      accessibilityRole="button" accessibilityLabel={label} testID={'soffpanelen-' + id} style={slot}>
      <Animated.View style={[styles.center, style, motion.style]}>{children}</Animated.View>
    </Pressable>
  );
}

export function Button({ icon, primary, ...action }: Action & {
  icon?: 'again' | 'chart' | 'back' | 'next';
  primary?: boolean;
}) {
  const color = primary ? ink.chalk : ink.plum;
  return (
    <Key {...action} style={[styles.button, primary ? styles.primary : styles.alt]}>
      {icon && icon !== 'next' ? <Prop name={icon} size={26} style={{ tintColor: color }} /> : null}
      <Label size={primary ? 29 : 23} color={color} style={styles.shrink}>{action.label}</Label>
      {icon === 'next' ? <Prop name={icon} size={30} style={{ tintColor: color }} /> : null}
    </Key>
  );
}

export function Choices({ options, unit, onPick }: {
  options: Option[];
  unit: number;
  onPick: (index: number) => void;
}) {
  return (
    <>
      <View style={styles.question}><Label face="title" size={13.1 * unit}>Vad väljer du?</Label></View>
      <View style={styles.grid}>
        {options.map(([item, label], index) => {
          const tone = tones[index]!;
          return (
            <Key key={item} id={'pick-' + index} onPress={() => onPick(index)} label={label}
              slot={styles.half} style={[styles.cushion, { height: 51 * unit, borderRadius: 8.75 * unit,
                backgroundColor: tone.face, borderBottomColor: tone.edge }]}>
              <Prop name={item} size={30 * unit} />
              <View style={{ height: 12.4 * unit, justifyContent: 'center', width: '100%' }}>
                <Label size={6 * unit} color={tone.text}>{label}</Label>
              </View>
            </Key>
          );
        })}
      </View>
      <View style={styles.note}>
        <Prop name="padlock" size={6.2 * unit} />
        <Label size={5.8 * unit} style={styles.shrink}>Hemligt tills alla valt</Label>
      </View>
    </>
  );
}

export function Keypad({ option, choice, count, unit, first, onGuess, onChange }: {
  option: Option; choice: number; count: number; unit: number; first: boolean;
  onGuess: (guess: number) => void; onChange: () => void;
}) {
  const tone = tones[choice]!;
  const min = Math.ceil(count / 4);
  const guesses = Array.from({ length: count - min + 1 }, (_, i) => min + i);
  return (
    <>
      <View style={[styles.selected, { backgroundColor: tone.face, borderBottomColor: tone.edge, height: 23 * unit }]}>
        <Prop name={option[0]} size={19 * unit} />
        <Label color={tone.text} size={7.2 * unit} style={styles.shrink}>{option[1]}</Label>
      </View>
      <View style={styles.guess}>
        <Label size={8.6 * unit} face="title" numberOfLines={2} style={{ lineHeight: 10 * unit }}>Hur många röster får det populäraste svaret?</Label>
        <Label size={5.4 * unit}>{first ? 'Vid 2 mot 2 är svaret 2.' : 'Av ' + count + ' spelare'}</Label>
      </View>
      <View style={styles.grid}>
        {guesses.map(num => (
          <Key key={num} id={'guess-' + num} label={'Gissa på ' + num} onPress={() => onGuess(num)}
            slot={styles.third} style={[styles.digit, { height: 22 * unit, borderRadius: 6 * unit }]}>
            <Label face="title" color={ink.chalk} size={13.5 * unit}>{num}</Label>
          </Key>
        ))}
      </View>
      <View style={styles.bottom}>
        <Button label="Ändra mitt val" id="change" icon="back" onPress={onChange} />
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  center: { justifyContent: 'center', alignItems: 'center' },
  shrink: { flexShrink: 1 },
  button: { flexDirection: 'row', gap: 10, paddingHorizontal: 10 },
  primary: { height: 82, borderRadius: 31, borderBottomWidth: 6, backgroundColor: ink.button, borderBottomColor: ink.dark,
    boxShadow: '0px 5px 9px rgba(73,8,26,0.2)' },
  alt: { minHeight: 66 },
  question: { flex: 2, minHeight: 84, justifyContent: 'center' },
  grid: { flexDirection: 'row', justifyContent: 'center', flexWrap: 'wrap', rowGap: 12, columnGap: '3.5%' },
  half: { width: '48.2%' },
  third: { width: '30.9%' },
  cushion: { paddingHorizontal: 8, paddingBottom: 4, borderBottomWidth: 6,
    boxShadow: '0px 6px 9px rgba(121,32,75,0.19), inset 0px 3px 4px rgba(255,255,255,0.5), inset 0px -5px 8px rgba(118,36,66,0.1)' },
  note: { flex: 1, minHeight: 54, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  selected: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10,
    borderRadius: 22, paddingHorizontal: 15, borderBottomWidth: 4 },
  guess: { flexGrow: 2, justifyContent: 'center', gap: 9, paddingVertical: 12 },
  digit: { backgroundColor: ink.key, borderBottomColor: ink.dark, borderBottomWidth: 5,
    boxShadow: '0px 4px 6px rgba(91,17,47,0.2), inset 0px 3px 4px rgba(255,255,255,0.18)' },
  bottom: { flex: 1, minHeight: 66, justifyContent: 'flex-end' },
});
