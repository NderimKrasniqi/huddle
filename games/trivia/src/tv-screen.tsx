import type { TvGameScreenProps } from '@huddle/domain';
import { GameText, useCountdownSeconds, useStageScale } from '@huddle/ui/game-kit';
import { Animated, Image, StyleSheet, View } from 'react-native';
import { TRIVIA_ART } from './art';
import { Entrance, Motion, useEntrance } from './motion';
import type { TriviaQuestion } from './questions';
import { beatOf, QUESTION_SECONDS, REVEAL_SECONDS } from './state';
import { Clock, fonts, Icon, ink, letter, TableText, Wordmark } from './table';
import { Finale } from './tv-finale';
import { SeatRow } from './tv-seats';
import type { TriviaState } from './types';
import { finalStandings, inSeatOrder, scoreboard } from './watching';

export function TriviaTvScreen({ state, players, clockRemainingMs }: TvGameScreenProps<TriviaState>) {
  const scale = useStageScale();
  const rows = scoreboard(state, players);
  const question = state.questions[state.questionIndex];

  return (
    <View style={styles.viewport} pointerEvents="none" focusable={false} testID="trivia-tv-screen">
      <View style={[styles.stage, { transform: [{ scale }] }]}>
        <Image source={TRIVIA_ART.stage} resizeMode="stretch" style={styles.art} accessible={false}
          testID="trivia-tv-world" fadeDuration={0} />
        <Motion>
          {state.phase === 'intro' ? <Intro state={state} /> : state.phase === 'finished' || !question ? (
            <Finale rows={finalStandings(rows)} />
          ) : (
            <View style={styles.stage} testID="trivia-tv-stage-content">
              <Image source={TRIVIA_ART.floor} resizeMode="stretch" style={styles.floor} accessible={false} fadeDuration={0} />
              <Header question={question} state={state} remaining={clockRemainingMs} />
              {state.phase === 'solution' || state.phase === 'reveal'
                ? <Solution question={question} />
                : <Prompt key={state.questionIndex} text={question.text} />}
              <Participation state={state} key={'locks-' + state.questionIndex} />
              <SeatRow rows={inSeatOrder(rows, players)} />
            </View>
          )}
        </Motion>
      </View>
    </View>
  );
}

function Intro({ state }: { state: TriviaState }) {
  const scoring = state.scoring === 'speed' ? 'Faster correct answers earn more' : '100 points per correct answer';
  return (
    <View style={styles.intro}>
      <Entrance><Wordmark size={338} /></Entrance>
      <Entrance delay={120} lift={40} style={styles.introCopy}>
        <TableText weight="display" size={78} tracking={-2}>Read the TV. Answer on your phone.</TableText>
        <TableText size={43} color={ink.pale}>
          {state.questions.length + ' questions   ·   ' + (state.questionSeconds ?? QUESTION_SECONDS) + ' seconds each   ·   ' + scoring}
        </TableText>
      </Entrance>
    </View>
  );
}

function Header({ state, question, remaining }: { state: TriviaState; question: TriviaQuestion; remaining?: number }) {
  const paused = state.revealClock?.paused;
  const seconds = useCountdownSeconds(state.phase === 'question' || state.phase === 'reveal' ? remaining : undefined,
    state.phase === 'question' ? state.questionSeconds ?? QUESTION_SECONDS : state.phase === 'reveal' && !paused ? REVEAL_SECONDS : 0,
    beatOf(state));
  return (
    <View style={styles.header}>
      <Wordmark size={96} />
      <View style={styles.category}>
        <GameText numberOfLines={1} adjustsFontSizeToFit style={styles.topic}>{question.category ?? 'Trivia'}</GameText>
        <TableText size={37}>{'Question ' + (state.questionIndex + 1) + ' of ' + state.questions.length}</TableText>
      </View>
      {state.phase === 'question' ? <Clock tv seconds={seconds} /> : state.phase === 'reveal' ? (
        <View style={styles.countdown}>
          <Icon name={paused ? 'pause' : 'play'} color={ink.gold} size={48} />
          <TableText weight="bold" size={46}>{paused ? 'Paused' : seconds + 's'}</TableText>
        </View>
      ) : <Icon name="lock" size={56} color={ink.gold} />}
    </View>
  );
}

function Prompt({ text }: { text: string }) {
  const size = text.length > 58 ? 86 : text.length > 41 ? 104 : 126;
  return (
    <Entrance lift={32} style={styles.zone}>
      <GameText style={[styles.prompt, { fontSize: size, lineHeight: Math.round(size * 1.07), letterSpacing: -size * 0.035 }]}
        textBreakStrategy="balanced" adjustsFontSizeToFit numberOfLines={text.length > 58 ? 3 : 2}
        align="center" testID="trivia-tv-question">
        {text}
      </GameText>
    </Entrance>
  );
}

