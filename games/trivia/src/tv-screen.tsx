import type { TvGameScreenProps } from '@huddle/domain';
import { GameText, useCountdownSeconds, useStageScale } from '@huddle/ui/game-kit';
import { useContext, useEffect, useState } from 'react';
import { Animated, Easing, Image, StyleSheet, View } from 'react-native';
import { TRIVIA_ART } from './art';
import { Entrance, Motion, MotionEnabled, SceneChange, useEntrance } from './motion';
import { useStageSound } from './sounds';
import { beatOf, COUNTDOWN_SECONDS, QUESTION_SECONDS } from './state';
import { Clock, fonts, Icon, ink, letter, TableText } from './table';
import { Finale } from './tv-finale';
import { Practice, Ready } from './tv-opening';
import { SeatRow } from './tv-seats';
import type { TriviaState } from './types';
import { finalStandings, inSeatOrder, scoreboard, type ScoreRow } from './watching';

export function TriviaTvScreen(props: TvGameScreenProps<TriviaState>) {
  const scale = useStageScale();
  const { state, players, clockRemainingMs } = props;
  const { phase } = state;
  const rows = scoreboard(state, players);
  const seats = inSeatOrder(rows, players);
  const timed = phase === 'question' || phase === 'countdown';
  const seconds = useCountdownSeconds(timed ? clockRemainingMs : undefined,
    phase === 'countdown' ? COUNTDOWN_SECONDS : timed ? state.questionSeconds ?? QUESTION_SECONDS : 0, beatOf(state));
  useStageSound(props, seconds);
  return (
    <View style={styles.viewport} pointerEvents="none" focusable={false} testID="trivia-tv-screen">
      <View style={[styles.stage, { transform: [{ scale }] }]}>
        <Image source={TRIVIA_ART.stage} style={[styles.stage, styles.beams]} accessible={false} testID="trivia-tv-world" fadeDuration={0} />
        <Motion>
          <Spotlights />
          <SceneChange scene={phase === 'countdown' ? 'ready' : timed || phase === 'locked' || phase === 'reveal' ? 'q' + state.questionIndex : phase}>
            {phase === 'practice' ? <Practice state={state} />
              : phase === 'ready' || phase === 'countdown' ? <Ready rows={seats} count={phase === 'countdown' ? Math.max(1, seconds) : undefined} />
              : phase === 'finished' ? <Finale rows={finalStandings(rows)} />
              : <Question key={state.questionIndex} state={state} rows={seats} seconds={seconds} />}
          </SceneChange>
        </Motion>
      </View>
    </View>
  );
}

function Spotlights() {
  const light = useEntrance(1000);
  const scaleX = light.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] });
  return <Animated.Image source={TRIVIA_ART.beams} style={[styles.stage, styles.beams, { opacity: light, transform: [{ scaleX }] }]} fadeDuration={0} />;
}

function balancedPrompt(text: string) {
  const count = text.length <= 22 ? 1 : text.length <= 46 ? 2 : 3;
  const words = text.split(' ');
  const lines: string[] = [];
  for (let remaining = count; remaining > 1; remaining--) {
    const target = words.join(' ').length / remaining;
    let length = 0;
    let split = 1;
    for (const [i, word] of words.entries()) {
      if (length + word.length / 2 > target) break;
      length += word.length + 1;
      split = i + 1;
    }
    lines.push(words.splice(0, split).join(' '));
  }
  return [...lines, words.join(' ')].join('\n');
}

