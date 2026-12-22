import { GameText } from '@huddle/ui/game-kit';
import { useContext, useEffect, useState } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { easeOut, Entrance, MotionEnabled, useLoop } from './motion';
import { PressScale } from './phone-frame';
import { fonts, Icon, ink, letter } from './table';

const colors = [ink.green, ink.coral, ink.purple, ink.blue];
const face = {
  idle: [ink.cream, ink.shadow], dim: [ink.cream, ink.shadow],
  chosen: [ink.chosen, ink.chosenEdge], yes: [ink.yes, ink.yesEdge], no: [ink.no, ink.noEdge],
} as const;

type PadProps = {
  unit: number;
  height: number;
  options: readonly string[];
  round: number;
  chosen?: number;
  correct?: number;
  disabled: boolean;
  onChoose: (index: number) => void;
};

export function Keypad(props: PadProps) {
  return (
    <View style={[styles.grid, { gap: props.unit * 0.035 }]}>
      {[0, 2].map(start => (
        <View key={start} style={[styles.pair, { gap: props.unit * 0.032 }]}>
          <Answer {...props} index={start} />
          <Answer {...props} index={start + 1} />
        </View>
      ))}
    </View>
  );
}

function Answer({ unit, height, index, options, round, chosen, correct, onChoose, disabled }: PadProps & { index: number }) {
  const practice = round < 0;
  const text = options[index]!;
  const selected = chosen === index;
  const mode = correct === index ? 'yes' : selected ? correct === undefined ? 'chosen' : 'no' : disabled ? 'dim' : 'idle';
  const [backgroundColor, edge] = face[mode];
  const mark = mode === 'yes' ? 'check' : mode === 'no' ? 'close' : mode === 'chosen' ? 'lock' : undefined;
  const size = Math.min(unit * 0.137, height * 0.33);
  const borderRadius = unit * 0.051;
  const fontSize = Math.min(unit * (text.length > 16 ? 0.049 : text.length > 8 ? 0.055 : 0.064), height * 0.175);
  const [fade] = useState(() => new Animated.Value(1));
  const [pop] = useState(() => new Animated.Value(1));
  const motion = useContext(MotionEnabled);
  useEffect(() => {
    const target = mode === 'dim' ? 0.42 : 1;
    if (!motion) {
      fade.setValue(target);
      pop.setValue(1);
      return;
    }
    pop.setValue(mark ? 0 : 1);
    const change = Animated.parallel([
      Animated.timing(fade, { toValue: target, duration: 180, useNativeDriver: true }),
      Animated.timing(pop, { toValue: 1, duration: 280, easing: easeOut, useNativeDriver: true }),
    ]);
    change.start();
    return () => change.stop();
  }, [fade, mark, mode, motion, pop]);
  const scale = pop.interpolate({ inputRange: [0, 0.85, 1], outputRange: [0.93, 1.05, 1] });
  const label = letter(index) + '. ' + text + (mode === 'yes' ? ', correct answer' : mode === 'no' ? ', incorrect' : '');
  return (
    <Entrance style={styles.slot} delay={(practice ? 260 : 65) + index * 36} lift={height * 0.12}>
      <Animated.View style={{ opacity: fade, transform: [{ scale }] }}>
        <PressScale label={label} testID={(practice ? 'trivia-practice-' : 'trivia-answer-') + index}
          disabled={disabled} selected={selected} onPress={() => onChoose(index)}
          slot={{ borderRadius, backgroundColor: edge, paddingBottom: 4 }}
          style={[styles.key, { backgroundColor, borderRadius, height, gap: Math.min(height * 0.08, 16) }]}>
          <View style={[styles.circle, { width: size, height: size, backgroundColor: colors[index] }]}>
            <GameText maxFontSizeMultiplier={1} style={[styles.letter, { fontSize: size * 0.54 }]}>{letter(index)}</GameText>
          </View>
          <Entrance key={round} delay={index * 36} lift={6} style={styles.value}>
            <GameText align="center" style={[styles.text, { fontSize, maxHeight: height * 0.48 }]}
              numberOfLines={Math.min(3, text.split(' ').length)} adjustsFontSizeToFit minimumFontScale={0.55}
              maxFontSizeMultiplier={1.16}>{text}</GameText>
          </Entrance>
          {mark && <View style={styles.mark}><Icon name={mark} size={unit * 0.055} color={ink.deep} /></View>}
          {practice && index === 1 && !disabled && <Hint />}
        </PressScale>
      </Animated.View>
    </Entrance>
  );
}

function Hint() {
  const phase = useLoop(2200);
  const opacity = phase.interpolate({ inputRange: [0, 0.09, 0.28, 0.52, 0.72, 1], outputRange: [0, 0, 1, 1, 0, 0] });
  const translateY = phase.interpolate({ inputRange: [0, 0.28, 0.55, 1], outputRange: [24, 0, 0, 24] });
  const scale = phase.interpolate({ inputRange: [0, 0.5, 0.78, 1], outputRange: [0.85, 0.85, 1.55, 1.55] });
  const wave = phase.interpolate({ inputRange: [0, 0.49, 0.55, 0.78, 1], outputRange: [0, 0, 1, 0, 0] });
  return (
    <View pointerEvents="none" style={styles.hint}>
      <Animated.View style={[styles.wave, { opacity: wave, transform: [{ scale }] }]} />
      <Animated.View style={[styles.tap, { opacity, transform: [{ translateY }] }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { width: '100%' },
  pair: { flexDirection: 'row' },
  slot: { flex: 1, minWidth: 0 },
  key: { justifyContent: 'center', alignItems: 'center', paddingHorizontal: 6 },
  circle: { alignItems: 'center', justifyContent: 'center', borderRadius: 60 },
  letter: { color: ink.white, fontFamily: fonts.display, includeFontPadding: false },
  value: { width: '100%' },
  text: { color: ink.stage, fontFamily: fonts.display, letterSpacing: -0.5, includeFontPadding: false },
  mark: { position: 'absolute', top: 10, right: 11 },
  hint: { position: 'absolute', top: '39%', right: '10%', alignItems: 'center', justifyContent: 'center' },
  tap: { width: 31, height: 31, borderRadius: 18, borderWidth: 4, borderColor: ink.white, backgroundColor: 'rgba(6,56,47,0.6)' },
  wave: { width: 45, height: 45, position: 'absolute', borderRadius: 25, borderWidth: 4, borderColor: ink.green },
});
