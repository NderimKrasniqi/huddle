import type { TvGameScreenProps } from '@huddle/domain';
import { useStageScale } from '@huddle/ui/game-kit';
import { useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';

import { follow, initial, type Camera } from './camera';
import { clamp, courses, width } from './course';
import { Backdrop, Fairway } from './fairway';
import { riding, simulate, type Frame } from './physics';
import { Scorecard, Seats } from './scoreboard';
import { useSounds } from './sounds';
import { beat, complete, duration, results, type State } from './state';
import { Art, balls, Enter, ink, Label, Motion, Reduced, Wipe } from './theme';

type Props = TvGameScreenProps<State>;

function CourseMap({ state, frame, cam }: { state: State; frame: Frame; cam: Camera }) {
  const { cup, boost } = courses[state.round]!;
  if (state.wide) {
    const marks: [number, string][] = state.round === 1 ? [[431, 'Tunnel']] : [
      state.round === 2 ? [700, 'Färjan'] : [220, 'Utslag'], [boost[0], 'Fartpil'],
    ];
    marks.push([cup[0], 'Flagga']);
    return <>{marks.map(([x, name]) =>
      <View key={name} style={[styles.mark, { left: clamp(x * 1440 / width - 80, 14, 1266) }]}>
        <Label size={30}>{name}</Label>
      </View>)}</>;
  }
  const px = (x: number) => 64 + 1312 * x / width;
  const left = px(cam.x - 720 / cam.scale), right = px(cam.x + 720 / cam.scale);
  const dots = frame.balls.map((b, i) => ({ ...b, i })).filter(b => !b.done).sort((a, b) => a.x - b.x);
  return <View style={styles.map}>
    <View style={styles.track} />
    <View style={[styles.track, { left, width: right - left, backgroundColor: ink.rail }]} />
    {[left, right].map(x => <View key={x} style={{ position: 'absolute', top: 10, left: x, width: 4, height: 15,
      backgroundColor: ink.rail }} />)}
    <Art source={require('../assets/pin.png')} x={px(cup[0]) + 10} y={17} w={28} h={31} />
    {dots.map((b, i) => {
      const cursor = Math.min(1390, Math.max(...dots.slice(0, i + 1).map((d, j) => px(d.x) + 23 * (i - j))));
      return <Art key={b.i} source={balls[b.i]} x={cursor} y={17} w={27} />;
    })}
  </View>;
}

function stationary(s: State, at: number): Frame {
  const time = s.time + at / 1000;
  return { at, time, balls: s.seats.map(p => ({
    x: p.x, y: riding(s.round, p, s.time, time), vx: 0, spin: 0, air: 0, done: !!p.sunk, wet: false,
  })) };
}

function Course({ props, play }: { props: Props; play: (key: string) => void }) {
  const { state, players, clockRemainingMs } = props;
  const { phase, round } = state;
  const reduced = useContext(Reduced);
  const replay = useMemo(() => phase === 'roll' ? simulate(state, true) : undefined, [phase, state]);
  const key = beat(state);
  const length = duration(state);
  const start = length - (clockRemainingMs ?? length);
  const [view, setView] = useState({ key, at: start, cam: initial });
  const cam = view.cam;
  const at = view.key === key ? view.at : start;
  const heard = useRef({ key: '', at: 0 });
  const lastDraw = useRef(0);
  const frameIndex = replay?.frames.findLastIndex(f => f.at <= at) ?? -1;
  const frame = replay?.frames[frameIndex] ?? stationary(state, at);
  const history = replay?.frames.slice(Math.max(0, frameIndex - 8), frameIndex + 1) ?? [];
  const hits = replay?.hits.filter(h => h.at <= at && at - h.at < 1450) ?? [];
  const sink = hits.find(h => h.kind === 'sink');
  const close = hits.some(h => h.kind === 'close' && at - h.at < 900);
  const course = courses[round]!;
  const goalX = (course.cup[0] - cam.x) * cam.scale + 720;
  const countdown = Math.ceil((length - at) / 1000);

  useEffect(() => {
    const origin = Date.now() - start;
    let id = 0;
    function draw() {
      const now = Date.now();
      const elapsed = clamp(now - origin, 0, length);
      const delta = Math.min(80, now - lastDraw.current);
      if (delta >= (replay || state.wide ? 15 : 40) || elapsed >= length) {
        lastDraw.current = now;
        const current = replay?.frames.findLast(f => f.at <= elapsed) ?? stationary(state, elapsed);
        const zoom = replay?.hits.some(h => h.kind === 'close' && elapsed >= h.at && elapsed - h.at < 900) ?? false;
        setView(prev => ({ key, at: elapsed, cam: follow(prev.cam, state, current, delta / 1000, zoom, reduced) }));
        if (replay) {
          const since = heard.current.key === key ? heard.current.at : Math.max(0, start - 65);
          for (const hit of replay.hits) if (hit.at > since && hit.at <= elapsed && elapsed - hit.at < 140) play(hit.kind);
          heard.current = { key, at: elapsed };
        }
      }
      if (elapsed < length) id = requestAnimationFrame(draw);
    }
    id = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(id);
  }, [key, state, length, start, replay, play, reduced]);

  const last = phase === 'stop' && complete(state);
  const winner = sink && players.find(p => p.playerId === state.seats[sink.index]?.playerId);
  const message = phase === 'locked' ? 'Alla redo!' : last ? 'Hålet klart!'
    : winner && state.turn === 1 ? winner.nickname + ' på ett slag!' : close ? 'På väg in?'
      : '';
  return <>
    <View style={{ position: 'absolute', width, height: 810, left: 720 - width / 2, top: 0,
      transform: [{ translateX: (width / 2 - cam.x) * cam.scale },
        { translateY: (405 - cam.y) * cam.scale - 8 }, { scale: cam.scale }] }}>
      <Fairway state={state} frame={frame} history={history} hits={hits} at={at} />
    </View>
    {goalX > 1417 && !state.wide && <Art source={require('../assets/goal.png')} w={84} h={72} x={1374}
      y={clamp(397 + (course.cup[1] - cam.y) * cam.scale, 215, 562)} />}
    <CourseMap state={state} frame={frame} cam={cam} />
    <Image source={require('../assets/wordmark.png')} style={styles.logo} fadeDuration={0} accessibilityLabel="Studsgolf" />
    {phase === 'aim' && <View style={[styles.plate, styles.clock, countdown <= 5 && { backgroundColor: ink.gold }]}>
      <Label size={37} color={countdown <= 5 ? ink.pine : ink.cream} testID="studsgolf-tv-shot-time">
        {Math.max(0, countdown)} s
      </Label>
    </View>}
    <View style={styles.plate}>
      <Label size={37} color={ink.gold}>Hål {round + 1}/{state.rounds}</Label>
      <View style={styles.divider} /><Label size={37}>{course.name}</Label>
    </View>
    {!!message && <View style={styles.pop}><Enter key={message}>
      <Label size={37} style={styles.message} color={ink.pine}>{message}</Label>
    </Enter></View>}
    {phase === 'aim' && (state.limit < 6 || state.turn === state.limit) &&
      <View style={styles.banner}><Label size={31} color={ink.pine}>
        {state.turn === state.limit ? 'Sista slaget' : 'Två slag kvar'}
      </Label></View>}
    <Seats state={state} players={players} frame={frame} />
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
        <View style={{ position: 'absolute', width, height: 810, right: 0 }}><Backdrop round={state.round} /></View>
        <Scorecard state={state} players={players} />
      </> : <Course key={state.match + ':' + state.round} props={props} play={play} />}
      <Wipe key={[state.match, state.round, end].join(':')} width={1440} />
    </View>
  </View>;
}

