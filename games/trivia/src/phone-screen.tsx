import type { PhoneGameScreenProps } from '@huddle/domain';
import { practiceStatus, AvatarPortrait, GameText, useCountdownSeconds, useOncePerKey } from '@huddle/ui/game-kit';
import { useState } from 'react';
import { Animated, Modal, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { finishLabel, personalResult } from './answering';
import { Entrance, SceneChange, useEntrance, useLoop } from './motion';
import { PressScale, Surface } from './phone-frame';
import { Keypad } from './phone-keypad';
import { useControllerSound } from './sounds';
import { beatOf, QUESTION_SECONDS } from './state';
import { Clock, fonts, Icon, ink, TableText, type IconName } from './table';
import type { TriviaEvent, TriviaState } from './types';

type Props = PhoneGameScreenProps<TriviaState, TriviaEvent>;
type Result = NonNullable<ReturnType<typeof personalResult>>;
const practiceOptions = ['Mars', 'Saturn', 'Venus', 'Earth'];

export function TriviaPhoneScreen(props: Props) {
  const { state, player, feedback, safeAreaInsets: insets } = props;
  const { phase, questionIndex } = state;
  const [menu, setMenu] = useState(false);
  const result = personalResult(state, player.playerId);
  const ready = phase === 'ready' || phase === 'countdown' || state.ready.includes(player.playerId);
  const finished = phase === 'finished';
  const page = !result ? 'watching' : ready ? 'ready' : phase === 'practice' || finished ? phase
    : phase === 'reveal' ? 'reveal' : phase === 'locked' || result.chosen !== undefined ? 'waiting-after-answer' : 'screen';
  const verdict = result?.verdict;
  useOncePerKey(verdict && questionIndex + ':' + verdict, () => feedback?.(verdict === 'right' ? 'success' : 'error'));
  useControllerSound(props.createSound, state, player.playerId);
  const { width, height } = useWindowDimensions();
  const space = height - (insets?.top ?? 0) - (insets?.bottom ?? 0);
  const unit = Math.min(width, 480, Math.max(300, space / 1.8));
  const status = finished ? 'Final scores' : ready ? 'Ready' : phase === 'practice' ? 'Practice' : (result?.score ?? 0) + ' pts';
  return (
    <Surface insets={insets} chromeTop={props.hostChromeInsetTop} chromeBottom={props.hostChromeInsetBottom}
      testID={'trivia-phone-' + page}>
      <View style={[styles.identity, width < 360 && { gap: 5 }]}>
        <AvatarPortrait avatarId={player.avatar} size={unit * 0.13} displayName={player.nickname} outlineColor={ink.cream} />
        <GameText style={[styles.name, { fontSize: unit * 0.061 }]} numberOfLines={player.nickname.includes(' ') ? 2 : 1}
          maxFontSizeMultiplier={1.2} minimumFontScale={0.5} adjustsFontSizeToFit>{player.nickname}</GameText>
        <View>
          <GameText maxFontSizeMultiplier={1.15} style={{ fontSize: unit * (finished ? 0.053 : 0.061), color: ink.gold, fontFamily: fonts.bold }}>
            {status}
          </GameText>
          {phase === 'reveal' && !!result?.gain && <Gain points={result.gain} />}
        </View>
        {(props.onOpenMenu || props.onLeaveRoom) && (
          <PressScale label={props.isHost && !finished ? 'End game' : 'Leave room'} testID="trivia-phone-menu"
            onPress={props.onEndGame && !finished ? () => setMenu(true) : props.onOpenMenu ?? props.onLeaveRoom!} style={styles.menu}>
            <Icon name="more" size={27} color={ink.cream} />
          </PressScale>
        )}
      </View>
      <SceneChange scene={ready ? 'ready' : finished ? 'final' : phase === 'practice' ? 'practice' : 'pad'}>
        {ready || finished || !result ? <Spotlight {...props} result={result} unit={unit} /> :
          <Console {...props} unit={unit} space={space} result={result} />}
      </SceneChange>
      {menu && props.onEndGame && (
        <Modal transparent onRequestClose={() => setMenu(false)}>
          <ScrollView contentContainerStyle={styles.curtain}>
            <Entrance lift={32} style={styles.stack}>
              <TableText size={unit * 0.1} tracking={-1} weight="display">Back to the lobby?</TableText>
              <TableText size={unit * 0.055} color={ink.pale} leading={1.36} style={{ marginBottom: 16 }}>
                Leaving ends this game for everyone. Your group stays together.
              </TableText>
              <Action label="Keep playing" tone="gold" testID="trivia-resume" onPress={() => setMenu(false)} />
              <Action label="End game" tone="soft" testID="trivia-end"
                onPress={() => { setMenu(false); props.onEndGame?.(); }} />
            </Entrance>
          </ScrollView>
        </Modal>
      )}
    </Surface>
  );
}

function Gain({ points }: { points: number }) {
  const value = useEntrance(900);
  const opacity = value.interpolate({ inputRange: [0, 0.5, 0.86, 1], outputRange: [0, 1, 1, 0] });
  const translateY = value.interpolate({ inputRange: [0, 1], outputRange: [10, -38] });
  return (
    <Animated.View style={[styles.gain, { opacity, transform: [{ translateY }] }]}>
      <TableText size={20} color={ink.mint} weight="black">{'+' + points}</TableText>
    </Animated.View>
  );
}

function Console(props: Props & { unit: number; space: number; result: Result }) {
  const { state, player, clockRemainingMs, sendEvent, feedback, result, unit, space } = props;
  const { phase, questionIndex, questions } = state;
  const [peekAt, setPeekAt] = useState<number>();
  const practice = phase === 'practice';
  const chosen = practice ? state.practiceAnswers[player.playerId] : result.chosen;
  const tried = practice && chosen !== undefined;
  const question = questions[questionIndex]!;
  const showing = phase === 'reveal';
  const locked = !practice && !showing && (chosen !== undefined || phase === 'locked');
  const peek = !locked && !showing && !practice && peekAt === questionIndex;
  const seconds = useCountdownSeconds(phase === 'question' ? clockRemainingMs : undefined,
    phase === 'question' ? state.questionSeconds ?? QUESTION_SECONDS : 0, beatOf(state));
  const correct = tried ? 1 : showing ? question.correctIndex : undefined;
  const hit = correct !== undefined && chosen === correct;
  const title = practice ? !tried ? 'Try a tap' : hit ? 'You got it!' : 'It’s Saturn'
    : showing ? hit ? 'Correct!' : chosen === undefined ? 'Time’s up' : 'Not quite'
    : locked ? chosen === undefined ? 'Time’s up' : 'Locked in' : 'Pick an answer';
  const subtitle = practice ? tried ? 'Practice doesn’t count' : 'Find Saturn'
    : showing ? hit ? '+' + result.gain + ' points' : question.options[question.correctIndex] + ' · +0 points'
    : locked ? 'Look up at the TV' : undefined;
  const target = { playerId: player.playerId, questionIndex };
  const keyHeight = Math.max(110, Math.min(unit * 0.462, (space - unit * 0.52 - 137) / 2));
  const toggle = peek ? 'Hide question' : 'Show question';
  return (
    <>
      <View style={[styles.prompt, { height: unit * 0.35 }]}>
        <Entrance key={questionIndex + (peek ? 'peek' : title)} lift={12} style={styles.center}>
          {peek ? (
            <GameText align="center" style={[styles.peek, { fontSize: unit * 0.063 }]} numberOfLines={4} adjustsFontSizeToFit>
              {question.text}
            </GameText>
          ) : (
            <>
              <View style={styles.inline} accessibilityLiveRegion="polite">
                {locked && <Icon name={chosen === undefined ? 'clock' : 'lock'} size={unit * 0.069} color={ink.cream} />}
                <TableText size={unit * 0.086} weight="display" tracking={-1}
                  color={hit ? ink.mint : tried || (showing && chosen !== undefined) ? ink.red : ink.cream}>{title}</TableText>
              </View>
              {subtitle ? <GameText maxFontSizeMultiplier={1.2} numberOfLines={2} adjustsFontSizeToFit align="center"
                style={[styles.subtitle, { fontSize: unit * 0.053 }]}>{subtitle}</GameText> : <Clock seconds={seconds} />}
            </>
          )}
        </Entrance>
      </View>
      <Keypad round={practice ? -1 : questionIndex} unit={unit} height={keyHeight}
        options={practice ? practiceOptions : question.options} chosen={chosen} correct={correct}
        disabled={locked || showing || tried}
        onChoose={optionIndex => {
          feedback?.('select');
          sendEvent({ ...target, kind: practice ? 'try' : 'answer', optionIndex });
        }} />
      <Entrance key={questionIndex + title} lift={12} style={styles.actions}>
        {practice ? (
          <Action label={tried ? 'I’m ready' : 'Skip practice'} icon={tried ? 'check' : 'chevron'}
            testID={tried ? 'trivia-ready' : 'trivia-skip'} tone={tried ? 'gold' : 'plain'}
            onPress={() => sendEvent({ ...target, kind: 'ready' })} />
        ) : showing && props.isHost ? (
          <Controls {...props} />
        ) : locked || showing ? (
          <View style={styles.inline}>
            <Icon name="tv" size={24} color={ink.pale} />
            <TableText size={20} color={ink.pale}>{state.revealClock?.paused ? 'Paused' :
              'Question ' + (questionIndex + 1) + ' of ' + questions.length}</TableText>
          </View>
        ) : (
          <Action label={toggle} testID="trivia-phone-toggle-question" expanded={peek} tone="plain"
            icon="tv" onPress={() => setPeekAt(peek ? undefined : questionIndex)} />
        )}
      </Entrance>
    </>
  );
}

function Controls({ state, sendEvent, player }: Props) {
  const last = state.questionIndex + 1 === state.questions.length;
  const paused = state.revealClock?.paused;
  const target = { playerId: player.playerId, questionIndex: state.questionIndex };
  return (
    <>
      <PressScale testID="trivia-phone-hold" label={paused ? 'Resume' : 'Pause'} style={[styles.soft, styles.pause]}
        onPress={() => sendEvent({ kind: paused ? 'resume' : 'hold', ...target })}>
        <Icon name={paused ? 'play' : 'pause'} size={25} color={ink.cream} />
      </PressScale>
      <Action label={last ? 'Final scores' : 'Next question'} testID="trivia-phone-next" icon="chevron" tone="gold"
        onPress={() => sendEvent({ kind: 'advance', phase: 'reveal', ...target })} />
    </>
  );
}

function Spotlight({ player, players, state, result, unit, onReplay, onReturnToRoom, onEndGame, isHost, hostNickname, onCancelStart, onChangeGame, sendEvent }: Props & {
  result?: Result; unit: number;
}) {
  const { phase, questions, standings } = state;
  const finished = phase === 'finished';
  const winner = finished && result && result.score > 0 && result.score === standings[0]?.score && standings.length > 1;
  const hop = useLoop(3100);
  const translateY = hop.interpolate({ inputRange: [0, 0.03, 0.06, 0.09, 0.13, 1], outputRange: [0, -7, 0, -11, 0, 0] });
  const waiting = phase === 'practice';
  const compact = useWindowDimensions().height < 720 && finished && isHost;
  return (
    <>
      <Entrance key={finished ? 'final' : 'ready'} lift={28} delay={finished ? 130 : 0} style={[styles.spotlight, compact && styles.compactSpotlight]}>
        <View style={styles.hero}>
          <Icon name="wing" size={unit * 0.115} color={ink.gold} mirror />
          <Animated.View style={{ transform: [{ translateY }] }}>
            <AvatarPortrait avatarId={player.avatar} outlineColor={ink.cream} displayName={player.nickname} size={unit * (compact ? 0.29 : 0.42)} />
            {winner && <View style={styles.crown}><Icon name="crown" size={unit * 0.15} color={ink.gold} /></View>}
          </Animated.View>
          <Icon name="wing" size={unit * 0.115} color={ink.gold} />
        </View>
        {finished && result ? (
          <>
            <GameText style={[styles.rank, { fontSize: unit * 0.13 }]} numberOfLines={1} adjustsFontSizeToFit>
              {finishLabel(state, result.score)}
            </GameText>
            <TableText size={unit * 0.08} weight="bold">{result.score + ' points'}</TableText>
            <TableText size={unit * 0.055} color={ink.pale}>{result.correct + ' of ' + questions.length + ' correct'}</TableText>
          </>
        ) : (
          <>
            <TableText size={unit * 0.095} tracking={-1} weight="display">Eyes on the TV</TableText>
            <GameText numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.25}
              style={[styles.subtitle, { fontSize: unit * 0.055 }]}>{!result ? 'You’re in from the next game.' : waiting
                ? practiceStatus(standings.map(({ playerId }) => ({ playerId, ready: state.ready.includes(playerId) })), players, 'en')
                : questions.length + ' questions · ' + (state.questionSeconds ?? QUESTION_SECONDS) + 's each'}</GameText>
          </>
        )}
      </Entrance>
      <Entrance lift={16} delay={finished ? 280 : 0} style={[styles.stack, compact && { gap: 9 }]}>
        {finished ? (
          <>
            {onReplay && <Action label="Play again" tone="gold" compact={compact} testID="trivia-phone-replay" icon="again" onPress={onReplay} />}
            {onChangeGame && <Action label="Change game" tone="soft" compact={compact} testID="trivia-phone-change" icon="chevron" onPress={onChangeGame} />}
            {onReturnToRoom ? <Action label="Back to lobby" tone="soft" compact={compact} testID="trivia-phone-back" icon="chevron" back
              onPress={onEndGame ?? onReturnToRoom} /> : <TableText size={21} color={ink.pale}>{'Waiting for ' + (hostNickname ?? 'the host')}</TableText>}
          </>
        ) : result && <>
          {waiting && isHost && <Action label="Start now" testID="trivia-start-now" tone="gold" icon="chevron"
            onPress={() => sendEvent({ kind: 'start', playerId: player.playerId, questionIndex: state.questionIndex })} />}
          {onCancelStart && <Action label={isHost ? 'Cancel start' : 'I need a minute'} testID="trivia-cancel" tone="soft" onPress={onCancelStart} />}
        </>}
      </Entrance>
    </>
  );
}

