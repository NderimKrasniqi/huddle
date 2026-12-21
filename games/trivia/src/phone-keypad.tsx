import { GameText } from '@huddle/ui/game-kit';
import { useState } from 'react';
import { Image, Platform, StyleSheet, useWindowDimensions, View } from 'react-native';
import { TRIVIA_ART } from './art';
import { Entrance } from './motion';
import { PressScale } from './phone-frame';
import type { TriviaQuestion } from './questions';
import { fonts, Icon, ink, letter, TableText } from './table';

const colors = [ink.green, ink.coral, ink.purple, ink.blue];

export function Letter({ index, size }: { index: number; size: number }) {
  return (
    <View style={[styles.letter, { width: size, height: size, borderRadius: size / 2, backgroundColor: colors[index] }]}>
      <GameText maxFontSizeMultiplier={1.08} style={[styles.initial, { fontSize: Math.round(size * 0.6) }]}>
        {letter(index)}
      </GameText>
    </View>
  );
}

export function Keypad({ question, progress, onChoose }: {
  question: TriviaQuestion;
  progress: string;
  onChoose: (index: number) => void;
}) {
  const [peek, setPeek] = useState(false);
  const { width, height } = useWindowDimensions();
  const short = height < 670;
  const unit = Math.min(width, height * 0.5, 460);
  const keyWidth = (Math.min(width, 520) - 44) * 0.48 - 14;
  const toggle = peek ? 'Hide question' : 'Show question';
  return (
    <>
      <View style={[styles.prompt, short && styles.compactPrompt]}>
        <Entrance key={String(peek)} lift={8}>
          {peek ? (
            <GameText style={[styles.question, { fontSize: short ? 20 : question.text.length > 58 ? 23 : 28 }]}
              testID="trivia-phone-question" accessibilityLiveRegion="polite">
              {question.text}
            </GameText>
          ) : (
            <View style={styles.heading}>
              <TableText size={20} color={ink.gold}>{progress}</TableText>
              <GameText style={[styles.category, short && styles.smallCategory]} numberOfLines={2} adjustsFontSizeToFit>
                {question.category ?? 'Trivia'}
              </GameText>
            </View>
          )}
        </Entrance>
      </View>
      <Entrance lift={14} style={styles.grid}>
        {question.options.map((text, index) => {
          const small = text.length > 8;
          const size = text.length > 20 ? 19 : small ? 23 : text.length > 5 ? 26 : 31;
          // Web has no adjustsFontSizeToFit. Reserve space for the longest word and allow wrapping.
          const longest = Math.max(...text.split(' ').map(word => word.length));
          const fontSize = Platform.OS === 'web' ? Math.min(size, Math.max(16, keyWidth / (longest * 0.59))) : size;
          return (
            <PressScale key={index} label={letter(index) + '. ' + text} testID={'trivia-answer-' + index}
              onPress={() => onChoose(index)} slot={styles.slot}
              style={[styles.key, { minHeight: short ? 110 : Math.max(130, unit * 0.43) }]}>
              <Image source={TRIVIA_ART.key} resizeMode="stretch" accessible={false} fadeDuration={0} style={styles.keyFace} />
              <View style={[styles.keyContent, { gap: small || short ? 7 : 14 }]}>
                <Letter index={index} size={Math.round(unit * (small ? 0.13 : 0.16))} />
                <GameText style={[styles.option, { fontSize }]} adjustsFontSizeToFit
                  maxFontSizeMultiplier={1.3} numberOfLines={Platform.OS === 'web' ? undefined : Math.min(4, text.split(' ').length)}>
                  {text}
                </GameText>
              </View>
            </PressScale>
          );
        })}
      </Entrance>
      <PressScale label={toggle} testID="trivia-phone-toggle-question" expanded={peek}
        onPress={() => setPeek(!peek)} style={[styles.peek, { minHeight: unit * 0.19 }]}>
        <Icon name="eye" size={30} color={ink.gold} />
        <TableText size={23}>{toggle}</TableText>
      </PressScale>
    </>
  );
}

const styles = StyleSheet.create({
  prompt: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', paddingVertical: 18, minHeight: 125 },
  compactPrompt: { paddingVertical: 8, minHeight: 80 },
  smallCategory: { fontSize: 26 },
  heading: { alignItems: 'center', gap: 5 },
  category: { fontFamily: fonts.display, color: ink.cream, fontSize: 35, letterSpacing: -1, textAlign: 'center' },
  question: { fontFamily: fonts.display, color: ink.cream, letterSpacing: -0.5, textAlign: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 19, justifyContent: 'space-between', paddingBottom: 8 },
  slot: { width: '48%', backgroundColor: ink.brass, borderRadius: 22, paddingBottom: 6 },
  key: { flexGrow: 1, backgroundColor: ink.cream, borderRadius: 22, overflow: 'hidden', justifyContent: 'center' },
  keyContent: { alignItems: 'center', paddingHorizontal: 7, paddingVertical: 12 },
  keyFace: { position: 'absolute', width: '100%', height: '100%', top: 0, left: 0 },
  letter: { alignItems: 'center', justifyContent: 'center' },
  initial: { fontFamily: fonts.black, color: ink.cream, includeFontPadding: false },
  option: { color: ink.deep, fontFamily: fonts.bold, textAlign: 'center', letterSpacing: -0.6 },
  peek: { marginTop: 10, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 10, paddingVertical: 12 },
});
