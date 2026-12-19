import { GameText, useCountdownSeconds, useOncePerKey, useSystemReducedMotion } from '@huddle/ui/game-kit';
import type { PhoneGameScreenProps, PhoneSafeAreaInsets } from '@huddle/domain';
import { Image, StyleSheet, View } from 'react-native';
import { TRIVIA_ART } from './art';
import { answerScreen } from './answering';
import { clock, Entrance, fonts, ink, TableText } from './table';
import { PressScale, Surface } from './phone-frame';
import { QUESTION_SECONDS, REVEAL_SECONDS } from './state';
import type { TriviaEvent, TriviaState } from './types';

export function TriviaPhoneScreen({
  state,
  player,
  sendEvent,
  safeAreaInsets,
  hostChromeInsetTop,
  hostChromeInsetBottom,
  clockRemainingMs,
  isHost = false,
  feedback,
  hostNickname,
  onReturnToRoom,
  onLeaveRoom,
}: PhoneGameScreenProps<TriviaState, TriviaEvent>) {
  const reduceMotion = useSystemReducedMotion();
  const device = safeAreaInsets ?? ZERO_INSETS;
  const insets = { ...device, bottom: device.bottom + finiteInset(hostChromeInsetBottom) };
  const chromeTop = finiteInset(hostChromeInsetTop);
  const current = state;
  const seconds = useCountdownSeconds(
    current.phase === 'question' || current.phase === 'reveal' ? clockRemainingMs : undefined,
    current.phase === 'question' ? current.questionSeconds ?? QUESTION_SECONDS : current.phase === 'reveal' ? REVEAL_SECONDS : 0,
    `${current.questionIndex}:${current.phase}`,
  );
  const frame = { insets, chromeTop };
  const ownVerdict = current.phase === 'reveal' ? revealVerdict(current, player.playerId) : undefined;
  const verdictKey = ownVerdict === undefined ? undefined : `${current.questionIndex}:${ownVerdict}`;
  useOncePerKey(verdictKey, () => {
    feedback?.(verdictKey?.endsWith(':right') === true ? 'success' : 'error');
  });

  const count = current.questions.length;
  const last = current.questionIndex + 1 === count;
  const model = answerScreen(state, player.playerId);
  const score = current.standings.find((row) => row.playerId === player.playerId)?.score;
  const progress = (
    <View style={styles.row}>
      <TableText weight="label" size={16} color={ink.pale}>{'Question ' + (current.questionIndex + 1) + ' of ' + count}</TableText>
      <GameText style={styles.clock} testID="trivia-phone-clock" accessibilityLabel={seconds + ' seconds remaining'}>
        {clock(seconds)}
      </GameText>
    </View>
  );
  if (model.kind === 'question') {
    const chosen = model.options.find((item) => item.state === 'lockedIn');
    if (chosen) return (
      <Surface {...frame} testID="trivia-phone-waiting-after-answer">
        {progress}
        <View style={styles.center}>
          <Entrance reduced={reduceMotion}>
            <TableText weight="italic" color={ink.gold} size={38}>Locked in</TableText>
          </Entrance>
          <View style={styles.answer}><KeyText index={chosen.optionIndex} text={chosen.text} /></View>
          <TableText size={18} weight="label" color={ink.pale}>
            {(current.participationCount ?? 1) + ' of ' + current.standings.length + ' answered'}
          </TableText>
        </View>
      </Surface>
    );
    return (
      <Surface {...frame} testID="trivia-phone-screen">
        {progress}
        <View style={styles.center}>
          <TableText weight="label" size={14} color={ink.gold} tracking={2}>{model.category?.toUpperCase()}</TableText>
          <Entrance key={model.questionIndex} reduced={reduceMotion}>
            <TableText size={model.text.length > 78 ? 21 : 25}>{model.text}</TableText>
          </Entrance>
        </View>
        <View style={styles.keys}>
          {model.options.map(({ optionIndex, text }) => (
            <PressScale key={optionIndex} reduceMotion={reduceMotion} style={styles.answer}
              accessibilityLabel={letter(optionIndex) + '. ' + text} testID={'trivia-answer-' + optionIndex}
              onPress={() => {
                feedback?.('select');
                sendEvent({ kind: 'answer', playerId: player.playerId, questionIndex: model.questionIndex, optionIndex });
              }}>
              <KeyText index={optionIndex} text={text} />
            </PressScale>
          ))}
        </View>
      </Surface>
    );
  }
  if (current.phase === 'reveal') {
    const next = last ? 'Show final scores' : 'Next question';
    return (
      <Surface {...frame} testID="trivia-phone-reveal">
        {progress}
        <View style={styles.center}>
          <Entrance reduced={reduceMotion}>
            <TableText weight="italic" size={38} color={ownVerdict === 'right' ? ink.mint : ownVerdict === 'wrong' ? ink.red : ink.gold}>
              {ownVerdict === 'right' ? 'Correct!' : ownVerdict === 'wrong' ? 'Not quite' : ownVerdict === 'missed' ? 'Time’s up' : 'The answer'}
            </TableText>
          </Entrance>
          <TableText size={20}>See the answer on TV.</TableText>
          {score !== undefined ? <TableText size={22} weight="label" color={ink.gold}>{score + ' points'}</TableText> : null}
        </View>
        <TableText size={17} weight="label" color={ink.pale}>
          {(last ? 'Final scores' : 'Next question') + ' in ' + seconds + 's'}
        </TableText>
        {isHost ? (
          <PressScale testID="trivia-phone-next" reduceMotion={reduceMotion} accessibilityLabel={next}
            style={styles.button} onPress={() => sendEvent({ kind: 'advance', playerId: player.playerId, questionIndex: current.questionIndex, phase: 'reveal' })}>
            <TableText weight="label" size={20} color={ink.deep}>{next}</TableText>
          </PressScale>
        ) : null}
      </Surface>
    );
  }
  if (current.phase === 'finished') {
    const place = finishingPlace(current, player.playerId);
    return (
      <Surface {...frame} testID="trivia-phone-finished">
        <View style={styles.center}>
          <TableText weight="italic" color={ink.gold} size={36}>
            {place?.rank === 1 && place.of > 1 && place.score > 0 ? place.shared ? 'It’s a tie!' : 'You won!' : 'Final score'}
          </TableText>
          {place && place.of > 1 ? (
            <View style={styles.medal} testID="trivia-phone-place">
              <Image source={TRIVIA_ART.laurel} style={styles.wreath} resizeMode="contain" accessible={false} />
              <TableText size={36} weight="italic" color={ink.gold}>{ordinal(place.rank)}</TableText>
            </View>
          ) : null}
          {place ? <TableText size={26}>{place.score + ' points'}</TableText> : null}
          {!isHost ? <TableText size={17} color={ink.pale} weight="label">{(hostNickname ?? 'The host') + ' chooses what’s next.'}</TableText> : null}
        </View>
        {onReturnToRoom ? (
          <PressScale testID="runtime-back-to-lobby" onPress={onReturnToRoom} reduceMotion={reduceMotion}
            accessibilityLabel="Back to Huddle" style={styles.button}>
            <TableText weight="label" size={20} color={ink.deep}>Back to Huddle</TableText>
          </PressScale>
        ) : null}
        {onLeaveRoom ? (
          <PressScale testID="runtime-leave-room" onPress={onLeaveRoom} reduceMotion={reduceMotion}
            accessibilityLabel="Leave room" style={styles.leave}>
            <TableText size={18} weight="label">Leave room</TableText>
          </PressScale>
        ) : null}
      </Surface>
    );
  }
  return (
    <Surface {...frame} testID={'trivia-phone-' + current.phase}>
      <View style={styles.center}>
        <TableText weight="italic" size={38} color={ink.gold}>{current.phase === 'intro' ? 'Get ready' : 'Watch the TV'}</TableText>
        <TableText size={22}>{current.phase === 'intro' ? 'Choose one answer on your phone.' : model.line}</TableText>
        <TableText weight="label" size={18} color={ink.pale}>{count + ' questions'}</TableText>
      </View>
    </Surface>
  );
}

