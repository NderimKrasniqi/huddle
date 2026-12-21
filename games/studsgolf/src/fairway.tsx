import { memo, useContext, useMemo } from 'react';
import { View } from 'react-native';

import { clamp, courses, crabY, deckY, width } from './course';
import { guide, riding, type Frame, type Hit } from './physics';
import type { Seat, State } from './state';
import { Art, balls, flags, holes, hues, ink, Label, Reduced, tips } from './theme';

type Ball = Frame['balls'][number];
export function Backdrop({ round }: { round: number }) {
  return <Art source={holes[round]} w={width} h={1650} x={width / 2} y={405} />;
}

function Scenery({ round, time, hits, at }: { round: number; time: number; hits: Hit[]; at: number }) {
  const reduced = useContext(Reduced);
  const { cup, boost, pads } = courses[round]!;
  const t = reduced ? 0 : time;
  const light = Math.sin(t * 0.72) * 0.42;
  return <>
    {[54, 2632].map((x, i) => <Art key={x} source={require('../assets/buoy.png')} x={x}
      y={(i ? 440 : 490) + 4 * Math.sin(t * 2 + i)} w={58} h={62} angle={0.15 * Math.sin(t * 1.7 + i)} />)}
    {round !== 2 && [0, 1, 2].map(i => <Art key={i} source={require('../assets/gull.png')}
      x={820 + Math.sin(0.4 * t + i * 0.3) * 40 + i * 42} y={42 + Math.sin(0.6 * t + i * 8) * 9 + i * 16}
      w={37 + i * 3} h={23 + i * 2} angle={0.26 * Math.sin(t * 1.5 + i)} />)}
    {[0, 1, 2, 3, 4, 5, 6, 7].map(i => <Art key={i} source={require('../assets/spark.png')}
      x={round === 2 ? 540 + i * 83 % 349 : 320 + i * 291} y={round === 2 ? 55 + i * 16 : 16 + i * 29 % 80}
      w={9 + 7 * Math.sin(i + t * 1.8)} />)}
    {round === 0 ? <>
      <Art source={require('../assets/beam.png')} x={698 + 112 * Math.cos(light)} y={80 + 112 * Math.sin(light)}
        w={224} h={70} angle={light} />
      <Art source={require('../assets/boat.png')} x={676 + Math.sin(t * 0.54) * 52} y={555 + 3 * Math.sin(t * 2)}
        w={130} h={154} angle={0.06 * Math.cos(t * 2)} />
    </> : round === 1 ?
      <Art source={require('../assets/mill.png')} x={681} y={202} w={400} angle={time * 0.95} /> : <>
      <Art source={require('../assets/ferry.png')} x={700} y={deckY(time)} w={308} h={192} />
      <Art source={require('../assets/crab.png')} x={1018} y={crabY(time)} w={240} h={150} angle={0.08 * Math.sin(t * 3)} />
    </>}
    {[-1, 0, 1].map(k => <Art key={k} source={require('../assets/jet.png')}
      x={boost[0] + k * 40} y={boost[1] - k} w={40} h={70} opacity={0.73 + 0.27 * Math.cos(t * 5 - k)} />)}
    <Art source={flags[round]} x={cup[0] + 30} y={cup[1] - 51} w={140} h={170} angle={Math.sin(t * 3) * 0.026} />
    {pads.map(([x, y, radius], i) => {
      const hit = hits.find(h => h.pad === i && at - h.at < 295);
      const pulse = hit && !reduced ? 1 + 0.11 * Math.sin((at - hit.at) / 295 * Math.PI) : 1;
      return <Art key={i} source={require('../assets/pad.png')} x={x} y={y} w={152 * radius / 56 * pulse}
        angle={i === 0 ? 0 : Math.PI} />;
    })}
  </>;
}

const Aim = memo(function Aim({ seat, index, round, time }: {
  seat: Seat; index: number; round: number; time: number;
}) {
  const points = useMemo(() => guide(round, seat, time), [round, seat, time]);
  const tip = points[points.length - 1]!;
  const size = seat.ready ? 12 : 15;
  return <View style={{ position: 'absolute', width, height: 810, opacity: seat.ready ? 0.78 : 1 }}>
    {points.map(({ x, y }, i) => <View key={i} style={{ position: 'absolute', left: x - size / 2,
      top: y - size / 2, width: size, height: size, borderRadius: size, borderWidth: 2,
      borderColor: ink.pine, backgroundColor: hues[index] }} />)}
    <Art source={tips[index]} x={tip.x + 14 * Math.cos(tip.angle)} y={tip.y + 14 * Math.sin(tip.angle)}
      w={48} h={39} angle={tip.angle} />
  </View>;
});

const altitude = (b: Ball) => b.air ? Math.sin(Math.PI * b.air / 0.61) : 0;

function Trail({ frames, index }: { frames: Frame[]; index: number }) {
  return <>{frames.slice(1).map((frame, i) => {
    const a = frames[i]!.balls[index]!, b = frame.balls[index]!;
    const start = a.y - altitude(a) * 119, dy = b.y - altitude(b) * 119 - start, dx = b.x - a.x;
    const length = Math.hypot(dx, dy), weight = (i + 1) / frames.length, thickness = 31 * weight;
    if (length < 0.8 || length > 65 || b.wet) return null;
    return <View key={i} style={{ position: 'absolute', left: a.x + (dx - length - thickness) / 2,
      top: start + (dy - thickness) / 2, width: length + thickness, height: thickness, borderRadius: thickness,
      backgroundColor: hues[index], opacity: 0.6 * weight, transform: [{ rotate: Math.atan2(dy, dx) + 'rad' }] }} />;
  })}</>;
}

