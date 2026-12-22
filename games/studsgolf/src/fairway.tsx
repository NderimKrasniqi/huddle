import { memo, useContext, useMemo } from 'react';
import { View } from 'react-native';

import { clamp, courses, holeIndex, panes, width } from './course';
import { guide, riding, type Frame, type Hit } from './physics';
import { Scenery } from './scenery';
import type { Seat, State } from './state';
import { Art, balls, hues, ink, Reduced, tips } from './theme';

type Ball = Frame['balls'][number];
const Aim = memo(function Aim({ seat, index, hole, time }: {
  seat: Seat; index: number; hole: number; time: number;
}) {
  const { points, stop } = useMemo(() => guide(hole, seat, time), [hole, seat, time]);
  const tip = points[points.length - 1]!;
  const marker = !!seat.power && stop;
  const r = stop?.done ? 41 : 20;
  const size = 15;
  return <View style={{ position: 'absolute', width, height: 810 }}>
    {points.map(({ x, y }, i) => (!marker || Math.hypot(marker.x - x, marker.y - y) > r + 4) && <View key={i} style={{ position: 'absolute', left: x - size / 2,
      top: y - size / 2, width: size, height: size, borderRadius: size, borderWidth: 2,
      borderColor: ink.pine, backgroundColor: hues[index] }} />)}
    {marker ? <View style={{ position: 'absolute', left: marker.x - r, top: marker.y - r, width: 2 * r,
      height: 2 * r, borderRadius: r, borderColor: hues[index], borderWidth: 6 }} />
      : tip && <Art source={tips[index]} x={tip.x + 14 * Math.cos(tip.angle)} y={tip.y + 14 * Math.sin(tip.angle)}
      w={48} h={39} angle={tip.angle} />}
  </View>;
});

const altitude = (b: Ball) => b.air ? Math.sin(Math.PI * b.air / b.airTime) : 0;
const lift = (b: Ball) => b.sky ? clamp(b.y * 0.52, 52, 148) : 119;

