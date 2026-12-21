import type { TvGameScreenProps } from '@huddle/domain';
import { useCountdownSeconds, useStageScale } from '@huddle/ui/game-kit';
import { memo } from 'react';
import { Animated, Image, StyleSheet, View } from 'react-native';

import { Pilot } from './flight';
import { useSounds } from './sounds';
import { Board, closest } from './standings';
import type { State } from './state';
import { Arrive, ink, Label, Layer, Motion, Sky, SymbolArt, useFlightLoop, useReduced, useTravel } from './theme';

type Props = TvGameScreenProps<State>;

function Header({ state, clockRemainingMs }: Props) {
  const { phase, seconds, match, round, rounds, seats } = state;
  const guessing = phase === 'guess';
  const time = useCountdownSeconds(guessing ? clockRemainingMs : undefined, guessing ? seconds : 0,
    [match, round, phase].join(':'));
  const ready = seats.filter(seat => seat.ready).length;
  const title = 'Fråga ' + (round + 1) + ' av ' + rounds;
  const reveal = phase === 'sweep' || phase === 'answer';
  const text = phase === 'intro' ? seats.length + ' spelare' : reveal ? title : guessing
    ? time <= 10 ? time + ' s kvar' : ready + ' av ' + seats.length + ' klara'
    : phase === 'locked' || seats.every(s => s.guess !== undefined) ? 'Alla har låst' : 'Tiden är ute';
  return (
    <View style={styles.header}>
      <Image source={require('../assets/wordmark.png')} accessible accessibilityLabel="Nära!" style={styles.mark} fadeDuration={0} />
      {reveal ? null : (
        <View style={styles.chapter}>
          <Label size={41}>{phase === 'intro' ? '0–100' : title}</Label>
          <View style={[styles.track, { width: Math.min(544, rounds * 37) }]}>
            {Array.from({ length: rounds }, (_, i) => <View key={i} style={[styles.tick, i <= round && styles.done, i === round && styles.at]} />)}
          </View>
        </View>
      )}
      <View style={styles.status}>
        {guessing || phase === 'locked' || phase === 'pins' ? <SymbolArt size={44} name="lock" /> : null}
        <Label size={reveal ? 36 : 41}>{text}</Label>
      </View>
    </View>
  );
}

function Sun({ answer }: { answer: number }) {
  const turn = useFlightLoop(58000);
  const rotate = turn.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  const inView = useTravel(1, 690, 0, 0);
  const translateY = inView.interpolate({ inputRange: [0, 1], outputRange: [48, 0] });
  const scale = inView.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1] });
  return (
    <Animated.View style={[styles.sun, { opacity: inView, transform: [{ translateY }, { scale }] }]}>
      <Animated.Image source={require('../assets/rays.png')} style={[styles.rays, { transform: [{ rotate }] }]}
        fadeDuration={0} accessible={false} />
      <Layer source={require('../assets/sun.png')} />
      <Label size={32}>Rätt svar</Label>
      <Label display size={answer === 100 ? 111 : 135} style={styles.answer} testID="nara-facit">{answer}</Label>
    </Animated.View>
  );
}

const confetti = [ink.gold, ink.red, ink.blue, ink.glow, ink.pink, ink.mint];

const Shower = memo(function Shower({ delay }: { delay: number }) {
  const progress = useTravel(1, 1890, delay, 0);
  const reduced = useReduced();
  if (reduced) return null;
  const opacity = progress.interpolate({ inputRange: [0, 0.1, 0.7, 1], outputRange: [0, 1, 0.91, 0] });
  return (
    <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity }]}>
      {Array.from({ length: 48 }, (_, i) => {
        const side = i % 2 ? -1 : 1;
        const x = 960 + side * 131;
        const dx = side * (148 + (i * 193) % 847);
        const translateX = progress.interpolate({ inputRange: [0, 0.48, 1], outputRange: [x, x + dx * 0.64, x + dx] });
        const translateY = progress.interpolate({ inputRange: [0, 0.55, 1], outputRange: [365, 44 + (i * 57) % 356, 708 + (i * 109) % 324] });
        const rotate = progress.interpolate({ inputRange: [0, 1], outputRange: ['0deg', (430 + (i * 23) % 512) * side + 'deg'] });
        return <Animated.View key={i} style={[styles.paper, { backgroundColor: confetti[i % confetti.length],
          transform: [{ translateX }, { translateY }, { rotate }] }]} />;
      })}
    </Animated.View>
  );
});