function GolfBall({ b, index, hits, at, frames, ring }: {
  b: Ball; index: number; hits: Hit[]; at: number; frames: Frame[]; ring: boolean;
}) {
  const reduced = useContext(Reduced);
  const event = hits.findLast(h => h.index === index);
  const age = event ? at - event.at : Infinity;
  const size = b.wet ? 1 - age / 450 : b.done ? 1 - age / 295 : 1;
  if (size <= 0) return null;
  const arc = altitude(b);
  const diameter = (59 + arc * 18) * size;
  const squash = !reduced && !b.done && !b.wet ? 0.2 * Math.exp(-age * 0.024) : 0;
  const radius = 36 + (reduced ? 0 : 2 * Math.sin(at / 250));
  return <>
    {!reduced && !b.wet && !b.done && <Trail frames={frames} index={index} />}
    {arc > 0 && <View style={{ position: 'absolute', left: b.x - 26, top: b.y - 17, width: 52,
      height: 34, borderRadius: 26, backgroundColor: ink.deep, opacity: 0.32 }} />}
    {ring && <View style={{ position: 'absolute', left: b.x - radius, top: b.y - radius,
      width: radius * 2, height: radius * 2, borderRadius: radius, borderColor: ink.cream, borderWidth: 5 }} />}
    <Art source={balls[index]} x={b.x} y={b.y - arc * 119} angle={reduced ? 0 : b.spin}
      w={diameter * (1 + squash)} h={diameter * (1 - squash)} />
  </>;
}

function Burst({ hit, age }: { hit: Hit; age: number }) {
  const party = hit.kind === 'sink';
  const splash = hit.kind === 'splash';
  const duration = party ? 1450 : 345;
  if (age > duration || hit.kind === 'close') return null;
  const t = age / 1000;
  const color = splash ? ink.foam : hit.kind === 'pad' ? ink.gold : ink.cream;
  const r = 9 + Math.min(age / 310, 1) * (party || splash ? 92 : 56);
  return <>
    {hit.kind === 'pipe' && <View style={{ position: 'absolute', left: 1650 - r, top: 490 - r, width: r * 2,
      height: r * 2, opacity: Math.max(0, 1 - age / 310), borderRadius: r, borderColor: ink.honey, borderWidth: 5 }} />}
    <View style={{ position: 'absolute', left: hit.x - r, top: hit.y - r, width: r * 2, height: r * 2,
      borderRadius: r, opacity: Math.max(0, 1 - age / 310), borderWidth: 5, borderColor: color }} />
    {Array.from({ length: party ? 32 : 7 }, (_, i) => {
      const a = 2.4 * i, v = 95 + (i * 43) % 161;
      const x = hit.x + Math.cos(a) * t * (party ? 305 : v);
      const y = hit.y + (party ? -230 - (i * 79 % 510) : Math.sin(a) * v) * t + (party ? 550 : 175) * t * t;
      return <View key={i} style={{ position: 'absolute', left: x, top: y, width: 9, height: party ? 20 : 10,
        transform: [{ rotate: a + t * 6 + 'rad' }], backgroundColor: party ? hues[i % 4] : color,
        opacity: clamp((duration - age) / 150, 0, 1) }} />;
    })}
  </>;
}

export function Fairway({ state, frame, history, hits, at }: {
  state: State; frame: Frame; history: Frame[]; hits: Hit[]; at: number;
}) {
  const reduced = useContext(Reduced);
  const aiming = state.phase === 'aim' || state.phase === 'locked';
  return <>
    <Backdrop round={state.round} />
    <Scenery round={state.round} time={frame.time} hits={hits} at={at} />
    {aiming && state.seats.map((s, i) => !s.sunk && <View key={i} style={{ position: 'absolute',
      left: 0, top: frame.balls[i]!.y - s.y, width, height: 810 }}>
      <Aim seat={s} index={i} round={state.round} time={state.time} />
    </View>)}
    {frame.balls.map((b, i) => {
      const seat = state.seats[i]!;
      const splash = b.wet && hits.find(h => h.index === i && h.kind === 'splash');
      if (b.wet && (!splash || at - splash.at >= 450)) {
        const y = riding(state.round, seat, state.time, frame.time);
        return <Art key={i} source={balls[i]} x={seat.x} y={y} w={59} />;
      }
      return <GolfBall key={i} b={b} index={i} hits={hits} at={at} frames={history}
        ring={aiming && !seat.ready && !b.done} />;
    })}
    {!reduced && hits.map((h, i) => <Burst hit={h} age={at - h.at} key={i} />)}
    {state.phase === 'stop' && state.seats.map((s, i) => s.wet && <Label key={i} size={29} color={ink.pine}
      style={{ position: 'absolute', left: s.x - 75, top: s.y - 73, width: 150 }}>Plums!</Label>)}
  </>;
}
