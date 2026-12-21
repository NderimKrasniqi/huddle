import type { TvGameScreenProps } from '@huddle/domain';
import { useStageScale } from '@huddle/ui/game-kit';
import { memo, useContext, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import { useClock } from './clock';
import { center, crane, ease, mix, roof } from './motion';
import { Scene } from './scene';
import { Podium, Ruler, Scores } from './scoreboard';
import { sky } from './sky';
import { useSounds } from './sounds';
import { heightAt, origin, results, roundMs, type State } from './state';
import { Surface } from './surface';
import { Art, hues, ink, Label, Motion, Reduced, Reveal } from './theme';
import { paintTower } from './tower';

type Props = TvGameScreenProps<State>;

const Header = memo(function Header({ seconds, round, rounds }: { seconds: number; round: number; rounds: number }) {
  const rush = seconds <= 10;
  return <View style={styles.bar}>
    <Art source={require('../assets/title.png')} x={238} y={44} w={475} h={80} />
    <View style={styles.timerBorder}>
      <View style={[styles.timer, { backgroundColor: rush ? ink.red : ink.dark }]}>
        <Art source={require('../assets/timer.png')} x={36} y={35} w={44} h={48} />
        <Label size={52} style={{ marginLeft: 52 }}>0:{String(seconds).padStart(2, '0')}</Label>
      </View>
    </View>
    {rush ? <View style={styles.rush}><Reveal>
      <Art source={require('../assets/rush.png')} x={205} y={26} w={402} h={52} />
      <Label display size={42} color={ink.gold} style={{ width: 410, lineHeight: 52 }}>Slutspurt!</Label>
    </Reveal></View> : <Label align="right" size={37} style={{ marginRight: 50 }}>
      {rounds > 1 ? 'Runda ' + round + ' av ' + rounds : 'Högsta tornet vinner'}
    </Label>}
  </View>;
});

function Buildings({ props, at }: { props: Props; at: number }) {
  const { state: s } = props;
  const reduced = useContext(Reduced);
  const cursors = useMemo(() => s.seats.map((_, i) => crane(s, i)), [s]);
  const heights = s.seats.map(p => heightAt(p, at));
  const measuring = s.phase === 'measure';
  const scan = measuring ? at - origin(s) : 0;
  const camera = s.seats.map((p, i) => {
    const d = p.last;
    if (!d || reduced || at < d.resolved) return heights[i]!;
    return mix(d.previousCount, heights[i]!, 1 - Math.exp(-0.007 * (at - d.resolved)));
  });
  const hi = Math.max(...camera);
  const lo = Math.min(...camera);
  const zoom = reduced && measuring ? 1 : ease(scan / 920);
  const best = Math.max(...heights) * 3;
  const scale = Math.min(54, 1122 / best);
  const m = Math.min(best, Math.floor(ease((scan - 770) / 2450) * best * 1.08));
  const values = heights.map(h => h * 3);
  const scene = new Scene();
  sky(scene, at, hi, reduced);
  if (measuring) scene.rect(ink.navy, 720, 405, 1440, 810, 0, zoom * 0.35);
  else scene.art(require('../assets/rail.png'), 720, 92, 1440, 34);
  const captions = cursors.map((position, i) => paintTower(scene, s, i, at, position(at),
    roof(heights[i]!, hi, lo), zoom, scale, reduced));
  return <>
    <Surface scene={scene} />
    {captions}
    {!measuring && s.seats.map((seat, i) => (
      <View key={seat.playerId} style={[styles.lane, { left: center(i, s.seats.length) - 23, backgroundColor: hues[i] }]}>
        <Label display size={31} color={ink.dark}>{i + 1}</Label>
      </View>
    ))}
    {measuring ? <>
      <View style={[styles.bar, { height: 104, justifyContent: 'center' }]}>
        <Label size={35} style={{ position: 'absolute', left: 50 }}>Runda {s.round + 1} av {s.rounds}</Label>
        {m < best && <Label display size={62} color={ink.gold}>Höjdmätning</Label>}
        <Art source={require('../assets/stripe.png')} w={1440} h={10} x={720} y={102} />
      </View>
      {scan > 750 && <Ruler props={props} values={values} m={m} scale={scale} />}
    </> : <Header round={s.round + 1} rounds={s.rounds} seconds={Math.max(0, Math.ceil((roundMs - at) / 1000))} />}
    <Scores {...props} values={measuring ? values.map(v => Math.min(v, m)) : values} measuring={measuring} done={m === best} />
  </>;
}

function Stage(props: Props) {
  const { state: s } = props;
  const scale = useStageScale() * 4 / 3;
  const at = useClock(s, props.clockRemainingMs);
  useSounds(s, at, props.createSound);
  return <View style={styles.viewport} testID="tornkampen-tv">
    <View style={[styles.stage, { transform: [{ scale }] }]} testID={'tornkampen-tv-' + s.phase}>
      {results(s) ? <Podium {...props} /> : <Buildings props={props} at={at} />}
    </View>
  </View>;
}

export function TvScreen(props: Props) {
  return <Motion><Stage {...props} /></Motion>;
}

const styles = StyleSheet.create({
  viewport: { flex: 1, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', backgroundColor: ink.navy },
  stage: { flexShrink: 0, width: 1440, height: 810, overflow: 'hidden', backgroundColor: ink.navy },
  bar: { position: 'absolute', top: 0, width: 1440, height: 76, flexDirection: 'row', alignItems: 'center',
    justifyContent: 'flex-end', backgroundColor: ink.navy },
  timerBorder: { position: 'absolute', top: -8, left: 604, height: 99, width: 232, backgroundColor: ink.navy,
    borderRadius: 19, paddingHorizontal: 11, paddingTop: 14 },
  lane: { position: 'absolute', top: 77, width: 46, height: 44, alignItems: 'center', justifyContent: 'center',
    borderWidth: 3, borderColor: ink.dark, borderRadius: 9 },
  timer: { height: 72, width: 210, borderRadius: 13, justifyContent: 'center' },
  rush: { marginRight: 35, transform: [{ rotate: '-2deg' }] },
});
