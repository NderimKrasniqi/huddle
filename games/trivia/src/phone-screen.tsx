import type { GamePlayer, PhoneGameScreenProps } from '@huddle/domain';
import { AvatarPortrait, GameText, useCountdownSeconds, useOncePerKey } from '@huddle/ui/game-kit';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { finishLabel, personalResult } from './answering';
import { Entrance } from './motion';
import { PressScale, Surface } from './phone-frame';
import { Keypad, Letter } from './phone-keypad';
import { beatOf, QUESTION_SECONDS, REVEAL_SECONDS } from './state';
import { Clock, fonts, Icon, ink, TableText, Wordmark } from './table';
import type { TriviaEvent, TriviaState } from './types';

type Props = PhoneGameScreenProps<TriviaState, TriviaEvent>;

export function TriviaPhoneScreen(props: Props) {
  const { state, player, feedback, sendEvent, clockRemainingMs } = props;
  const short = useWindowDimensions().height < 680;
  const { phase, questionIndex, questions } = state;
  const result = personalResult(state, player.playerId);
  const question = questions[questionIndex];
  const verdict = result?.verdict;
  const points = phase === 'reveal';
  const answering = phase === 'question' && result?.chosen === undefined;
  const seconds = useCountdownSeconds(phase === 'question' || points ? clockRemainingMs : undefined,
    phase === 'question' ? state.questionSeconds ?? QUESTION_SECONDS : points && !state.revealClock?.paused ? REVEAL_SECONDS : 0,
    beatOf(state));
  useOncePerKey(verdict && questionIndex + ':' + verdict, () => feedback?.(verdict === 'right' ? 'success' : 'error'));

  const page = !result ? 'watching' : phase === 'intro' || phase === 'finished' ? phase
    : verdict ? 'reveal' : answering ? 'screen' : 'waiting-after-answer';

  return (
    <Surface insets={props.safeAreaInsets} chromeTop={props.hostChromeInsetTop} chromeBottom={props.hostChromeInsetBottom}
      page={questionIndex + ':' + page} testID={'trivia-phone-' + page}>
      {phase === 'finished' ? <FinalScore {...props} score={result?.score} /> : phase === 'intro' ? (
        <>
          <Entrance style={[styles.center, short && styles.compact]}>
            <Wordmark size={short ? 50 : 68} />
            <AvatarPortrait onOpenMenu={props.onOpenMenu} outlineColor={ink.cream} avatarId={player.avatar} size={short ? 116 : 160} displayName={player.nickname} />
            <Heading text={'Ready, ' + player.nickname + '?'} lines={3} />
            <TableText size={22} color={ink.pale}>Tap one answer per question.</TableText>
          </Entrance>
          <EyesUp />
        </>
      ) : !result || !question ? (
        <View style={styles.center}>
          <AvatarPortrait avatarId={player.avatar} displayName={player.nickname} onOpenMenu={props.onOpenMenu} />
          <Heading text="Watch the TV" />
          <TableText size={21}>You’re in from the next game.</TableText>
        </View>
      ) : (
        <>
          <Identity onOpenMenu={props.onOpenMenu} player={player} score={result.score} seconds={phase === 'question' ? seconds : undefined} />
          {answering ? (
            <Keypad question={question} progress={'Question ' + (questionIndex + 1) + ' of ' + questions.length}
              onChoose={(optionIndex) => {
                feedback?.('select');
                sendEvent({ kind: 'answer', playerId: player.playerId, questionIndex, optionIndex });
              }} />
          ) : (
            <>
              <View style={styles.center}>
                {!verdict && <Entrance><Icon name="lock" size={112} color={ink.gold} /></Entrance>}
                <Heading key={verdict ?? 'locked'} text={result.chosen === undefined ? 'Time’s up'
                  : !verdict ? 'Locked in' : verdict === 'right' ? 'Correct!' : 'Not quite'}
                  color={!verdict ? ink.gold : verdict === 'right' ? ink.mint : ink.red} />
                {result.chosen === undefined ? <TableText size={21}>No answer selected</TableText> : (
                  <View style={styles.selection}>
                    <Letter index={result.chosen} size={50} />
                    <GameText style={styles.choice}>{question.options[result.chosen]}</GameText>
                  </View>
                )}
                {result.gain > 0 && (
                  <Entrance lift={16}>
                    <TableText size={31} weight="black" color={ink.mint}>{'+' + result.gain + ' points'}</TableText>
                  </Entrance>
                )}
              </View>
              {points ? <Controls {...props} seconds={seconds} /> : <EyesUp />}
            </>
          )}
        </>
      )}
    </Surface>
  );
}

function Identity({ player, score, seconds, onOpenMenu }: { onOpenMenu?: () => void; player: GamePlayer; score: number; seconds?: number }) {
  const compact = useWindowDimensions().width < 375;
  return (
    <View style={styles.identity}>
      <AvatarPortrait onOpenMenu={onOpenMenu} outlineColor={ink.cream} avatarId={player.avatar} size={compact ? 44 : 60} displayName={player.nickname} />
      <View style={styles.user}>
        <GameText style={styles.name} numberOfLines={2} adjustsFontSizeToFit>{player.nickname}</GameText>
        <TableText weight="bold" size={compact ? 18 : 22} color={ink.gold} align="left">{score + ' pts'}</TableText>
      </View>
      {seconds !== undefined && <Clock seconds={seconds} compact={compact} />}
    </View>
  );
}

