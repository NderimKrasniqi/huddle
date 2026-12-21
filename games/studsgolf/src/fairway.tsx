import { memo, useContext, useMemo } from 'react';
import { View } from 'react-native';

import { clamp, courses, holeIndex, width } from './course';
import { guide, riding, type Frame, type Hit } from './physics';
import { Scenery } from './scenery';
import type { Seat, State } from './state';
import { Art, balls, hues, ink, Label, Reduced, teams, tips } from './theme';

type Ball = Frame['balls'][number];
const Aim = memo(function Aim({ seat, index, hole, time }: {
  seat: Seat; index: number; hole: number; time: number;
}) {
  const { points, stop } = useMemo(() => guide(hole, seat, time), [hole, seat, time]);
  const tip = points[points.length - 1]!;
  const marker = !!seat.power && stop;
  const r = stop?.done ? 41 : 20;
  const size = seat.ready ? 12 : 15;
  return <View style={{ position: 'absolute', width, height: 810, opacity: seat.ready ? 0.78 : 1 }}>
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
  const fire = hit.kind === 'bang';
  const party = hit.kind === 'sink';
  const splash = hit.kind === 'splash' || hit.kind === 'crack' || hit.kind === 'river';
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

export function Fairway({ state, frame, history, hits, at }: {
  state: State; frame: Frame; history: Frame[]; hits: Hit[]; at: number;
}) {
  const reduced = useContext(Reduced);
  const aiming = state.phase === 'aim' || state.phase === 'locked';
  const hole = holeIndex(state);
  const { tee, spans, mill, actors, gates, crab, world } = courses[hole]!;
  const mask = frame.balls.reduce((bits, b, i) => !b.done && !b.wet && b.x === tee.x && b.y === tee.y
    ? bits | (1 << i) : bits, 0);
  const team = teams[mask];
  const active = state.seats.some(s => !s.sunk && s.power);
  const ferry = spans?.some(s => s.kind === 'ferry');
  const moving = mill || actors || gates || crab;
  const sample = Math.floor(frame.time * 12) / 12;
  return <>
    <Scenery hole={hole} time={frame.time} hits={hits} at={at} />
    {aiming && state.seats.map((s, i) => {
      if (s.sunk || (!s.power && team && (mask & (1 << i)) && (active || (mask & ((1 << i) - 1))))) return null;
      const time = ferry || (moving && s.power && !s.ready) ? sample : state.time;
      const y = riding(hole, s, state.time, time);
      return <Aim key={i} seat={y === s.y ? s : { ...s, y }} index={i} hole={hole} time={time} />;
    })}
    {frame.balls.map((b, i) => {
      if (team && (mask & (1 << i))) return null;
      const seat = state.seats[i]!;
      const splash = b.wet && hits.find(h => h.index === i && h.kind === 'splash');
      if (b.wet && (!splash || at - splash.at >= 450)) {
        const y = riding(hole, seat, state.time, frame.time);
        return <Art key={i} source={balls[i]} x={seat.x} y={y} w={59} />;
      }
      return <GolfBall key={i} b={b} index={i} hits={hits} at={at} frames={history}
        ring={aiming && !seat.ready && !b.done} />;
    })}
    {team && <Art source={team} x={tee.x} y={tee.y} w={state.wide ? 141 : 120} />}
    {!reduced && hits.map((h, i) => <Burst hit={h} age={at - h.at} hole={hole} key={i} />)}
    {state.phase === 'stop' && state.seats.map((s, i) => s.wet && <Label key={i} size={29} color={ink.pine}
      style={{ position: 'absolute', left: s.x - 75, top: s.y - 83, width: 150, backgroundColor: ink.cream, borderRadius: 12 }}>
      {s.broke ? 'Isen brast!' : world === 1 ? 'I ravinen!' : 'Plums!'}
    </Label>)}
  </>;
}
