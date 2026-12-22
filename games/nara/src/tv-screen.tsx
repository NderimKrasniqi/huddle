import type { TvGameScreenProps } from '@huddle/domain';
import { useCountdownSeconds, useGameSounds, useOncePerKey, useStageScale } from '@huddle/ui/game-kit';
import { useEffect, useRef } from 'react';
import { Animated, Image, StyleSheet, View } from 'react-native';

import { stageSounds } from './sounds';
import { Board, closest } from './standings';
import { durations, type State } from './state';
import { Station } from './station';
import { Arrive, ink, Label, Layer, Motion, Sky, SymbolArt, useFlightLoop, useTravel } from './theme';

type Props = TvGameScreenProps<State>;

function Sun({ answer, exact }: { answer: number; exact: boolean }) {
  const pulse = useTravel(exact ? 1 : 0, 900);
  const scale = pulse.interpolate({ inputRange: [0, 0.3, 0.65, 1], outputRange: [1, 1.48, 1.1, 1.22] });
  const twist = pulse.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '72deg'] });
  const spin = useFlightLoop(42000);
  const rotate = spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  return <Arrive style={styles.sun}>
    <Animated.View style={[styles.rays, { transform: [{ rotate }, { scale }, { rotateZ: twist }] }]}>
      <Layer source={require('../assets/rays.png')} />
    </Animated.View>
    <Layer source={require('../assets/sun.png')} />
    <Label display size={answer === 100 ? 116 : 148}>{answer}</Label>
  </Arrive>;
}

function Round(props: Props & { seconds: number }) {
  const { state, players, seconds } = props;
  const { phase, round, rounds, seats, prompt } = state;
  const practice = phase === 'practice';
  const locked = seats.filter(s => s.ready).length;
  const scored = phase === 'answer' || phase === 'next';
  const up = scored || phase === 'sun' || phase === 'sweep';
  const moving = useTravel(up ? 1 : 0, 470);
  const lift = useTravel(up && state.points === 'round' ? -63 : 0, 500);
  const translateY = moving.interpolate({ inputRange: [0, 1], outputRange: [0, -205] });
  const scale = moving.interpolate({ inputRange: [0, 1], outputRange: [1, 0.48] });
  const opacity = useTravel(phase === 'next' ? 0 : 1, 170);
  const size = (prompt?.length ?? 0) > 56 ? 81 : (prompt?.length ?? 0) > 47 ? 96 : 109;
  const all = phase === 'locked' ? locked === seats.length : seats.every(s => s.guess !== undefined);
  return (
    <>
      <View style={styles.header}>
        <Image source={require('../assets/wordmark.png')} accessibilityLabel="Nära!" style={styles.mark} fadeDuration={0} />
        {up ? null : <Label size={48}>{practice ? 'Övning' : 'Fråga ' + (round + 1) + ' av ' + rounds}</Label>}
        <View style={styles.status}>
          {practice ? <Label size={42}>{locked} av {seats.length} redo</Label> :
            phase === 'guess' ? <Label size={53}>{seconds} s</Label> :
              phase === 'answer' ? <Label size={42}>{state.paused ? 'Paus' : seconds + ' s kvar'}</Label> : null}
        </View>
      </View>
      <Animated.View style={[StyleSheet.absoluteFill, { alignItems: 'center', opacity }]}>
        {practice ? <Arrive style={styles.help}>
          <Label display size={104}>Gissa ett tal mellan 0 och 100</Label>
          <Label size={46}>Varje steg från rätt svar ger en poäng. Lägst poäng vinner.</Label>
          <View style={styles.example}><Label size={46} color={ink.cream}>Gissar du 57 när svaret är 60 får du +3 p</Label></View>
          <Label size={41}>Testa på mobilen. Rätt svar ger −10 p.</Label>
        </Arrive> : <>
          <Animated.View style={[styles.prompt, { transform: [{ translateY }, { scale }] }]}>
            <Arrive style={styles.question}>
              <Label display size={size} numberOfLines={3} maxFontSizeMultiplier={1.05}
                style={{ width: '100%', maxHeight: 338, lineHeight: size * 1.07 }}>{prompt}</Label>
            </Arrive>
          </Animated.View>
          {!up ? <View style={styles.cue}>
            <SymbolArt name="lock" size={43} />
            <Label size={45}>{phase === 'guess' ? locked + ' av ' + seats.length + ' har låst' :
              all ? 'Alla har låst!' : 'Tiden är ute!'}</Label>
          </View> : null}
          {state.answer !== undefined ? <View style={styles.answer}>
            <Sun answer={state.answer} exact={seats.some(s => s.delta === -10)} />
            <View style={styles.verdict}>
              <Label size={41} align="left">{scored ? 'Rätt svar · ' + state.answer + ' ' + state.unit : 'Rätt svar'}</Label>
              <Arrive key={String(scored)} pop>
                <Label display size={74} align="left" style={{ maxWidth: 1200 }}>
                  {scored ? closest(props) : state.answer + ' ' + state.unit}
                </Label>
              </Arrive>
            </View>
          </View> : null}
        </>}
        <Animated.View style={[styles.crew, { transform: [{ translateY: lift }] }]}>
          {seats.map((seat, index) => <Station key={seat.playerId} seat={seat} index={index} slots={seats.length}
            phase={phase} player={players.find(p => p.playerId === seat.playerId)} showPoints={state.points === 'round'} />)}
        </Animated.View>
      </Animated.View>
    </>
  );
}

