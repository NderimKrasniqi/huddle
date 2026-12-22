import type { TvGameScreenProps } from '@huddle/domain';
import { useStageScale } from '@huddle/ui/game-kit';
import { memo, useContext, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import { useClock } from './clock';
import { center, crane, deck, ease, mix, roof, storey } from './motion';
import { Scene } from './scene';
import { Podium, Ruler, Scores } from './scoreboard';
import { sky } from './sky';
import { useSounds } from './sounds';
import { countdown, countStepMs, heightAt, practice, results, roundMs, timer, totals, type State } from './state';
import { Surface } from './surface';
import { Art, hues, ink, Label, Motion, Reduced, Reveal } from './theme';
import { paintTower } from './tower';

type Props = TvGameScreenProps<State>;

const Header = memo(function Header({ s, time, rush, leader }: { s: State; time: string; rush: boolean; leader?: string }) {
  const training = practice(s);
  const end = s.phase === 'measure' || results(s);
  const ready = s.seats.filter(p => p.ready).length;
  const attempts = Math.max(...s.seats.map(p => p.drops));
  const lesson = attempts === 0 && !ready ? 'Släpp strax före mitten'
    : attempts <= 1 && !ready ? 'Tre perfekta ger en extra våning' : 'Högst torn på 45 s vinner';
  const center = training ? lesson : s.phase === 'measure' ? 'Vi mäter tornen'
    : s.phase === 'podium' ? 'Mellanställning' : 'Slutresultat';
  const right = training ? ready + ' av ' + s.seats.length + ' redo'
    : end ? s.rounds > 1 ? 'Totalt · ' + (s.round + 1) + '/' + s.rounds : '45 sekunder'
      : s.rounds > 1 ? 'Runda ' + (s.round + 1) + ' av ' + s.rounds : 'Högst torn vinner';
  return <View style={styles.bar}>
    <Art source={require('../assets/title.png')} x={222} y={44} w={419} h={68} />
    {training || end ? <View style={[styles.middle, training && { left: 440 }]}>
      <Reveal key={center}><Label size={training ? center.length > 29 ? 34 : 39 : 43}>{center}</Label></Reveal>
    </View> : <View style={[styles.timer, { backgroundColor: rush ? ink.red : ink.low }]}>
      <Art source={require('../assets/timer.png')} x={48} y={30} w={40} h={44} />
      <Label size={51} style={{ marginLeft: 52 }}>{time}</Label>
    </View>}
    <Label align="right" size={34} color={leader ? ink.gold : training ? ink.mint : ink.cream}
      style={{ maxWidth: 514, marginRight: 42 }}>{leader ? leader + ' tar ledningen!' : right}</Label>
  </View>;
});

function Count({ at, reduced }: { at: number; reduced: boolean }) {
  const digit = countdown(at);
  const scale = reduced ? 1 : 0.92 + 0.08 * ease((at - (3 - digit) * countStepMs) / 158);
  return <View style={styles.mask}>
    <View style={[styles.sign, { transform: [{ scale }] }]}>
      <View style={styles.face}>
        <Label display color={ink.gold} size={184} style={{ lineHeight: 198 }}>{digit}</Label>
        <View style={styles.lights}>{[0, 1, 2].map(j =>
          <View key={j} style={[styles.light, { backgroundColor: j >= 3 - digit ? ink.mint : ink.steel }]} />)}</View>
      </View>
    </View>
  </View>;
}

function Buildings({ props, at }: { props: Props; at: number }) {
  const { state: s } = props;
  const reduced = useContext(Reduced);
  const cursors = useMemo(() => s.seats.map((_, i) => crane(s, i)), [s]);
  const heights = s.seats.map(p => heightAt(p, at));
  const done = results(s);
  const measuring = s.phase === 'measure';
  const scan = measuring ? at - s.offset : 0;
  const ending = measuring || done;
  const elapsed = practice(s) || s.phase === 'countdown' ? 0 : Math.min(at, roundMs);
  const hi = Math.max(...s.seats.map((p, i) => {
    const d = p.last;
    if (!d || reduced || at < d.resolved) return heights[i]!;
    return mix(d.previousCount, heights[i]!, 1 - Math.exp(-0.007 * (at - d.resolved)));
  }));
  const zoom = done || (reduced && measuring) ? 1 : ease((scan - 350) / 1070);
  const values = ending ? totals(s) : heights.map(h => h * 3);
  const best = Math.max(...values);
  const progress = reduced ? 1 : ease((scan - 800) / 1650);
  const reading = Math.floor(best * progress / 3) * 3;
  const scores = measuring ? values.map(v => Math.min(v, reading)) : values;
  const scale = Math.min(storey, 339 * 3 / best);
  const leader = s.phase === 'play' && s.seats.find((seat, i) => {
    const d = seat.last;
    if (!d || d.missed || at < d.resolved || at - d.resolved > 1700 || values[i] !== best) return false;
    const other = Math.max(...heights.filter((_, j) => i !== j));
    return heights[i]! > other && d.previousCount <= other && other > 1;
  });
  const tops = s.seats.map(p => roof(p, hi, at));
  const measured = tops.map((y, i) => mix(y, deck - values[i]! * scale / 3, zoom));
  const scene = new Scene();
  sky(scene, elapsed, at + s.skyOffset, hi, reduced);
  if (zoom) for (let j = 1; j <= 9; j++) {
    scene.art(require('../assets/scan.png'), 720, deck - 44 * j, 1440, 2, 0, zoom * 0.34);
  }
  if (!done) scene.art(require('../assets/rail.png'), 720, 92, 1440, 34, 0, reduced && measuring ? 0 : 1 - ease(scan / 520));
  const captions = cursors.map((position, i) => paintTower(scene, s, i, at, position(at),
    tops[i]!, zoom, scale, reduced));
  if (done && !reduced) celebrate(scene, values, measured, (at - s.offset) / 1000);
  return <>
    <Surface scene={scene} />
    {captions}
    <Header s={s} time={timer(elapsed)} rush={elapsed >= 35000}
      leader={leader ? props.players.find(p => p.playerId === leader.playerId)?.nickname : undefined} />
    {measuring && <Ruler values={values} tops={measured} zoom={zoom} progress={progress} scores={scores} />}
    {done && <Podium {...props} values={values} tops={measured} />}
    {s.phase === 'countdown' && <Count at={at} reduced={reduced} />}
    <Scores {...props} values={scores} at={at} />
    {s.pausedAt !== undefined && <View style={styles.mask}>
      <Reveal><View style={styles.pause}>
        <Label display size={87} color={ink.gold}>Paus</Label>
        <Label size={36}>Värden fortsätter spelet</Label>
      </View></Reveal>
    </View>}
  </>;
}

function celebrate(scene: Scene, scores: number[], tops: number[], t: number) {
  if (t >= 1.1) return;
  const best = Math.max(...scores);
  scores.forEach((v, i) => {
    if (v !== best) return;
    const x = center(i, scores.length);
    for (let j = 0; j < 24; j++) {
      const vx = Math.cos(2.4 * j) * (92 + j * 7);
      const vy = 170 + j * 51 % 244;
      scene.rect(j % 3 ? ink.gold : hues[i]!, x + vx * t, tops[i]! - 14 - vy * t + 518 * t * t,
        14, 7, j + t * 11, Math.min(1, (1.1 - t) * 4), 1);
    }
  });
}

function Stage(props: Props) {
  const { state: s } = props;
  const scale = useStageScale() * 4 / 3;
  const at = useClock(s, props.clockRemainingMs);
  useSounds(s, at, props.createSound);
  return <View style={styles.viewport} testID="tornkampen-tv">
    <View style={[styles.stage, { transform: [{ scale }] }]} testID={'tornkampen-tv-' + s.phase}>
      <Buildings props={props} at={at} />
    </View>
  </View>;
}

export function TvScreen(props: Props) {
  return <Motion><Stage {...props} /></Motion>;
}

const styles = StyleSheet.create({
  viewport: { flex: 1, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', backgroundColor: ink.navy },
  stage: { flexShrink: 0, width: 1440, height: 810, overflow: 'hidden', backgroundColor: ink.navy },
  bar: { position: 'absolute', top: 0, width: 1440, height: 75, flexDirection: 'row', alignItems: 'center',
    justifyContent: 'flex-end', backgroundColor: ink.navy },
  middle: { position: 'absolute', left: 410, width: 620, alignItems: 'center' },
  timer: { position: 'absolute', left: 610, width: 220, height: 61, borderRadius: 14, justifyContent: 'center' },
  mask: { position: 'absolute', top: 109, height: 559, width: 1440, justifyContent: 'center',
    alignItems: 'center', backgroundColor: ink.navy + '44' },
  sign: { width: 256, height: 268, borderRadius: 36, borderWidth: 6, borderColor: ink.cream,
    backgroundColor: ink.low, alignItems: 'center', justifyContent: 'center' },
  face: { width: 210, height: 218, borderRadius: 23, backgroundColor: ink.navy },
  lights: { position: 'absolute', bottom: 14, width: 210, flexDirection: 'row', justifyContent: 'center', gap: 25 },
  light: { width: 24, height: 24, borderRadius: 12, borderWidth: 4, borderColor: ink.low },
  pause: { backgroundColor: ink.low, borderRadius: 30, paddingHorizontal: 56, paddingVertical: 36 },
});