function Action({ label, tone, icon, testID, onPress, expanded, back, compact }: {
  label: string; tone: 'gold' | 'soft' | 'plain'; icon?: IconName; compact?: boolean; back?: boolean; testID: string; onPress: () => void; expanded?: boolean;
}) {
  const color = tone === 'gold' ? ink.deep : ink.cream;
  return (
    <PressScale label={label} testID={testID} onPress={onPress} expanded={expanded}
      slot={styles.buttonSlot} style={[styles.button, styles[tone], compact && { minHeight: 54 }]}>
      {icon && (icon !== 'chevron' || back) && <Icon name={icon} size={24} color={color} mirror={back} />}
      <GameText numberOfLines={1} adjustsFontSizeToFit style={[styles.buttonText, { color }]}>{label}</GameText>
      {icon === 'chevron' && !back && <Icon name="chevron" size={22} color={color} />}
    </PressScale>
  );
}

const styles = StyleSheet.create({
  identity: { flexDirection: 'row', alignItems: 'center', gap: 9, minHeight: 48, marginRight: -7 },
  name: { color: ink.cream, fontFamily: fonts.bold, flex: 1, minWidth: 0, letterSpacing: -0.5, maxHeight: 58 },
  menu: { width: 44, height: 48, alignItems: 'center', justifyContent: 'center' },
  gain: { position: 'absolute', alignSelf: 'center' },
  prompt: { justifyContent: 'center' },
  center: { alignItems: 'center', gap: 6 },
  inline: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  peek: { color: ink.cream, fontFamily: fonts.display, letterSpacing: -0.5 },
  subtitle: { color: ink.pale, fontFamily: fonts.label, letterSpacing: -0.35 },
  actions: { flexGrow: 1, minHeight: 88, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 10, paddingTop: 12 },
  pause: { width: 66, height: 66, borderRadius: 34, justifyContent: 'center', alignItems: 'center' },
  buttonSlot: { flexGrow: 1, flexShrink: 1 },
  button: { minHeight: 68, borderRadius: 17, paddingHorizontal: 14, gap: 9, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  plain: { backgroundColor: 'transparent' },
  soft: { backgroundColor: ink.soft, borderColor: 'rgba(177,247,216,0.3)', borderWidth: 1.5 },
  gold: { backgroundColor: ink.gold },
  buttonText: { fontFamily: fonts.bold, fontSize: 23, letterSpacing: -0.3, flexShrink: 1 },
  compactSpotlight: { paddingVertical: 19, gap: 7 },
  spotlight: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', gap: 13, paddingVertical: 36 },
  hero: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 13, marginBottom: 8 },
  crown: { position: 'absolute', alignSelf: 'center', top: '-18%' },
  rank: { fontFamily: fonts.show, color: ink.gold, letterSpacing: -1, paddingHorizontal: 6 },
  stack: { gap: 12, paddingBottom: 5 },
  curtain: { flexGrow: 1, justifyContent: 'center', backgroundColor: ink.stage, paddingHorizontal: 26, paddingVertical: 52 },
});
