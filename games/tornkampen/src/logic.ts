import type { GameLogic, GameSettings } from '@huddle/domain';

import { base, bend, center, clamp, crane, initialSwing, perfectZone, predict, roof, tolerance } from './motion';
import { metadata, settingsPresentation, settingsSchema } from './settings';
import { beat, duration, eventSchema, heightAt, practice, results, roundMs, stateSchema, type Event, type Seat, type State } from './state';

function start(players: readonly { playerId: string; total?: number }[], settings: Pick<State, 'pace' | 'pattern'>,
  round: number, training: boolean) {
  const width = base(players.length);
  const seats = players.map(({ playerId, total }, i): Seat => {
    const x = center(i, players.length);
    return {
      playerId, total: total ?? 0, drops: 0, chain: 0, stress: 0, ready: false, perfects: 0,
      swing: initialSwing(settings, i, players.length, round, training),
      stack: Array.from({ length: 4 }, () => ({ x, width })),
    };
  });
  return { phase: training ? 'practice' as const : 'countdown' as const, seats, round, settleMs: 0,
    resumedAt: 0, pausedAt: undefined, skyOffset: 0, offset: 0 };
}

function drop(s: State, p: Seat, i: number, at: number): Seat {
  const pos = crane(s, i)(at);
  const n = s.seats.length;
  const h = p.stack.length;
  const y = roof(p, Math.max(...s.seats.map(seat => heightAt(seat, at))), at);
  const { landing, flight } = predict(pos, y, n);
  const hit = at + flight;
  const top = p.stack[h - 1]!;
  const dx = landing - top.x - bend(p, at);
  const off = Math.abs(dx) / top.width;
  const perfect = Math.abs(dx) <= perfectZone(top.width);
  const strain = perfect ? p.stress * 0.17 : clamp(p.stress * 0.66 + Math.max(0, off - 0.16) * 1.5, 0, 1.4);
  const missed = off > tolerance[s.pace] || strain > 1.08;
  const bonus = perfect && p.chain === 2;
  const resolved = hit + (missed ? 210 : 0);
  const ready = hit + (missed ? 780 : bonus ? 720 : 500);
  const stack = p.stack.slice(practice(s) ? -12 : 0);
  const loss = off > 0.86 || strain > 1.04 ? 3 : off > 0.68 || strain > 0.85 ? 2 : 1;
  const rubble = missed && !practice(s) ? stack.splice(Math.max(1, h - loss)) : [];
  if (!missed) {
    const full = base(n);
    const width = bonus ? full : perfect ? Math.min(full, top.width + full * 0.145)
      : Math.max(0.57 * full, top.width - Math.abs(dx) * 0.56);
    const x = perfect ? top.x : center(i, n) + clamp(top.x + dx * 0.55 - center(i, n), -full * 0.28, full * 0.28);
    stack.push({ x, width });
    if (bonus) stack.push({ x, width });
  }
  return {
    ...p, drops: p.drops + 1, stack, perfects: p.perfects + Number(perfect),
    chain: perfect && !bonus ? p.chain + 1 : 0, stress: missed ? 0 : strain,
    last: { at, hit, resolved, ready, x: pos.x, tilt: pos.tilt, fromY: pos.y, landing, y, dx,
      early: dx * pos.velocity < 0, width: top.width, perfect, bonus, missed, rubble, previousCount: Math.min(h, practice(s) ? 12 : h), previousChain: p.chain },
  };
}

function handoff(s: State, at: number, phase: State['phase']): State {
  const next = phase === 'countdown' ? start(s.seats, s, s.round, false).seats : s.seats;
  const seats = next.map((seat, i) => ({ ...seat, swing: crane(s, i)(at).swing }));
  const reset = phase === 'countdown' || phase === 'play';
  return { ...s, seats, phase, resumedAt: 0, offset: reset ? 0 : at, skyOffset: s.skyOffset + (reset ? at : 0) };
}

function tick(s: State): State {
  const at = s.offset + duration(s);
  // Renew the practice clock without a time limit or an unbounded physics replay.
  if (s.phase === 'practice') return handoff(s, at, 'practice');
  if (s.phase === 'ready') return handoff(s, at, 'countdown');
  if (s.phase === 'countdown') return handoff(s, at, 'play');
  if (s.phase === 'play') {
    const settleMs = Math.max(350, ...s.seats.map(p => (p.last?.ready ?? 0) - roundMs));
    return { ...s, phase: 'settle', offset: roundMs, settleMs, resumedAt: 0,
      seats: s.seats.map((p, i) => ({ ...p, swing: crane(s, i)(roundMs).swing })) };
  }
  if (s.phase === 'settle') return handoff(s, at, 'measure');
  if (s.phase === 'measure') return { ...s, phase: s.round + 1 === s.rounds ? 'finished' : 'podium', offset: at };
  return s;
}

