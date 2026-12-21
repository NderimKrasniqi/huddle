import type { TvGameScreenProps } from '@huddle/domain';
import { useStageScale } from '@huddle/ui/game-kit';
import { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';

import { follow, initial, overview, type Camera } from './camera';
import { clamp, courses, holeIndex, width } from './course';
import { Fairway } from './fairway';
import { riding, simulate, type Frame } from './physics';
import { Backdrop } from './scenery';
import { Scorecard, Seats } from './scoreboard';
import { useSounds } from './sounds';
import { beat, complete, duration, results, type State } from './state';
import { Art, balls, Enter, ink, Label, Motion, Reduced, regions, teams, Wipe } from './theme';

type Props = TvGameScreenProps<State>;

function CourseMap({ state, frame, cam }: { state: State; frame: Frame; cam: Camera }) {
  const { cup, landmarks, world, tee } = courses[holeIndex(state)]!;
  const theme = regions[world];
  const reduced = useContext(Reduced);
  if (overview(state, reduced)) {
    if (state.phase !== 'aim' || state.limit < 6 || state.turn === state.limit) return null;
    return <>{landmarks.map(([x, name]) => {
      const w = 56 + 16 * name.length;
      const left = clamp((x - cam.x) * cam.scale + 720 - w / 2, 20, 1420 - w);
      return <View key={name} style={[styles.mark, { left, width: w, backgroundColor: theme.base }]}>
        <View style={[styles.pointer, { backgroundColor: theme.base }]} />
        <Label size={30}>{name}</Label>
      </View>;
    })}</>;
  }
  if (cam.focus > 0.07) return null;
  const px = (x: number) => 64 + 1312 * x / width;
  const left = px(cam.x - 720 / cam.scale), right = px(cam.x + 720 / cam.scale);
  const dots = frame.balls.map((b, i) => ({ ...b, i })).filter(b => !b.done).sort((a, b) => a.x - b.x);
  const team = dots.every(b => b.x === tee.x && b.y === tee.y) && teams[dots.reduce((v, b) => v | (1 << b.i), 0)];
  return <View style={[styles.map, { backgroundColor: theme.base }]}>
    <View style={styles.track} />
    <View style={[styles.track, { left, width: right - left, backgroundColor: theme.light }]} />
    {[left, right].map(x => <View key={x} style={{ position: 'absolute', top: 10, left: x, width: 4, height: 15,
      backgroundColor: theme.light }} />)}
    <Art source={require('../assets/pin.png')} x={px(cup[0]) + 10} y={17} w={28} h={31} />
    {team ? <Art source={team} x={px(tee.x)} y={17} w={35} /> : dots.map((b, i) => {
      const cursor = Math.min(1390, Math.max(...dots.slice(0, i + 1).map((d, j) => px(d.x) + 23 * (i - j))));
      return <Art key={b.i} source={balls[b.i]} x={cursor} y={17} w={27} />;
    })}
  </View>;
}

function stationary(s: State, at: number): Frame {
  const time = s.phase === 'locked' ? s.time : s.time + at / 1000;
  return { at, time, balls: s.seats.map(p => ({
    x: p.x, y: riding(holeIndex(s), p, s.time, time), vx: 0, spin: 0, air: 0, airTime: 0, sky: false, done: !!p.sunk, wet: false,
  })) };
}

function Course({ props, play }: { props: Props; play: (key: string) => void }) {
  const { state, players, clockRemainingMs } = props;
  const { phase, round } = state;
  const reduced = useContext(Reduced);
  const [loaded, setLoaded] = useState(false);
  const reveal = useCallback(() => setLoaded(true), []);
  const replay = useMemo(() => phase === 'roll' ? simulate(state, true) : undefined, [phase, state]);
  const key = beat(state);
  const length = duration(state);
  const start = length - (clockRemainingMs ?? length);
  const [view, setView] = useState({ key, at: start, cam: initial });
  const cam = view.cam;
  const at = view.key === key ? view.at : start;
  const seconds = useRef(0);
  const heard = useRef({ key: '', at: 0 });
  const lastDraw = useRef(0);
  const frameIndex = replay?.frames.findLastIndex(f => f.at <= at) ?? -1;
  const frame = replay?.frames[frameIndex] ?? stationary(state, at);
  const history = replay?.frames.slice(Math.max(0, frameIndex - (frame.balls.some(b => b.sky && b.air) ? 14 : 8)), frameIndex + 1) ?? [];
  const hits = replay?.hits.filter(h => h.at <= at && at - h.at < 1450) ?? [];
  const sink = hits.find(h => h.kind === 'sink');
  const close = hits.some(h => h.kind === 'close' && at - h.at < 900);
  const course = courses[holeIndex(state)]!;
  const theme = regions[course.world];
  const goalX = (course.cup[0] - cam.x) * cam.scale + 720;
  const countdown = Math.ceil((length - at) / 1000);

  useEffect(() => {
    if (phase === 'aim' && countdown > 0 && countdown <= 5 && seconds.current !== countdown) play('tick');
    seconds.current = countdown;
  }, [countdown, phase, play]);
  useEffect(() => {
    const origin = Date.now() - start;
    let id = 0;
    function draw() {
      const now = Date.now();
      const elapsed = clamp(now - origin, 0, length);
      const delta = Math.min(80, now - lastDraw.current);
      if (delta >= (replay || state.phase === 'locked' || elapsed < 850 ? 15 : 40) || elapsed >= length) {
        lastDraw.current = now;
        const current = replay?.frames.findLast(f => f.at <= elapsed) ?? stationary(state, elapsed);
        const zoom = replay?.hits.some(h => h.kind === 'close' && elapsed >= h.at && elapsed - h.at < 900) ?? false;
        const impact = replay?.hits.findLast(h => h.at <= elapsed && ['sky', 'land', 'bang', 'crack'].includes(h.kind));
        const kick = impact ? (impact.kind === 'bang' ? 7 : 3) * Math.exp((impact.at - elapsed) * 0.014) : 0;
        setView(prev => ({ key, at: elapsed, cam: follow(prev.cam, state, current, delta / 1000, zoom, reduced, kick) }));
        if (replay) {
          const since = heard.current.key === key ? heard.current.at : Math.max(0, start - 65);
          for (const hit of replay.hits) {
            if (hit.at <= since || hit.at > elapsed || elapsed - hit.at >= 140) continue;
            play(hit.kind);
            if (hit.kind === 'sink' && state.turn < course.par) play('birdie');
          }
          heard.current = { key, at: elapsed };
        }
      }
      if (elapsed < length) id = requestAnimationFrame(draw);
    }
    id = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(id);
  }, [key, state, length, start, replay, play, reduced, course.par]);

  const last = phase === 'stop' && complete(state);
  const winner = sink && players.find(p => p.playerId === state.seats[sink.index]?.playerId);
  const message = phase === 'locked' ? 'Alla redo!' : last ? 'Hålet klart!'
    : winner && state.turn === 1 ? winner.nickname + ' på ett slag!' : close ? 'På väg in?'
      : '';
  return <>
    <View style={{ position: 'absolute', width, height: 810, left: 720 - width / 2, top: 0,
      transform: [{ translateX: (width / 2 - cam.x) * cam.scale },
        { translateY: (405 - cam.y) * cam.scale - 8 }, { scale: cam.scale }] }}>
      <Backdrop hole={holeIndex(state)} onReady={reveal} />
      <Fairway state={state} frame={frame} history={history} hits={hits} at={at} />
    </View>
    {(goalX > 1417 || goalX < 23) && !overview(state, reduced) && <Art source={require('../assets/goal.png')} w={84} h={72} x={goalX < 23 ? 66 : 1374} mirror={goalX < 23}
      y={clamp(397 + (course.cup[1] - cam.y) * cam.scale, 215, 562)} />}
    <CourseMap state={state} frame={frame} cam={cam} />
    <Image source={require('../assets/wordmark.png')} style={styles.logo} fadeDuration={0} accessibilityLabel="Studsgolf" />
    {phase === 'aim' && <View style={[styles.plate, styles.clock, { backgroundColor: theme.base }, countdown <= 5 && { backgroundColor: ink.gold }]}>
      <Label size={37} color={countdown <= 5 ? ink.pine : ink.cream} testID="studsgolf-tv-shot-time">
        {Math.max(0, countdown)} s
      </Label>
    </View>}
    <View style={[styles.plate, { backgroundColor: theme.base }]}>
      <Label size={33} color={ink.gold}>{round + 1}/{state.rounds}</Label>
      <View style={[styles.divider, { backgroundColor: theme.trim }]} />
      <Label size={33} style={{ maxWidth: 284 }}>{course.name}</Label>
      <View style={[styles.divider, { backgroundColor: theme.trim }]} />
      <Label size={33}>Par {course.par}</Label>
    </View>
    {!!message && <View style={styles.pop}><Enter key={message}>
      <Label size={37} style={styles.message} color={ink.pine}>{message}</Label>
    </Enter></View>}
    {phase === 'aim' && (state.limit < 6 || state.turn === state.limit) &&
      <View style={styles.banner}><Label size={31} color={ink.pine}>
        {state.turn === state.limit ? 'Sista slaget' : 'Två slag kvar'}
      </Label></View>}
    <Seats state={state} players={players} sunkMask={frame.balls.reduce((mask, b, i) => b.done ? mask | (1 << i) : mask, 0)} />
    <Wipe width={1440} waiting={loaded ? undefined : course.name} />
    {last && <Wipe width={1440} closing />}
  </>;
}

function Stage(props: Props) {
  const { state, players } = props;
  const scale = useStageScale() * 4 / 3;
  const play = useSounds(state, props.createSound);
  const end = results(state);
  return <View style={styles.viewport} testID="studsgolf-tv">
    <View style={[styles.stage, { transform: [{ scale }] }]} testID={'studsgolf-tv-' + state.phase}>
      {end ? <>
        <View style={{ position: 'absolute', width, height: 810, right: 0 }}>
          <Backdrop hole={holeIndex({ first: state.first, round: state.phase === 'finished' ? 0 : state.round + 1 })} />
          <Backdrop hole={holeIndex(state)} />
        </View>
        <Scorecard state={state} players={players} />
        <Wipe width={1440} />
      </> : <Course key={state.match + ':' + state.round} props={props} play={play} />}
    </View>
  </View>;
}

export function TvScreen(props: Props) {
  return <Motion><Stage {...props} /></Motion>;
}

const styles = StyleSheet.create({
  viewport: { flex: 1, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', backgroundColor: ink.pine },
  stage: { flexShrink: 0, width: 1440, height: 810, overflow: 'hidden', backgroundColor: ink.foam },
  plate: { position: 'absolute', top: 39, right: 44, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 19,
    height: 64, gap: 15, borderRadius: 18, backgroundColor: ink.pine },
  clock: { right: 667, width: 128, justifyContent: 'center', paddingHorizontal: 0 },
  divider: { width: 2, height: 36, backgroundColor: ink.rim },
  logo: { position: 'absolute', top: 13, left: 39, width: 438, height: 118, transform: [{ rotate: '-5deg' }] },
  pop: { position: 'absolute', left: 470, top: 44, width: 348, alignItems: 'center' },
  message: { maxWidth: 348, paddingHorizontal: 25, paddingVertical: 8, backgroundColor: ink.gold, borderRadius: 15, borderBottomWidth: 5, borderColor: ink.clay },
  banner: { position: 'absolute', bottom: 150, right: 44, borderRadius: 14, paddingHorizontal: 20,
    paddingVertical: 8, backgroundColor: ink.cream },
  mark: { position: 'absolute', top: 611, height: 48, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 9, borderRadius: 13, backgroundColor: ink.pine },
  pointer: { position: 'absolute', top: -7, width: 16, height: 16, transform: [{ rotate: '45deg' }] },
  map: { position: 'absolute', top: 664, height: 37, width: 1440, backgroundColor: ink.pine },
  track: { position: 'absolute', top: 14, left: 64, width: 1312, height: 7, borderRadius: 5, backgroundColor: ink.cream, opacity: 0.72 },
});