function Solution({ question }: { question: TriviaQuestion }) {
  const answer = question.options[question.correctIndex] ?? '';
  const size = Math.min(180, Math.floor(1850 / Math.max(1, answer.length)));
  return (
    <View style={styles.zone} testID="trivia-tv-reveal">
      <Entrance lift={24}>
        <GameText textBreakStrategy="balanced" adjustsFontSizeToFit numberOfLines={2} style={styles.returnPrompt}>
          {question.text}
        </GameText>
      </Entrance>
      <Entrance style={styles.solution}>
        <View style={styles.seal}>
          <TableText size={76} color={ink.deep} weight="black">{letter(question.correctIndex)}</TableText>
        </View>
        <GameText testID="trivia-tv-answer" align="center" adjustsFontSizeToFit numberOfLines={1}
          maxFontSizeMultiplier={1.05} minimumFontScale={0.45} style={[styles.answer, { fontSize: size }]}>
          {answer}
        </GameText>
        <View style={[styles.wing, styles.flourish]}><Icon name="wing" size={106} color={ink.gold} /></View>
      </Entrance>
    </View>
  );
}

function Participation({ state }: { state: TriviaState }) {
  const total = state.standings.length;
  const answered = state.participationCount ?? 0;
  const right = Object.values(state.revealVerdicts ?? {}).filter(Boolean).length;
  const result = state.phase === 'solution' || state.phase === 'reveal';
  const label = result ? right + ' of ' + total + ' got it right'
    : state.phase === 'locked' && answered < total ? 'Time’s up' : undefined;
  return (
    <View style={styles.progress} accessible accessibilityLabel={label ?? answered + ' of ' + total + ' answered'}>
      <View style={styles.line}><View style={styles.diamond} /></View>
      {label ? (
        <Entrance><TableText weight="bold" size={54} color={ink.gold}>{label}</TableText></Entrance>
      ) : (
        <View style={styles.bulbs}>
          {Array.from({ length: total }, (_, i) => <View key={i} style={styles.empty}>{i < answered && <Lock />}</View>)}
        </View>
      )}
      <View style={[styles.line, styles.wing]}><View style={styles.diamond} /></View>
    </View>
  );
}

function Lock() {
  const value = useEntrance(460);
  const scale = value.interpolate({ inputRange: [0, 0.73, 1], outputRange: [0.91, 1.13, 1] });
  const halo = value.interpolate({ inputRange: [0, 1], outputRange: [0.97, 1.65] });
  const opacity = value.interpolate({ inputRange: [0, 1], outputRange: [1, 0] });
  return (
    <>
      <Animated.View style={[styles.ring, { opacity, transform: [{ scale: halo }] }]} />
      <Animated.View style={[styles.lit, { transform: [{ scale }] }]}>
        <Icon name="bulb" size={44} color={ink.deep} />
      </Animated.View>
    </>
  );
}

const styles = StyleSheet.create({
  viewport: { flex: 1, backgroundColor: ink.stage, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  stage: { width: 1920, height: 1080 },
  art: { position: 'absolute', width: 1920, height: 1080 },
  floor: { position: 'absolute', bottom: 0, width: 1920, height: 346 },
  intro: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingBottom: 275 },
  introCopy: { position: 'absolute', bottom: 109, gap: 29 },
  header: { position: 'absolute', top: 50, height: 123, left: 140, right: 140,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  category: { position: 'absolute', width: 800, left: 420, alignItems: 'center' },
  topic: { fontFamily: fonts.bold, fontSize: 56, color: ink.gold, letterSpacing: -1.5, maxWidth: 790 },
  countdown: { flexDirection: 'row', gap: 14, alignItems: 'center' },
  zone: { position: 'absolute', top: 202, left: 172, right: 172, height: 305, justifyContent: 'center', alignItems: 'center' },
  prompt: { fontFamily: fonts.display, color: ink.cream, maxHeight: 305, includeFontPadding: false,
    textShadowColor: 'rgba(0,24,22,0.3)', textShadowOffset: { width: 0, height: 5 }, textShadowRadius: 7 },
  returnPrompt: { fontFamily: fonts.label, fontSize: 54, letterSpacing: -1, textAlign: 'center', color: ink.cream, maxHeight: 130 },
  solution: { height: 264, marginVertical: -34, maxWidth: 1530, flexDirection: 'row',
    justifyContent: 'center', alignItems: 'center', gap: 28 },
  seal: { width: 120, height: 120, borderRadius: 60, backgroundColor: ink.gold, justifyContent: 'center' },
  answer: { color: ink.gold, fontFamily: fonts.show, flexShrink: 1, paddingHorizontal: 10,
    includeFontPadding: false, letterSpacing: -2 },
  flourish: { width: 120, alignItems: 'center' },
  wing: { transform: [{ scaleX: -1 }] },
  progress: { position: 'absolute', top: 525, height: 108, left: 326, right: 326,
    flexDirection: 'row', gap: 41, alignItems: 'center' },
  line: { height: 3, backgroundColor: 'rgba(255,218,121,0.44)', flex: 1, alignItems: 'flex-end', justifyContent: 'center' },
  diamond: { width: 15, height: 15, transform: [{ rotate: '45deg' }], backgroundColor: ink.gold },
  bulbs: { flexDirection: 'row', gap: 22 },
  empty: { width: 70, height: 70, alignItems: 'center', justifyContent: 'center', borderRadius: 35, backgroundColor: ink.cabinet,
    borderWidth: 3, borderColor: 'rgba(146,181,155,0.64)' },
  lit: { width: 70, height: 70, borderRadius: 35, alignItems: 'center', justifyContent: 'center', backgroundColor: ink.gold },
  ring: { width: 70, height: 70, borderRadius: 35, position: 'absolute', borderColor: ink.pale, borderWidth: 4 },
});