function reduce(s: State, event: Event): State {
  if (event.round !== s.round || event.match !== s.match) return s;
  if (event.kind === 'tick') {
    return event.playerId === undefined && event.phase === s.phase && s.pausedAt === undefined ? tick(s) : s;
  }
  const i = s.seats.findIndex(seat => seat.playerId === event.playerId);
  const p = s.seats[i];
  if (!p) return s;
  if (s.pausedAt !== undefined) {
    return event.kind === 'resume' && event.fromHost && event.phase === s.phase
      ? { ...s, pausedAt: undefined, resumedAt: s.pausedAt } : s;
  }
  if (event.kind === 'next' && event.fromHost && s.phase === 'podium') {
    const players = s.seats.map(seat => ({ playerId: seat.playerId, total: seat.total + seat.stack.length * 3 }));
    return { ...s, ...start(players, s, s.round + 1, false) };
  }
  if (event.msRemaining === undefined || event.msRemaining <= 0) return s;
  const elapsed = Math.floor(duration(s) - event.msRemaining);
  const at = elapsed + s.offset;
  if (event.kind === 'pause' && event.fromHost && event.phase === s.phase &&
      (s.phase === 'play' || s.phase === 'practice' || s.phase === 'countdown')) return { ...s, pausedAt: elapsed };
  if (event.kind === 'start' && event.fromHost && p.ready && s.phase === 'practice') return handoff(s, at, 'ready');
  if (event.kind === 'ready' && !p.ready && s.phase === 'practice') {
    const seats = s.seats.map(seat => seat === p ? { ...p, ready: true } : seat);
    const next = { ...s, seats };
    return seats.every(seat => seat.ready) ? handoff(next, at, 'ready') : next;
  }
  if (event.kind !== 'drop' || event.phase !== s.phase || (s.phase !== 'play' && s.phase !== 'practice') ||
      p.ready || event.turn !== p.drops || at < (p.last?.ready ?? 0)) return s;
  const seats = s.seats.slice();
  seats[i] = drop(s, p, i, at);
  return { ...s, seats };
}

export const tornkampenGameLogic: GameLogic<State, Event, GameSettings> = {
  metadata, settingsSchema, settingsPresentation, stateVersion: 2,
  startSequence: { canCancel: s => practice(s) || s.phase === 'countdown' },
  decodeEvent: value => eventSchema.parse(value),
  decodeState: value => stateSchema.parse(value),
  createInitialState: ({ players, match = 0, settings }) => {
    const options = stateSchema.pick({ pace: true, pattern: true }).parse({
      pace: settings.pace ?? 'fast', pattern: settings.pattern ?? 'mixed',
    });
    return stateSchema.parse({ match, rounds: Number(settings.rounds ?? 3), sound: settings.sound ?? 'all',
      ...options, ...start(players, options, 0, match === 0) });
  },
  withoutPlayer: (state, id) => {
    const remaining = state.seats.filter(seat => seat.playerId !== id);
    const seats = remaining.map((seat, i) => {
      const dx = center(i, remaining.length) - center(state.seats.indexOf(seat), state.seats.length);
      const shift = (floor: Seat['stack'][number]) => ({ ...floor, x: floor.x + dx });
      const last = seat.last;
      return { ...seat, stack: seat.stack.map(shift),
        last: last && { ...last, x: last.x + dx, landing: last.landing + dx, rubble: last.rubble.map(shift) } };
    });
    if (state.phase === 'practice' && seats.every(seat => seat.ready)) return { ...state, ...start(seats, state, 0, false) };
    return { ...state, seats };
  },
  reduce,
  deadline: s => results(s) || s.pausedAt !== undefined ? undefined : {
    afterMs: duration(s) - s.resumedAt, beat: beat(s),
    event: { kind: 'tick', match: s.match, round: s.round, phase: s.phase },
  },
  redactStateFor: s => s,
  isFinished: s => s.phase === 'finished',
};