function Stage(props: Props) {
  const scale = useStageScale();
  const { state, clockRemainingMs } = props;
  const { phase, seats, round, match, paused } = state;
  const key = [match, round, phase].join(':');
  const guessing = phase === 'guess';
  const timed = !paused && (guessing || phase === 'answer');
  const time = useCountdownSeconds(timed ? clockRemainingMs : undefined,
    timed ? guessing ? state.seconds : durations.answer / 1000 : 0, key);
  const play = useGameSounds(props.createSound, stageSounds, state.sound !== 'off', match);
  const previous = useRef(state);
  useEffect(() => {
    const before = previous.current;
    previous.current = state;
    if (before.phase === 'guess' && (guessing || phase === 'locked')) {
      const i = seats.findIndex(s => s.ready && !before.seats.find(p => p.playerId === s.playerId)?.ready);
      if (i >= 0) play('seal' + i % 5);
    }
  }, [state, phase, seats, play, guessing]);
  const count = seats.length;
  useEffect(() => {
    if (phase === 'pins') {
      const timers = Array.from({ length: count }, (_, i) => setTimeout(() => play('flip' + i), i * 63));
      return () => timers.forEach(clearTimeout);
    }
  }, [phase, count, play]);
  useOncePerKey(key, () => {
    if (phase === 'sweep' || phase === 'next') play(phase);
    if (phase === 'sun') play('start');
    if (phase === 'guess' && !round) play('ready');
    if (phase === 'answer') play(seats.some(s => s.delta === -10) ? 'exact' : 'near');
    if (phase === 'finished') play('win');
  });
  useOncePerKey(guessing && time > 0 && time <= 5 ? key + time : undefined, () => play('tick'));
  return <View style={styles.viewport} pointerEvents="none" testID="nara-tv">
    <View style={[styles.stage, { transform: [{ scale }] }]} testID={'nara-tv-' + phase}>
      <Sky />
      {phase === 'break' || phase === 'finished' ? <Board {...props} /> :
        <Round key={match + ':' + round} {...props} seconds={time} />}
      {paused && phase !== 'answer' ? <View style={styles.pause}>
        <Label display size={130} color={ink.cream}>Paus</Label>
        <Label size={54} color={ink.cream}>{props.hostNickname ?? 'Värden'} fortsätter strax.</Label>
      </View> : null}
    </View>
  </View>;
}

export function TvScreen(props: Props) {
  return <Motion><Stage {...props} /></Motion>;
}

const styles = StyleSheet.create({
  viewport: { flex: 1, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', backgroundColor: ink.navy },
  stage: { flexShrink: 0, width: 1920, height: 1080, overflow: 'hidden', alignItems: 'center' },
  header: { position: 'absolute', top: 0, height: 152, width: 1920, paddingHorizontal: 70,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  mark: { width: 285, height: 142 },
  status: { width: 285, alignItems: 'flex-end' },
  prompt: { position: 'absolute', top: 156, height: 320, width: 1700, justifyContent: 'center' },
  question: { width: '100%', alignItems: 'center' },
  cue: { position: 'absolute', top: 517, flexDirection: 'row', alignItems: 'center', gap: 16 },
  help: { alignItems: 'center', gap: 19, top: 160, width: 1700 },
  example: { backgroundColor: ink.navy, paddingHorizontal: 32, paddingVertical: 13, borderRadius: 19 },
  answer: { position: 'absolute', top: 244, flexDirection: 'row', alignItems: 'center', gap: 52 },
  sun: { width: 226, height: 226, alignItems: 'center', justifyContent: 'center' },
  rays: { position: 'absolute', width: 300, height: 300 },
  verdict: { gap: 9, alignItems: 'flex-start' },
  crew: { position: 'absolute', bottom: 60, flexDirection: 'row', alignItems: 'flex-end', gap: 14 },
  pause: { ...StyleSheet.absoluteFill, backgroundColor: ink.deep, alignItems: 'center', justifyContent: 'center' },
});