function Trail({ frames, index }: { frames: Frame[]; index: number }) {
  return <>{frames.slice(1).map((frame, i) => {
    const a = frames[i]!.balls[index]!, b = frame.balls[index]!;
    const start = a.y - altitude(a) * lift(a), dy = b.y - altitude(b) * lift(b) - start, dx = b.x - a.x;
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
    <Art source={balls[index]} x={b.x} y={b.y - arc * lift(b)} angle={reduced ? 0 : b.spin}
      w={diameter * (1 + squash)} h={diameter * (1 - squash)} />
  </>;
}

function Burst({ hit, age, hole }: { hit: Hit; age: number; hole: number }) {
  const exit = hit.kind === 'pipe' && courses[hole]!.pipes?.find(([x]) => x === hit.x);
  const fire = hit.kind === 'bang' || hit.kind === 'bank' || hit.kind === 'gate';
  const party = hit.kind === 'sink';
  const splash = hit.kind.startsWith('glass') || hit.kind === 'splash' || hit.kind === 'crack' || hit.kind === 'river';
  const duration = party ? 1450 : fire || splash ? 580 : 345;
  if (age > duration || hit.kind === 'close') return null;
  const t = age / 1000;
  const color = splash ? ink.foam : fire ? ink.orange : hit.kind === 'pad' || hit.kind === 'sky' ? ink.gold : ink.cream;
  const r = 9 + Math.min(age / 310, 1) * (fire ? 182 : party || splash ? 92 : 56);
  return <>
    {exit && <View style={{ position: 'absolute', left: exit[2] - r, top: exit[3] - r, width: r * 2,
      height: r * 2, opacity: Math.max(0, 1 - age / 310), borderRadius: r, borderColor: ink.honey, borderWidth: 5 }} />}
    <View style={{ position: 'absolute', left: hit.x - r, top: hit.y - r, width: r * 2, height: r * 2,
      borderRadius: r, opacity: Math.max(0, 1 - age / 310), borderWidth: 5, borderColor: color }} />
    {Array.from({ length: party ? 32 : fire || splash ? 13 : 7 }, (_, i) => {
      const a = 2.4 * i, v = 95 + (i * 43) % 161;
      const x = hit.x + Math.cos(a) * t * (party ? 305 : v);
      const y = hit.y + (party ? -230 - (i * 79 % 510) : Math.sin(a) * v) * t + (party ? 550 : 175) * t * t;
      if (fire) return <Art key={i} source={require('../assets/spark.png')} x={x} y={y - 100 * t}
        w={(i % 2 ? 46 : 26) * (1 - age / duration)} angle={a + t * 5} />;
      return <View key={i} style={{ position: 'absolute', left: x, top: y, width: 9, height: party ? 20 : 10,
        transform: [{ rotate: a + t * 6 + 'rad' }], backgroundColor: party ? hues[i % 4] : color,
        opacity: clamp((duration - age) / 150, 0, 1) }} />;
    })}
  </>;
}

const lock = [
  require('../assets/lock-0.png'), require('../assets/lock-1.png'), require('../assets/lock-2.png'),
  require('../assets/lock-3.png'), require('../assets/lock-4.png'), require('../assets/lock-5.png'),
  require('../assets/lock-6.png'), require('../assets/lock-7.png'), require('../assets/lock-8.png'),
];
const glass = [
  [require('../assets/pane-0-0.png'), require('../assets/pane-0-1.png')],
  [require('../assets/pane-1-0.png'), require('../assets/pane-1-1.png')],
];

function Mechanism({ hole, mask, hits, at }: { hole: number; mask: number; hits: Hit[]; at: number }) {
  const reduced = useContext(Reduced);
  const kind = courses[hole]!.mechanism;
  if (kind === 'lock') {
    const trigger = hits.find(h => h.kind === 'gate');
    const step = !mask ? 0 : trigger && !reduced ? Math.min(8, 1 + Math.floor((at - trigger.at) / 32.5)) : 8;
    const pulse = at % 1600 / 1600;
    const r = 69 + 27 * pulse;
    return <>
      <Art source={lock[step]} x={920} y={340} w={652} h={354} />
      {!mask && !reduced && <View style={{ position: 'absolute', left: 690 - r, top: 412 - r, width: r * 2,
        height: r * 2, opacity: (1 - pulse) * 0.85, borderRadius: r, borderWidth: 4, borderColor: ink.cream }} />}
    </>;
  }
  if (kind !== 'glass') return null;
  return <>{panes.map(([x, y, z], i) => <Art key={x} x={x} y={(y + z) / 2} w={90} h={z - y + 60}
    source={glass[i]![(mask >> i) & 1]} />)}</>;
}

export function Fairway({ state, frame, history, hits, at }: {
  state: State; frame: Frame; history: Frame[]; hits: Hit[]; at: number;
}) {
  const reduced = useContext(Reduced);
  const aiming = state.phase === 'aim';
  const hole = holeIndex(state);
  const { tee } = courses[hole]!;
  const index = state.active;
  const seat = state.seats[index]!;
  const ball = frame.balls[index]!;
  const splash = ball.wet && hits.find(h => h.kind === 'splash');
  return <>
    <Scenery hole={hole} round={state.round} time={frame.time} hits={hits} at={at} />
    <Mechanism hole={hole} mask={ball.mask} hits={hits} at={at} />
    {!state.practice && frame.balls.map((b, i) => {
      if (i === index || b.done || (b.x === tee.x && b.y === tee.y) || Math.hypot(ball.x - b.x, ball.y - b.y) < 51) return null;
      return <Art key={i} source={balls[i]} x={b.x} y={b.y} w={45} opacity={0.72} />;
    })}
    {aiming && <Aim seat={seat} index={index} hole={hole} time={seat.elapsed} />}
    {ball.wet && (!splash || at - splash.at >= 450)
      ? <Art source={balls[index]} x={seat.x} y={riding(hole, seat, seat.elapsed, frame.time)} w={59} />
      : <GolfBall b={ball} index={index} hits={hits} at={at} frames={history} ring={aiming} />}
    {!reduced && hits.map((h, i) => <Burst hit={h} age={at - h.at} hole={hole} key={i} />)}
  </>;
}
