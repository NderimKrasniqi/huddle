import type { TvGameScreenProps } from '@huddle/domain';
import { useStageScale } from '@huddle/ui/game-kit';
import { useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';

import { follow, initial, overview, type Camera } from './camera';
import { clamp, courses, holeIndex, shotName, width } from './course';
import { Fairway } from './fairway';
import { simulate, type Frame } from './physics';
import { Backdrop } from './scenery';
import { Scorecard, Seats } from './scoreboard';
import { useSounds } from './sounds';
import { beat, duration, loweredLimit, results, type State } from './state';
import { Art, balls, Enter, HoleTransition, hues, ink, Label, Motion, Reduced, regions, teams } from './theme';
import { useTurnReminder } from './use-turn-reminder';

type Props = TvGameScreenProps<State>;

function CourseMap({ state, frame, cam }: { state: State; frame: Frame; cam: Camera }) {
  const { cup, landmarks, world, tee } = courses[holeIndex(state)]!;
  const theme = regions[world];
  const reduced = useContext(Reduced);
  if (overview(state, reduced, frame.at) && !state.practice && !results(state)) {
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

  const px = (x: number) => 64 + 1312 * x / width;
  const left = px(cam.x - 720 / cam.scale), right = px(cam.x + 720 / cam.scale);
  const dots = frame.balls.map((b, i) => ({ ...b, i })).filter(b => !b.done && (!state.practice || b.i === state.active)).sort((a, b) => a.x - b.x);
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
  const time = s.seats[s.active]!.elapsed;
  return { at, time, balls: s.seats.map(p => ({
    x: p.x, y: p.y, mask: p.mask, vx: 0, spin: 0, air: 0, airTime: 0, sky: false, done: !!p.sunk, wet: false,
  })) };
}

function Course({ props, play }: { props: Props; play: (key: string) => void }) {
  const { state, players, clockRemainingMs } = props;
  const { phase, round } = state;
  const reduced = useContext(Reduced);
  const player = state.seats[state.active]!;
  const name = players.find(p => p.playerId === player.playerId)?.nickname ?? 'Spelare';
  const replay = useMemo(() => phase === 'roll' ? simulate(state, true) : undefined, [phase, state]);
  const key = beat(state);
  const length = duration(state);
  const paused = state.pausedAt !== undefined;
  const start = state.pausedAt ?? Math.max(state.resumedAt, length - (clockRemainingMs ?? length));
  const timer = useRef({ key: '', origin: 0 });
  const [view, setView] = useState({ key, at: start, cam: initial, active: state.active, from: state.active });
  const cam = view.cam;
  const at = paused || view.key !== key ? start : view.at;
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
    if (paused) return;
    if (timer.current.key !== key || length) timer.current = { key, origin: Date.now() - start };
    const { origin } = timer.current;
    const settle = Date.now() + (state.practice && !state.serial ? 2500 : 1600);
    let id = 0;
    let timerId: ReturnType<typeof setTimeout> | undefined;
    function draw() {
      const now = Date.now();
      const elapsed = clamp(now - origin, 0, length || Infinity);
      const delta = Math.min(80, now - lastDraw.current);
      const idle = !replay && now >= settle;
      if (delta >= (replay || elapsed < 1250 ? 15 : 40) || (length && elapsed >= length)) {
        lastDraw.current = now;
        const current = replay?.frames.findLast(f => f.at <= elapsed) ?? stationary(state, elapsed);
        const zoom = replay?.hits.some(h => h.kind === 'close' && elapsed >= h.at && elapsed - h.at < 900) ?? false;
        const impact = replay?.hits.findLast(h => h.at <= elapsed && ['sky', 'land', 'bang', 'crack', 'glass1', 'glass2', 'bank'].includes(h.kind));
        const kick = impact ? (impact.kind === 'bang' ? 7 : 3) * Math.exp((impact.at - elapsed) * 0.014) : 0;
        setView(prev => ({ key, at: elapsed, active: state.active,
          from: prev.active === state.active ? prev.from : prev.active,
          cam: follow(prev.cam, state, current, delta / 1000, zoom, reduced, kick) }));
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
      if (length && elapsed >= length) return;
      if (idle && !length && (results(state) || elapsed >= 5100)) return;
      if (idle) timerId = setTimeout(draw, 120);
      else id = requestAnimationFrame(draw);
    }
    id = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(id); clearTimeout(timerId); };
  }, [key, state, paused, length, start, replay, play, reduced, course.par]);

  const special = hits.findLast(h => at - h.at < 950 && ['gate', 'bank', 'glass1', 'glass2', 'weak'].includes(h.kind));
  const impact = special?.kind === 'gate' ? 'Bommen öppnas!' : special?.kind === 'bank' ? 'Vallslag!'
    : special?.kind === 'glass1' ? 'Isen sprack!' : special?.kind === 'glass2' ? 'Dubbelkross!'
      : special?.kind === 'weak' ? 'Lite mer kraft!' : '';
  const intro = course.mechanism === 'lock' ? 'Träffa knappen' : course.mechanism === 'bank' ? 'Valla mot räcket'
    : course.mechanism === 'glass' ? 'Krossa isen' : '';
  const first = state.seats.every(p => !p.shots);
  const remind = useTurnReminder(state);
  const message = loweredLimit(state) ? 'I mål! Nu max ' + state.limit + ' slag' : remind ? name + ', din tur!'
    : phase === 'stop' ? state.timedOut ? 'Tiden ute' : player.sunk ? shotName(course, player.sunk)
    : player.broke ? 'Isen brast!' : player.wet ? course.world === 1 ? 'I ravinen!' : 'Plums!' : ''
    : sink ? shotName(course, state.turn) : close ? 'På väg in?' : impact || (phase !== 'aim' || state.practice ? ''
      : first && at < 5000 && intro ? intro : at < 1100 ? name + ' · slag ' + state.turn
        : state.turn === state.limit ? 'Sista slaget' : '');
  const bx = (player.x - cam.x) * cam.scale + 720, by = (player.y - cam.y) * cam.scale + 397;
  const labelWidth = clamp(name.length * 22 + 36, 118, 335);
  const u = clamp(at / 625, 0, 1);
  const hop = u < 0.74 ? 137 * Math.sin(Math.PI * u / 0.74) : 39 * Math.sin(Math.PI * (u - 0.74) / 0.26);
  const distance = state.active - view.from;
  const x = 1440 * (0.5 + view.from + distance * u * u * (3 - 2 * u)) / state.seats.length;
  return <>
    <View style={{ position: 'absolute', width, height: 810, left: 720 - width / 2, top: 0,
      transform: [{ translateX: (width / 2 - cam.x) * cam.scale },
        { translateY: (405 - cam.y) * cam.scale - 8 }, { scale: cam.scale }] }}>
      <Backdrop hole={holeIndex(state)} />
      <Fairway state={state} frame={frame} history={history} hits={hits} at={at} />
    </View>
    {(goalX > 1417 || goalX < 23) && !overview(state, reduced, at) && <Art source={require('../assets/goal.png')} w={84} h={72} x={goalX < 23 ? 66 : 1374} mirror={goalX < 23}
      y={clamp(397 + (course.cup[1] - cam.y) * cam.scale, 215, 562)} />}
    <CourseMap state={state} frame={frame} cam={cam} />
    <Image source={theme.logo} style={styles.logo} fadeDuration={0} accessibilityLabel="Studsgolf" />
    <View style={[styles.plate, { backgroundColor: theme.base }]}>
      <Label size={33} color={ink.gold}>{state.practice ? 'Övning' : 'Hål ' + (round + 1)}</Label>
      <Label size={33} style={{ maxWidth: 284 }}>{course.name}</Label>
      <View style={[styles.divider, { backgroundColor: theme.trim }]} />
      <Label size={33} testID="studsgolf-tv-shot-time">{phase === 'aim' && length ? countdown + ' s' : 'Par ' + course.par}</Label>
    </View>
    {phase === 'aim' && !player.power && bx > 30 && bx < 1410 && <View style={[styles.tag, {
      width: labelWidth, left: clamp(bx - labelWidth / 2, 20, 1420 - labelWidth),
      top: clamp(by + (by < 293 ? 67 : -121), 118, 540), backgroundColor: theme.base,
      opacity: clamp((685 - Math.abs(720 - bx)) / 46, 0, 1),
    }]}>
      <View style={[styles.pointer, { top: by < 293 ? -8 : 40, backgroundColor: theme.base }]} />
      <Label size={33} color={hues[state.active]}>{name}</Label>
    </View>}
    {!!message && <View style={styles.pop}><Enter key={message}>
      <Label size={35} style={styles.message} color={ink.pine}>{message}</Label>
    </Enter></View>}
    {state.practice && phase === 'aim' && <View style={styles.tip}><Enter>
      <Label size={36} style={[styles.message, { maxWidth: 1220 }]} color={theme.base}>{course.hint}</Label>
    </Enter></View>}
    <Seats state={state} players={players} sunkMask={frame.balls.reduce((mask, b, i) => b.done ? mask | (1 << i) : mask, 0)} />
    {!reduced && phase === 'aim' && !state.practice && !!distance && view.active === state.active && u < 1 &&
      <Art source={balls[state.active]} x={x} y={635 - hop} w={60 * Math.min(1, (1 - u) * 9, u * 9)} angle={u * distance * 3} />}
    {results(state) && <Scorecard state={state} players={players} />}
    {paused && <View style={[StyleSheet.absoluteFill, { justifyContent: 'center', alignItems: 'center', backgroundColor: '#042F2799' }]}>
      <Enter><Label size={90} script>Paus</Label><Label size={38}>{course.name} · Par {course.par}</Label></Enter>
    </View>}
  </>;
}

