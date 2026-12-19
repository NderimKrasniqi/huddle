import type { TvGameScreenProps } from '@huddle/domain';
import { GameText, useCountdownSeconds, useStageScale, useSystemReducedMotion } from '@huddle/ui/game-kit';
import { Image, StyleSheet, View } from 'react-native';
import { TRIVIA_ART } from './art';
import { INTRO_SECONDS, QUESTION_SECONDS, REVEAL_SECONDS } from './state';
import { clock, Entrance, fonts, ink, TableText, Wordmark } from './table';
import type { TriviaState } from './types';
import { watchedScreen, type WatchedScreen } from './watching';

type Results = Extract<WatchedScreen, { kind: 'finished' | 'reveal' }>;

export function TriviaTvScreen({ state, players, clockRemainingMs, hostNickname }: TvGameScreenProps<TriviaState>) {
  const scale = useStageScale();
  const reduced = useSystemReducedMotion();
  const { phase, questionIndex } = state;
  const duration = phase === 'intro' ? INTRO_SECONDS : phase === 'question' ? state.questionSeconds ?? QUESTION_SECONDS
    : phase === 'reveal' ? REVEAL_SECONDS : 0;
  const beat = questionIndex + ':' + phase;
  const seconds = useCountdownSeconds(phase !== 'finished' ? clockRemainingMs : undefined, duration, beat);
  const screen = watchedScreen(state, players, seconds * 1000);

  return (
    <View style={styles.viewport} pointerEvents="none" focusable={false} testID="trivia-tv-screen">
      <View style={[styles.stage, { transform: [{ scale }] }]}>
        <Image source={TRIVIA_ART.stage} resizeMode="stretch" style={styles.felt} accessible={false} testID="trivia-tv-world" />
        <Wordmark tv />
        <View style={styles.content} testID="trivia-tv-stage-content">
          <Entrance key={beat} reduced={reduced}>
            {screen.kind === 'intro' ? (
              <View style={styles.question}>
                <TableText weight="label" size={40} color={ink.gold} tracking={6}>{screen.questionCount + ' QUESTIONS'}</TableText>
                <TableText size={96}>Choose an answer on your phone</TableText>
                <TableText weight="label" size={44} color={ink.pale}>{state.scoring === 'speed' ? 'Faster correct answers earn more points' : '100 points for each correct answer'}</TableText>
              </View>
            ) : screen.kind === 'question' ? (
              <View style={styles.question}>
                <TableText weight="label" size={40} color={ink.gold} tracking={6}>{screen.category?.toUpperCase()}</TableText>
                <GameText style={[styles.prompt, { fontSize: screen.text.length > 65 ? 78 : 90 }]}
                  adjustsFontSizeToFit numberOfLines={4} minimumFontScale={0.65} align="center" testID="trivia-tv-question">
                  {screen.text}
                </GameText>
              </View>
            ) : <ResultsBoard screen={screen} />}
          </Entrance>
        </View>
        {screen.kind === 'question' ? (
          <View style={styles.footer}>
            <View style={styles.progress}>
              <View style={[styles.remaining, { width: (100 * Math.min(1, seconds / Math.max(1, duration))) + '%' as `${number}%` }]} />
            </View>
            <View style={styles.stats}>
              <GameText style={styles.stat}>{'Question ' + screen.questionNumber + ' of ' + screen.questionCount}</GameText>
              <GameText style={styles.clock} testID="trivia-tv-clock">{clock(seconds)}</GameText>
              <GameText style={[styles.stat, styles.right]}>{screen.answered + ' of ' + screen.playerCount + ' answered'}</GameText>
            </View>
          </View>
        ) : (
          <TableText size={36} weight="label" color={ink.pale}>
            {screen.kind === 'finished' ? (hostNickname ?? 'The host') + ' can bring everyone back to Huddle'
              : (screen.kind === 'intro' ? 'First question in ' : screen.questionNumber === screen.questionCount ? 'Final scores in ' : 'Next question in ') + seconds + 's'}
          </TableText>
        )}
      </View>
    </View>
  );
}

function ResultsBoard({ screen }: { readonly screen: Results }) {
  const rows = screen.kind === 'finished' ? screen.standings : screen.scoreboard;
  const columns = rows.length > 5 ? [rows.slice(0, 5), rows.slice(5)] : [rows];
  return (
    <View style={styles.board} testID={'trivia-tv-' + screen.kind}>
      {screen.kind === 'finished' ? (
        <View style={styles.victory}>
          <Image source={TRIVIA_ART.laurel} style={styles.medal} resizeMode="contain" accessible={false} />
          <GameText numberOfLines={1} adjustsFontSizeToFit style={styles.headline}>{screen.headline}</GameText>
        </View>
      ) : (
        <View style={styles.reveal}>
          <TableText size={34} weight="label" color={ink.gold} tracking={5}>CORRECT ANSWER</TableText>
          <GameText numberOfLines={2} adjustsFontSizeToFit style={styles.headline}>
            {screen.options.find((item) => item.correct)?.text}
          </GameText>
        </View>
      )}
      <View style={styles.scores}>
        {columns.map((column, i) => (
          <View key={i} style={styles.column}>
            {column.map((row) => {
              const rank = rows.findIndex((other) => other.score === row.score) + 1;
              return (
                <View key={row.playerId} style={styles.score}>
                  <GameText style={styles.rank}>{rank}</GameText>
                  <GameText numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.64}
                    style={[styles.player, row.away && styles.away]}>{row.nickname}</GameText>
                  {row.gain ? <TableText weight="label" size={32} color={ink.mint}>{'+' + row.gain}</TableText> : null}
                  <TableText weight="label" size={43}>{row.score}</TableText>
                </View>
              );
            })}
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  viewport: { flex: 1, backgroundColor: ink.deep, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  stage: { width: 1920, height: 1080, paddingVertical: 76, paddingHorizontal: 182 },
  felt: { position: 'absolute', width: 1920, height: 1080, left: 0, top: 0 },
  content: { flex: 1, justifyContent: 'center' },
  question: { gap: 42, paddingHorizontal: 38 },
  prompt: { color: ink.cream, fontFamily: fonts.serif, maxHeight: 510 },
  footer: { gap: 18 },
  progress: { backgroundColor: 'rgba(255,245,220,0.2)', height: 6 },
  remaining: { height: 6, backgroundColor: ink.gold },
  stats: { flexDirection: 'row', alignItems: 'center' },
  stat: { flex: 1, fontSize: 41, color: ink.cream, fontFamily: fonts.label },
  right: { textAlign: 'right' },
  clock: { fontSize: 64, color: ink.gold, fontFamily: fonts.label, fontVariant: ['tabular-nums'] },
  board: { gap: 34 },
  victory: { flexDirection: 'row', alignItems: 'center', gap: 32, justifyContent: 'center' },
  medal: { width: 170, height: 126 },
  reveal: { gap: 8 },
  headline: { color: ink.cream, fontFamily: fonts.italic, fontSize: 76, textAlign: 'center', flexShrink: 1, paddingHorizontal: 12 },
  scores: { flexDirection: 'row', gap: 80, justifyContent: 'center' },
  column: { width: 730 },
  score: { height: 86, borderBottomWidth: 2, borderColor: 'rgba(244,205,125,0.35)', gap: 18, flexDirection: 'row', alignItems: 'center' },
  rank: { fontFamily: fonts.italic, color: ink.gold, fontSize: 38, width: 60 },
  player: { fontSize: 40, fontFamily: fonts.label, color: ink.cream, flex: 1 },
  away: { opacity: 0.72 },
});
