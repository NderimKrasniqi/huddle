import type { GameLogic, GameSettings } from '@huddle/domain';

import { base, center, clamp, crane, lean, perfectZone, roof } from './motion';
import { metadata, settingsPresentation, settingsSchema } from './settings';
import { beat, duration, eventSchema, heightAt, results, roundMs, stateSchema, type Event, type Seat, type State } from './state';

function start(players: readonly { playerId: string; total?: number }[], seed: number, round = 0) {
  const width = base(players.length);
  const seats = players.map(({ playerId, total }, i): Seat => {
    const x = center(i, players.length);
    return {
      playerId, total: total ?? 0, drops: 0, chain: 0, stress: 0, index: 0, stage: 0,
      stack: [0, i % 2 ? 6 : -5, 0, 0].map(offset => ({ x: x + offset, width })),
    };
  });
  return { phase: 'play' as const, seed: seed % 1_000_000, seats, round, settleMs: 0 };
}

const tolerance = { original: 0.5, fast: 0.465, turbo: 0.445 };

function drop(s: State, p: Seat, i: number, at: number): Seat {
  const pos = crane(s, i)(at);
  const n = s.seats.length;
  const h = p.stack.length;
  const heights = s.seats.map(seat => heightAt(seat, at));
  const y = roof(h, Math.max(...heights), Math.min(...heights));
  const hit = at + Math.ceil(1000 * Math.sqrt(2 * (y - 57 - 207) / 4380));
  const top = p.stack[h - 1]!;
  const dx = pos.x - top.x - lean(p, i, h, at) * Math.min(5, h) * 57;
  const off = Math.abs(dx) / top.width;
  const perfect = Math.abs(dx) <= perfectZone(s, top.width);
  const strain = perfect ? p.stress * 0.17 : clamp(p.stress * 0.68 + Math.max(0, off - 0.16) * 1.45, 0, 1.4);
  const missed = off > tolerance[s.pace] || strain > 1.08;
  const bonus = perfect && p.chain === 2;
  const resolved = hit + (missed ? 560 : 0);
  const ready = resolved + (missed ? 720 : bonus ? 630 : 450);
  const stack = p.stack.slice();
  const loss = off > 0.86 || strain > 1.04 ? 3 : off > 0.68 || strain > 0.85 ? 2 : 1;
  const rubble = missed ? stack.splice(Math.max(1, h - loss)) : [];
  if (!missed) {
    const full = base(n);
    const width = bonus ? full : perfect ? Math.min(full, top.width + full * 0.145)
      : Math.max(0.57 * full, top.width - Math.abs(dx) * 0.58);
    const x = perfect ? top.x : center(i, n) + clamp(top.x + dx * 0.53 - center(i, n), -full * 0.28, full * 0.28);
    stack.push({ x, width });
    if (bonus) stack.push({ x, width });
  }
  return {
    ...p, drops: p.drops + 1, index: pos.index + 1, stage: pos.stage, stack,
    chain: perfect && !bonus ? p.chain + 1 : 0, stress: missed ? 0.02 : strain,
    last: { at, hit, resolved, ready, x: pos.x, tilt: pos.tilt, y, dx, width: top.width,
      perfect, bonus, missed, rubble, previousCount: h, previousChain: p.chain },
  };
}

function tick(s: State): State {
  if (s.phase === 'play') {
    const settleMs = Math.max(0, ...s.seats.map(p => (p.last?.resolved ?? 0) - roundMs));
    return { ...s, phase: settleMs ? 'settle' : 'measure', settleMs };
  }
  if (s.phase === 'settle') return { ...s, phase: 'measure' };
  if (s.phase === 'measure') return { ...s, phase: s.round + 1 === s.rounds ? 'finished' : 'podium' };
  return s;
}

function reduce(s: State, event: Event): State {
  if (event.round !== s.round || event.match !== s.match) return s;
  if (event.kind === 'tick') return event.playerId === undefined && event.phase === s.phase ? tick(s) : s;
  const i = s.seats.findIndex(seat => seat.playerId === event.playerId);
  const p = s.seats[i];
  if (!p) return s;
  const seed = s.seed + 7919;
  if (event.kind === 'next' && event.fromHost && s.phase === 'podium') {
    const players = s.seats.map(seat => ({ playerId: seat.playerId, total: seat.total + seat.stack.length * 3 }));
    return { ...s, ...start(players, seed, s.round + 1) };
  }
  if (event.kind !== 'drop' || s.phase !== 'play' || event.turn !== p.drops) return s;
  const at = Math.floor(roundMs - (event.msRemaining ?? 0));
  if (at < (p.last?.ready ?? 0) || at >= roundMs) return s;
  const seats = s.seats.slice();
  seats[i] = drop(s, p, i, at);
  return { ...s, seats };
}

export const tornkampenGameLogic: GameLogic<State, Event, GameSettings> = {
  metadata, settingsSchema, settingsPresentation, stateVersion: 1,
  decodeEvent: value => eventSchema.parse(value),
  decodeState: value => stateSchema.parse(value),
  createInitialState: ({ players, match = 0, settings, seed }) => stateSchema.parse({
    match, rounds: Number(settings.rounds ?? 3), sound: settings.sound ?? 'all',
    pace: settings.pace ?? 'fast', pattern: settings.pattern ?? 'mixed', ...start(players, seed ?? 0),
  }),
  withoutPlayer: (state, id) => {
    const remaining = state.seats.filter(seat => seat.playerId !== id);
    const seats = remaining.map((seat, i) => {
      const dx = center(i, remaining.length) - center(state.seats.indexOf(seat), state.seats.length);
      const shift = (floor: Seat['stack'][number]) => ({ ...floor, x: floor.x + dx });
      const last = seat.last;
      return { ...seat, stack: seat.stack.map(shift),
        last: last && { ...last, x: last.x + dx, rubble: last.rubble.map(shift) } };
    });
    return { ...state, seats };
  },
  reduce,
  deadline: s => results(s) ? undefined : {
    afterMs: duration(s), beat: beat(s),
    event: { kind: 'tick', match: s.match, round: s.round, phase: s.phase },
  },
  redactStateFor: s => s,
  isFinished: s => s.phase === 'finished',
};