export function TvScreen(props: Props) {
  return <Motion><Stage {...props} /></Motion>;
}

const styles = StyleSheet.create({
  viewport: { flex: 1, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', backgroundColor: ink.pine },
  stage: { flexShrink: 0, width: 1440, height: 810, overflow: 'hidden', backgroundColor: ink.foam },
  plate: { position: 'absolute', top: 39, right: 44, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 22,
    height: 69, gap: 18, borderRadius: 18, backgroundColor: ink.pine },
  clock: { right: 648, width: 144, justifyContent: 'center', paddingHorizontal: 0 },
  divider: { width: 2, height: 36, backgroundColor: ink.rim },
  logo: { position: 'absolute', top: 13, left: 39, width: 438, height: 118, transform: [{ rotate: '-5deg' }] },
  pop: { position: 'absolute', left: 456, top: 44, width: 524, alignItems: 'center' },
  message: { maxWidth: 514, paddingHorizontal: 25, paddingVertical: 8, backgroundColor: ink.gold, borderRadius: 15, borderBottomWidth: 5, borderColor: ink.clay },
  banner: { position: 'absolute', bottom: 150, right: 44, borderRadius: 14, paddingHorizontal: 20,
    paddingVertical: 8, backgroundColor: ink.cream },
  mark: { position: 'absolute', top: 562, width: 160, paddingVertical: 6, borderRadius: 13, backgroundColor: ink.pine },
  map: { position: 'absolute', top: 664, height: 37, width: 1440, backgroundColor: ink.pine },
  track: { position: 'absolute', top: 14, left: 64, width: 1312, height: 7, borderRadius: 5, backgroundColor: ink.rim },
});