function letter(index: number) {
  return String.fromCharCode(65 + index);
}

function KeyText({ index, text }: { readonly index: number; readonly text: string }) {
  return (
    <>
      <View style={styles.letter}><TableText weight="italic" size={25} color={ink.felt}>{letter(index)}</TableText></View>
      <GameText style={styles.answerText}>{text}</GameText>
    </>
  );
}

function revealVerdict(state: TriviaState, playerId: string) {
  const right = state.revealVerdicts?.[playerId];
  if (right === undefined) return undefined;
  if (right) return 'right';
  return state.revealAnswered?.[playerId] === false ? 'missed' : 'wrong';
}

function finishingPlace(state: TriviaState, playerId: string) {
  const own = state.standings.find((standing) => standing.playerId === playerId);
  if (!own) return undefined;
  const ahead = state.standings.filter((standing) => standing.score > own.score).length;
  const level = state.standings.filter((standing) => standing.score === own.score).length;
  return { rank: ahead + 1, of: state.standings.length, score: own.score, shared: level > 1 };
}

function ordinal(rank: number): string {
  const tens = rank % 100;
  if (tens >= 11 && tens <= 13) return `${rank}th`;
  return `${rank}${['th', 'st', 'nd', 'rd'][rank % 10] ?? 'th'}`;
}

const ZERO_INSETS: PhoneSafeAreaInsets = { top: 0, right: 0, bottom: 0, left: 0 };

function finiteInset(value: number | undefined): number {
  return value !== undefined && Number.isFinite(value) && value > 0 ? value : 0;
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  clock: { fontSize: 24, fontFamily: fonts.label, color: ink.gold, fontVariant: ['tabular-nums'] },
  center: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', gap: 18, paddingVertical: 8 },
  keys: { gap: 12 },
  answer: { width: '100%', minHeight: 76, flexDirection: 'row', alignItems: 'center', gap: 18,
    paddingRight: 16, paddingVertical: 14, borderRadius: 8, backgroundColor: ink.cream },
  letter: { width: 62, borderRightWidth: 1, borderColor: 'rgba(5,60,51,0.3)' },
  answerText: { flex: 1, fontSize: 20, fontFamily: fonts.label, color: ink.deep },
  button: { minHeight: 60, borderRadius: 8, backgroundColor: ink.gold, justifyContent: 'center', paddingHorizontal: 10 },
  leave: { minHeight: 48, justifyContent: 'center' },
  medal: { width: 210, height: 150, alignItems: 'center', justifyContent: 'center' },
  wreath: { position: 'absolute', width: 210, height: 150 },
});