function Round(props: Props) {
  const { state, players } = props;
  const { phase, seats, answer, prompt } = state;
  const revealed = phase === 'sweep' || phase === 'answer';
  const progress = useTravel(revealed ? 1 : 0, 690);
  const scale = progress.interpolate({ inputRange: [0, 1], outputRange: [1, 0.5] });
  const translateY = progress.interpolate({ inputRange: [0, 1], outputRange: [0, -196] });
  const distances = seats.map(seat => Math.max(0, seat.delta ?? 100));
  const nearest = Math.min(...distances);
  const farthest = Math.max(...distances);
  return (
    <>
      <Header {...props} />
      <Animated.View style={[styles.prompt, { transform: [{ translateY }, { scale }] }]}>
        {phase === 'intro' ? (
          <Arrive style={styles.intro}>
            <Label display size={108}>Närmast flyger högst!</Label>
            <Label size={51}>Varje steg från rätt svar ger +1 poäng. Mitt i prick ger −10.</Label>
            <Label size={47}>Inget svar ger +100. Lägst poäng vinner.</Label>
          </Arrive>
        ) : (
          <Label display size={(prompt?.length ?? 0) > 47 ? 100 : 120} color={ink.question} numberOfLines={3}
            style={styles.question} textBreakStrategy="balanced" testID="nara-question">{prompt}</Label>
        )}
      </Animated.View>
      {revealed && answer !== undefined ? <Sun answer={answer} /> : null}
      {phase === 'answer' ? (
        <Arrive style={styles.verdict}>
          <Label size={39} color={ink.cream}>{closest(props)}</Label>
        </Arrive>
      ) : null}
      {seats.map((seat, index) => (
        <Pilot key={seat.playerId} player={players.find(p => p.playerId === seat.playerId)} index={index} count={seats.length}
          phase={phase} seat={seat} showPoints={state.points === 'round'} nearest={nearest} farthest={farthest} />
      ))}
      {phase === 'answer' && seats.some(s => s.best) ? <Shower delay={410} /> : null}
    </>
  );
}

function Stage(props: Props) {
  const { phase } = props.state;
  const scale = useStageScale();
  useSounds(props.state, props.createSound);
  return (
    <View style={styles.viewport} pointerEvents="none" focusable={false} testID="nara-tv">
      <View style={[styles.stage, { transform: [{ scale }] }]}>
        <Sky />
        {phase === 'break' || phase === 'finished' ? <Board {...props} /> : <Round {...props} />}
        {phase === 'finished' ? <Shower delay={0} /> : null}
      </View>
    </View>
  );
}

export function TvScreen(props: Props) {
  return <Motion><Stage {...props} /></Motion>;
}

const styles = StyleSheet.create({
  viewport: { flex: 1, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', backgroundColor: ink.navy },
  stage: { width: 1920, height: 1080, overflow: 'hidden', alignItems: 'center' },
  header: { position: 'absolute', top: 0, height: 159, width: 1920, paddingHorizontal: 74,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  mark: { width: 284, height: 142, marginLeft: -18 },
  chapter: { position: 'absolute', left: 655, width: 610, top: 45, alignItems: 'center', gap: 12 },
  track: { height: 9, flexDirection: 'row', gap: 6 },
  tick: { flex: 1, borderRadius: 5, backgroundColor: ink.stripe, opacity: 0.36 },
  done: { backgroundColor: ink.navy, opacity: 1 },
  at: { backgroundColor: ink.gold, borderWidth: 1, borderColor: ink.amber },
  status: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  prompt: { position: 'absolute', top: 160, width: 1652, height: 330, justifyContent: 'center', alignItems: 'center' },
  question: { width: '100%', maxHeight: 318, letterSpacing: -3.8, textShadowColor: ink.cream, textShadowOffset: { width: 0, height: 2 } },
  intro: { alignItems: 'center', gap: 12 },
  sun: { position: 'absolute', top: 221, width: 234, height: 234, alignItems: 'center', justifyContent: 'center' },
  rays: { position: 'absolute', top: -40, left: -40, width: 314, height: 314 },
  answer: { marginVertical: -8, maxWidth: 213 },
  verdict: { position: 'absolute', top: 444, height: 72, maxWidth: 1190, borderRadius: 14, justifyContent: 'center',
    paddingHorizontal: 24, backgroundColor: ink.navy },
  paper: { position: 'absolute', top: 0, left: 0, width: 11, height: 20, borderRadius: 2 },
});