function Controls({ state, isHost, sendEvent, player, seconds }: Props & { seconds: number }) {
  const last = state.questionIndex + 1 === state.questions.length;
  const paused = state.revealClock?.paused;
  const next = last ? 'Show final scores' : 'Next question';
  const toggle = paused ? 'Resume' : 'Hold';
  const target = { playerId: player.playerId, questionIndex: state.questionIndex };
  return (
    <Entrance lift={12} style={styles.panel}>
      <TableText size={20} color={ink.pale}>
        {paused ? 'Paused' : (last ? 'Final scores' : 'Next question') + ' in ' + seconds + 's'}
      </TableText>
      {isHost && (
        <>
          <PressScale testID="trivia-phone-hold" label={toggle} style={styles.secondary}
            onPress={() => sendEvent({ kind: paused ? 'resume' : 'hold', ...target })}>
            <Icon name={paused ? 'play' : 'pause'} size={23} color={ink.cream} />
            <TableText size={22}>{toggle}</TableText>
          </PressScale>
          <PressScale testID="trivia-phone-next" label={next} style={styles.primary}
            onPress={() => sendEvent({ kind: 'advance', phase: 'reveal', ...target })}>
            <TableText size={25} weight="bold" color={ink.deep}>{next}</TableText>
          </PressScale>
        </>
      )}
    </Entrance>
  );
}

function FinalScore({ player, score, state, hostNickname, onReplay, onReturnToRoom, onLeaveRoom }: Props & { score?: number }) {
  const short = useWindowDimensions().height < 680;
  const winner = score !== undefined && score > 0 && state.standings.length > 1 && score === state.standings[0]?.score;
  return (
    <>
      <View style={styles.brand}><Wordmark size={short ? 48 : 68} /></View>
      <Entrance lift={25} style={[styles.center, short && styles.compact]}>
        <View style={winner && styles.winner}>
          {winner && <View style={styles.crown}><Icon name="crown" size={80} /></View>}
          <AvatarPortrait outlineColor={ink.cream} avatarId={player.avatar} size={short ? 112 : 158} displayName={player.nickname} />
        </View>
        <View testID="trivia-phone-place"><Heading text={score === undefined ? 'Final scores' : finishLabel(state, score)} /></View>
        {score !== undefined && <TableText size={26} color={ink.pale}>{score + ' points'}</TableText>}
      </Entrance>
      {onReplay && (
        <PressScale testID="trivia-again" onPress={onReplay} label="Play again" style={styles.primary}>
          <TableText size={24} weight="bold" color={ink.deep}>Play again</TableText>
        </PressScale>
      )}
      {onReturnToRoom ? (
        <PressScale testID="runtime-back-to-lobby" onPress={onReturnToRoom} label="Back to Huddle" style={styles.secondary}>
          <TableText size={21} weight="bold">Back to Huddle</TableText>
        </PressScale>
      ) : (
        <TableText size={20} color={ink.pale}>{(hostNickname ?? 'The host') + ' can bring everyone back to Huddle.'}</TableText>
      )}
      {!onReturnToRoom && onLeaveRoom && (
        <PressScale testID="runtime-leave-room" onPress={onLeaveRoom} label="Leave room" style={styles.secondary}>
          <TableText size={19}>Leave room</TableText>
        </PressScale>
      )}
    </>
  );
}

function Heading({ text, color = ink.gold, lines = 2 }: { text: string; color?: string; lines?: number }) {
  const { width, height } = useWindowDimensions();
  const fontSize = Math.min(50, width * 0.125, height * 0.068);
  return (
    <Entrance>
      <GameText accessibilityLiveRegion="polite" numberOfLines={lines} adjustsFontSizeToFit
        style={[styles.title, { color, fontSize }]}>{text}</GameText>
    </Entrance>
  );
}

function EyesUp() {
  return (
    <View style={styles.secondary}>
      <Icon name="eyes" size={34} color={ink.cream} />
      <TableText size={22}>Eyes on the TV</TableText>
    </View>
  );
}

const styles = StyleSheet.create({
  identity: { flexDirection: 'row', gap: 10, alignItems: 'center', minHeight: 74 },
  user: { flex: 1 },
  name: { fontFamily: fonts.black, fontSize: 26, color: ink.cream, letterSpacing: -0.75 },
  center: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', gap: 22, paddingVertical: 24 },
  compact: { gap: 12, paddingVertical: 10 },
  title: { fontFamily: fonts.show, letterSpacing: -1.4, textAlign: 'center', paddingHorizontal: 5 },
  selection: { flexDirection: 'row', alignItems: 'center', gap: 12, justifyContent: 'center' },
  choice: { fontFamily: fonts.bold, fontSize: 31, flexShrink: 1, color: ink.cream, letterSpacing: -0.8, textAlign: 'center' },
  panel: { gap: 8, paddingBottom: 8 },
  primary: { minHeight: 78, backgroundColor: ink.gold, borderRadius: 16, borderBottomWidth: 5, borderColor: ink.brass,
    justifyContent: 'center', padding: 10 },
  secondary: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, minHeight: 72, paddingVertical: 10 },
  brand: { alignItems: 'center', paddingTop: 16 },
  winner: { paddingTop: 50 },
  crown: { position: 'absolute', top: -8, alignSelf: 'center', transform: [{ rotate: '-12deg' }] },
});
