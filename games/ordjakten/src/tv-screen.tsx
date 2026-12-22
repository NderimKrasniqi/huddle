import type { TvGameScreenProps } from '@huddle/domain';
import { nicknameLines, useCountdownSeconds, useGameSounds, useOncePerKey, useStageScale } from '@huddle/ui/game-kit';
import { useEffect, useRef, useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';

import { Boat, laneColor } from './boat';
import { Replay } from './replay';
import { stageSounds } from './sounds';
import { hasResults, type Seat, type State } from './state';
import { Enter, ink, Label, Layer, Motion, Surf, timeLabel } from './theme';
import { Podium } from './tv-standings';

type Props = TvGameScreenProps<State>;

function Header({ state, seconds }: { state: State; seconds: number }) {
  const practice = state.phase === 'practice';
  const title = practice ? 'Så spelar ni' : state.phase === 'shared' ? 'Delat ord' : state.phase === 'unique' ? 'Unikt ord'
    : state.phase === 'bonus' || state.phase === 'finish' ? 'Slutspurt!' : '';
  const count = state.seats.filter(s => s.ready).length;
  const stripe = require('../assets/stripe.png');
  return (
    <View style={styles.header}>
      <Layer source={require('../assets/header.png')} />
      <Image source={require('../assets/wordmark.png')} accessibilityLabel="Ordjakten" style={styles.logo} fadeDuration={0} />
      <View style={styles.center}>
        <Image source={stripe} style={styles.stripe} />
        {title ? <Label size={76}>{title}</Label> :
          <Label size={84} color={seconds <= 5 && seconds > 0 ? ink.red : ink.pale}>{timeLabel(seconds)}</Label>}
        <Image source={stripe} style={[styles.stripe, { transform: [{ scaleX: -1 }] }]} />
      </View>
      <View style={styles.round}>
        <Label size={48}>{practice ? count + ' av ' + state.seats.length + ' redo' :
          'Runda ' + (state.round + 1) + '/' + state.rounds}</Label>
      </View>
    </View>
  );
}

function position(state: State, seat: Seat) {
  if (state.phase !== 'finish') return 454 + 219 * (1 - Math.exp(-seat.score / (10 + state.round * 10)));
  const scores = state.seats.map(s => s.score);
  const high = Math.max(...scores);
  return 826 - 154 * (high - seat.score) / Math.max(10, high - Math.min(...scores));
}

function Stand({ name, index, seat, leader }: { name: string; index: number; seat: Seat; leader: boolean }) {
  const color = laneColor(index);
  const lines = nicknameLines(name, 10);
  if (lines.length === 1 && name.length > 13) {
    const half = Math.ceil(name.length / 2);
    lines.splice(0, 1, name.slice(0, half), name.slice(half));
  }
  return (
    <View style={[styles.stand, leader && { backgroundColor: ink.blue }]}>
      <View style={[styles.livery, { backgroundColor: color }]} />
      <View style={styles.name}>
        {lines.map((line, i) => <Label key={i} size={lines.length === 1 ? 40 : 25}
          style={{ width: '100%', lineHeight: lines.length === 1 ? 51 : 28 }}>{line}</Label>)}
      </View>
      <Label size={58} color={color} style={{ maxWidth: '98%' }}>{seat.score}</Label>
    </View>
  );
}

type Play = (key: string) => void;

function Ticker({ state, players, seconds, play }: Props & { seconds: number; play: Play }) {
  const { phase, callout, seats } = state;
  const [message, setMessage] = useState('Unika ord ger dubbla poäng!');
  const [finished, setFinished] = useState(false);
  const until = useRef(0);
  const lastSole = useRef<string | undefined>(undefined);
  const lastSpoken = useRef(0);
  const previous = useRef<string | undefined>(undefined);
  const high = Math.max(...seats.map(s => s.score));
  const top = seats.filter(s => s.score === high);
  const leader = top.length === 1 ? top[0]!.playerId : undefined;
  useEffect(() => {
    if (phase !== 'finish') return;
    const timer = setTimeout(() => setFinished(true), 1130);
    return () => clearTimeout(timer);
  }, [phase]);
  useOncePerKey(callout && [callout.playerId, callout.count].join(':'), () => {
    if (!callout || phase !== 'race' || seconds <= 5) return;
    const changed = previous.current !== leader;
    previous.current = leader;
    if (!changed && Date.now() < until.current) return;
    const name = players.find(p => p.playerId === callout.playerId)?.nickname ?? 'En spelare';
    if (changed && leader === callout.playerId) {
      setMessage(name + ' tar ledningen!');
      if (lastSole.current && lastSole.current !== leader && Date.now() - lastSpoken.current > 5500) {
        play('announce');
        lastSpoken.current = Date.now();
      } else play('lead');
      lastSole.current = leader;
    } else if (changed && !leader) setMessage('Delad ledning!');
    else if (callout.letters >= 5) setMessage(name + ' hittade ett ord med ' + callout.letters + ' bokstäver!');
    else if (callout.count % 4 === 0) setMessage(name + ' har hittat ' + callout.count + ' ord!');
    else return;
    until.current = Date.now() + 2020;
  });
  const winner = players.find(p => p.playerId === leader);
  const ribbon = phase === 'ready' ? 'Hitta ord på mobilen' : phase === 'race' ?
    seconds <= 5 ? 'Slutspurt!' : message : phase === 'tally' ? 'Tiden är ute!' :
    !finished ? 'Nu räknas bonusen!' : winner ? winner.nickname + ' går först i mål!' : 'Delad förstaplats!';
  return <View style={styles.ribbon}>
    <Enter key={ribbon}><Label size={45} color={ink.navy}>{ribbon}</Label></Enter>
  </View>;
}

function Course(props: Props & { remaining: number; play: Play }) {
  const { state, players, remaining } = props;
  const { phase, seats } = state;
  const ready = phase === 'ready';
  const high = Math.max(...seats.map(s => s.score));
  const lanes = seats.map(s => players.find(p => p.playerId === s.playerId));
  const width = Math.min(1814, seats.length * 355 + 211);
  return (
    <>
      {[false, true].map(right => <View key={String(right)} style={[styles.edge, right && styles.right]}>
        <Layer source={require('../assets/curb.png')} />
      </View>)}
      <View style={styles.checker}><Layer source={require('../assets/finish.png')} /></View>
      <View style={[styles.track, { width }]}>
        {seats.map((seat, i) => {
          const leader = !ready && high > 0 && seat.score === high;
          return (
            <View style={styles.lane} key={seat.playerId}>
              {i ? <View style={styles.rope}><Layer source={require('../assets/rope.png')} /></View> : null}
              <Boat score={seat.score} player={lanes[i]} index={i} leader={leader} boost={phase === 'finish'}
                position={position(state, seat)} />
            </View>
          );
        })}
      </View>
      <View style={styles.footer}>
        <View style={[styles.stands, { width }]}>
          {seats.map((s, i) => <Stand key={s.playerId} index={i} seat={s} name={lanes[i]?.nickname ?? '–'}
            leader={s.score === high && high > 0 && !ready} />)}
        </View>
      </View>
      <Ticker {...props} seconds={remaining} />
      {ready && !state.paused ? (
        <View style={styles.countdown}>
          <Enter key={remaining}>
            <Label size={280} color={ink.sun} style={styles.go}>{Math.max(1, remaining)}</Label>
          </Enter>
        </View>
      ) : null}
    </>
  );
}

function Stage(props: Props) {
  const { state, players, clockRemainingMs } = props;
  const { phase, match, round, paused } = state;
  const scale = useStageScale();
  const result = hasResults(state);
  const ready = phase === 'ready';
  const timed = !paused && (ready || phase === 'race');
  const key = [match, round, phase].join(':');
  const remaining = useCountdownSeconds(timed ? clockRemainingMs : undefined, timed ? ready ? 3 : state.seconds : 0, key);
  const play = useGameSounds(props.createSound, stageSounds, state.sound !== 'off', match);
  const replay = phase === 'practice' || phase === 'shared' || phase === 'unique';
  useOncePerKey(key, () => {
    if (phase === 'race') play('start');
    if (phase === 'tally') play('bell');
    if (phase === 'bonus') play('sprint');
    if (phase === 'finish') play('bonus');
    if (phase === 'finished') play('win');
  });
  useOncePerKey(timed && remaining > 0 ? key + remaining : undefined, () => {
    if (ready) play('count');
    else if (remaining === 5) play('five');
    else if (remaining < 4) play('tick');
  });
  return (
    <View style={styles.viewport} testID="ordjakten-tv" pointerEvents="none">
      <View style={[styles.stage, { transform: [{ scale }] }]} testID={'ordjakten-tv-' + phase}>
        <Layer source={result || replay ? require('../assets/deep.jpg') : require('../assets/sea.jpg')} />
        {result ? <Podium state={state} players={players} /> : replay ?
          <Replay key={phase + state.spotlight?.path.join(',')} state={state} players={players} play={play} /> :
          <Course {...props} play={play} remaining={remaining} key={match + ':' + round} />}
        {!result && <Header state={state} seconds={ready ? state.seconds : remaining} />}
        {paused && <View style={styles.paused}><Label size={120}>Paus</Label></View>}
        <Surf state={state} height={1080} />
      </View>
    </View>
  );
}

export function TvScreen(props: Props) {
  return <Motion><Stage {...props} /></Motion>;
}

const styles = StyleSheet.create({
  viewport: { flex: 1, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', backgroundColor: ink.navy },
  stage: { flexShrink: 0, width: 1920, height: 1080, overflow: 'hidden', alignItems: 'center' },
  header: { position: 'absolute', top: 0, width: '100%', height: 156, flexDirection: 'row', alignItems: 'center',
    justifyContent: 'space-between', paddingHorizontal: 62, borderBottomWidth: 7, borderColor: ink.dark },
  logo: { width: 444, height: 86, transform: [{ rotate: '-3deg' }] },
  center: { position: 'absolute', left: 522, width: 876, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 35 },
  stripe: { width: 75, height: 40 },
  paused: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(4,23,51,0.86)' },
  round: { flexDirection: 'row', gap: 16, alignItems: 'center' },
  edge: { position: 'absolute', top: 156, left: 0, height: 751, width: 53 },
  right: { left: 1867, transform: [{ scaleX: -1 }] },
  checker: { position: 'absolute', top: 861, height: 49, width: 1920 },
  track: { height: 910, flexDirection: 'row' },
  lane: { flex: 1, alignItems: 'center' },
  rope: { position: 'absolute', left: -10, width: 20, top: 156, height: 706 },
  footer: { width: 1920, height: 170, backgroundColor: ink.hud, borderTopWidth: 5, borderColor: ink.dark, alignItems: 'center' },
  stands: { flex: 1, flexDirection: 'row' },
  stand: { flex: 1, alignItems: 'center', paddingTop: 16, borderEndWidth: 2, borderColor: ink.edge },
  name: { width: '95%', height: 57, justifyContent: 'center' },
  livery: { position: 'absolute', top: 0, width: '72%', height: 8, maxWidth: 190, borderBottomLeftRadius: 8, borderBottomRightRadius: 8 },
  ribbon: { position: 'absolute', top: 155, backgroundColor: ink.sun, paddingHorizontal: 42, paddingVertical: 11,
    borderBottomWidth: 6, borderColor: ink.navy, borderBottomLeftRadius: 26, borderBottomRightRadius: 26, maxWidth: 1550 },
  countdown: { position: 'absolute', top: 156, bottom: 170, width: '100%', backgroundColor: 'rgba(2,19,56,0.19)',
    alignItems: 'center', justifyContent: 'center' },
  go: { transform: [{ rotate: '-5deg' }], textShadowColor: ink.dark, textShadowOffset: { width: 3, height: 10 }, textShadowRadius: 2 },
});