function Question({ state, rows, seconds }: { state: TriviaState; rows: ScoreRow[]; seconds: number }) {
  const { phase, questionIndex, questions } = state;
  const question = questions[questionIndex]!;
  const reveal = phase === 'reveal';
  const motion = useContext(MotionEnabled);
  const [focus] = useState(() => new Animated.Value(reveal ? 1 : 0));
  useEffect(() => {
    if (!reveal) return;
    if (!motion) {
      focus.setValue(1);
      return;
    }
    const slide = Animated.timing(focus, { toValue: 1, duration: 425, easing: Easing.bezier(0.77, 0, 0.175, 1), useNativeDriver: true });
    slide.start();
    return () => slide.stop();
  }, [focus, motion, reveal]);
  const translateY = focus.interpolate({ inputRange: [0, 1], outputRange: [0, -304] });
  const scale = focus.interpolate({ inputRange: [0, 1], outputRange: [1, 0.48] });
  const length = question.text.length;
  const size = length > 68 ? 94 : length > 51 ? 105 : length > 40 ? 117 : length > 31 ? 129 : 138;
  const locked = state.participationCount ?? 0;
  return (
    <View style={StyleSheet.absoluteFill} testID="trivia-tv-stage-content">
      <View style={styles.header}>
        <GameText style={styles.label} maxFontSizeMultiplier={1.06}>
          {'Question ' + (questionIndex + 1)}<GameText style={styles.muted}>{' of ' + questions.length}</GameText>
        </GameText>
        {phase === 'question' && <Clock seconds={seconds} tv />}
        {state.revealClock?.paused && <TableText size={46} color={ink.gold}>Paused</TableText>}
      </View>
      <Animated.View style={[styles.zone, { transform: [{ translateY }, { scale }] }]}>
        <Entrance lift={46}>
          <GameText numberOfLines={3} adjustsFontSizeToFit maxFontSizeMultiplier={1} align="center" textBreakStrategy="balanced"
            style={[styles.prompt, { fontSize: size, letterSpacing: -size * 0.036 }, reveal && styles.muted]}>
            {balancedPrompt(question.text)}
          </GameText>
        </Entrance>
      </Animated.View>
      {reveal ? (
        <Solution answer={question.options[question.correctIndex]!} index={question.correctIndex} rows={rows} />
      ) : (
        <Entrance delay={120} lift={16} style={styles.receipt}>
          <View style={styles.dots}>
            {rows.map((row, i) => <View key={row.playerId} style={styles.dot}>{i < locked && <Entrance style={styles.lit} />}</View>)}
          </View>
          <TableText size={48} color={ink.pale}>{locked === rows.length ? 'All locked in'
            : phase === 'locked' ? 'Time’s up' : locked + ' of ' + rows.length + ' locked in'}</TableText>
        </Entrance>
      )}
    </View>
  );
}

function Solution({ answer, index, rows }: { answer: string; index: number; rows: ScoreRow[] }) {
  const stamp = useEntrance(440, 240);
  const rotate = stamp.interpolate({ inputRange: [0, 1], outputRange: ['-18deg', '0deg'] });
  const scale = stamp.interpolate({ inputRange: [0, 0.74, 1], outputRange: [0.7, 1.09, 1] });
  const correct = rows.filter(row => row.gain > 0).length;
  return (
    <>
      <Entrance delay={260} style={styles.answerRow}>
        <Animated.View style={[styles.seal, { transform: [{ rotate }, { scale }] }]}>
          <TableText size={91} weight="display" color={ink.deep}>{letter(index)}</TableText>
        </Animated.View>
        <GameText style={[styles.answer, { fontSize: answer.length > 8 ? 163 : 192 }]}
          maxFontSizeMultiplier={1} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.36} align="center">{answer}</GameText>
        <Icon name="wing" size={91} color={ink.gold} />
      </Entrance>
      <Entrance delay={395} lift={16} style={styles.stat}>
        <View style={styles.line} />
        <TableText size={49} color={ink.pale}>{correct + ' of ' + rows.length + ' got it right'}</TableText>
        <View style={styles.line} />
      </Entrance>
      <SeatRow rows={rows} />
    </>
  );
}

const styles = StyleSheet.create({
  viewport: { flex: 1, backgroundColor: ink.stage, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  stage: { width: 1920, height: 1080 },
  beams: { position: 'absolute' },
  header: { position: 'absolute', top: 0, height: 170, left: 130, right: 130,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  label: { fontFamily: fonts.bold, fontSize: 50, color: ink.cream, letterSpacing: -1 },
  muted: { color: ink.pale },
  zone: { position: 'absolute', top: 162, left: 148, right: 148, height: 724, justifyContent: 'center' },
  prompt: { fontFamily: fonts.display, color: ink.cream, includeFontPadding: false, textShadowColor: 'rgba(0,24,22,0.15)',
    textShadowOffset: { width: 0, height: 4 }, textShadowRadius: 3 },
  receipt: { position: 'absolute', top: 864, height: 108, width: '100%', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 36 },
  dots: { flexDirection: 'row', gap: 20 },
  dot: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center', borderRadius: 16,
    backgroundColor: ink.deep, borderWidth: 3, borderColor: 'rgba(158,213,188,0.52)' },
  lit: { width: 31, height: 31, borderRadius: 16, backgroundColor: ink.gold, borderWidth: 3, borderColor: ink.cream },
  answerRow: { position: 'absolute', top: 319, height: 259, left: 134, right: 134, flexDirection: 'row',
    alignItems: 'center', justifyContent: 'center', gap: 32 },
  seal: { width: 141, height: 141, borderRadius: 71, backgroundColor: ink.gold, justifyContent: 'center' },
  answer: { color: ink.gold, fontFamily: fonts.show, flexShrink: 1, paddingHorizontal: 10, includeFontPadding: false, letterSpacing: -2 },
  stat: { position: 'absolute', top: 599, width: '100%', flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 27 },
  line: { height: 3, width: 150, backgroundColor: 'rgba(255,218,121,0.52)' },
});