function Stage(props: Props) {
  const { state } = props;
  const scale = useStageScale() * 4 / 3;
  const play = useSounds(state, props.createSound);
  const scene = state.match + ':' + state.round;
  return <HoleTransition scene={scene}>
    <View style={styles.viewport} testID="studsgolf-tv">
      <View style={[styles.stage, { transform: [{ scale }] }]} testID={'studsgolf-tv-' + state.phase}>
        <Course key={scene} props={props} play={play} />
      </View>
    </View>
  </HoleTransition>;
}

export function TvScreen(props: Props) {
  return <Motion><Stage {...props} /></Motion>;
}

const styles = StyleSheet.create({
  viewport: { flex: 1, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', backgroundColor: ink.pine },
  stage: { flexShrink: 0, width: 1440, height: 810, overflow: 'hidden', backgroundColor: ink.foam },
  plate: { position: 'absolute', top: 39, right: 44, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 19,
    height: 64, gap: 15, borderRadius: 18, backgroundColor: ink.pine },
  tag: { position: 'absolute', height: 54, alignItems: 'center', justifyContent: 'center',
    borderColor: ink.cream, borderWidth: 3, borderRadius: 17, paddingHorizontal: 9 },
  tip: { position: 'absolute', top: 572, width: 1440, alignItems: 'center' },
  divider: { width: 2, height: 36, backgroundColor: ink.rim },
  logo: { position: 'absolute', top: 13, left: 39, width: 438, height: 118, transform: [{ rotate: '-5deg' }] },
  pop: { position: 'absolute', left: 507, top: 34, width: 426, alignItems: 'center' },
  message: { maxWidth: 411, paddingHorizontal: 25, paddingVertical: 8, backgroundColor: ink.cream, borderRadius: 17, borderBottomWidth: 5, borderColor: ink.rim },
  mark: { position: 'absolute', top: 611, height: 48, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 9, borderRadius: 13, backgroundColor: ink.pine },
  pointer: { position: 'absolute', top: -7, width: 16, height: 16, transform: [{ rotate: '45deg' }] },
  map: { position: 'absolute', top: 662, height: 28, width: 1440, backgroundColor: ink.pine },
  track: { position: 'absolute', top: 14, left: 64, width: 1312, height: 7, borderRadius: 5, backgroundColor: ink.cream, opacity: 0.72 },
});
