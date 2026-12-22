import type { GameLogic, GameSettings } from '@huddle/domain';

import { bearing, clamp, courses, holeIndex } from './course';
import { simulate } from './physics';
import { metadata, settingsPresentation, settingsSchema } from './settings';
import { beat, duration, eventSchema, nextPlayer, results, stamp, stateSchema, type Event, type Seat, type State } from './state';

function start(first: number, round: number, players: readonly { playerId: string; scores?: number[] }[], practice = false) {
  const course = courses[holeIndex({ first, round })]!;
  const { x, y } = course.tee;
  const seats = players.map(({ playerId, scores }): Seat => ({
    playerId, scores: scores ?? [], x, y, angle: bearing(course, x, y), power: 0,
    ready: false, sunk: 0, shots: 0, mask: 0, elapsed: 0, wet: false, broke: false, cheer: 0,
  }));
  return {
    phase: 'aim' as const, turn: 1, limit: 6, first, round, seats, flightMs: 0, wide: false, practice,
    active: round % seats.length, serial: 0, timedOut: false, resumedAt: 0, pausedAt: undefined, landing: undefined,
  };
}

function update(s: State, index: number, patch: Partial<Seat>) {
  return s.seats.map((p, i) => i === index ? { ...p, ...patch } : p);
}

function resetPractice(s: State): State {
  const practice = s.seats.some(p => !p.ready);
  const fresh = start(s.first, s.round, s.seats, practice);
  if (practice) {
    fresh.seats.forEach((p, i) => { p.ready = s.seats[i]!.ready; });
    fresh.active = fresh.seats.findIndex(p => !p.ready);
  }
  return { ...s, ...fresh, serial: s.serial + 1 };
}

function handoff(s: State): State {
  if (s.practice) return resetPractice(s);
  const active = nextPlayer(s);
  const next = { ...s, serial: s.serial + 1, landing: undefined, resumedAt: 0, timedOut: false, wide: false };
  if (active < 0) {
    const seats = s.seats.map(p => ({ ...p, scores: [...p.scores, p.sunk || s.limit + 1] }));
    return { ...next, seats, active: Math.max(0, s.active), wide: true,
      phase: s.round + 1 === s.rounds ? 'finished' : 'podium' };
  }
  const p = s.seats[active]!;
  const angle = bearing(courses[holeIndex(s)]!, p.x, p.y);
  return { ...next, phase: 'aim', active, turn: p.shots + 1,
    seats: update(s, active, { angle, power: 0, wet: false, broke: false, cues: undefined }) };
}

function tick(s: State): State {
  const { active, turn } = s;
  switch (s.phase) {
    case 'aim':
      return { ...s, phase: 'stop', resumedAt: 0, wide: false, timedOut: true,
        seats: update(s, active, { shots: turn, power: 0 }) };
    case 'roll': {
      const limit = s.landing!.sunk && !s.practice ? Math.min(s.limit, turn + 2) : s.limit;
      return { ...s, limit, phase: 'stop', resumedAt: 0, landing: undefined,
        seats: update(s, active, { ...s.landing, power: 0, cues: undefined }) };
    }
    case 'stop': return handoff(s);
    default: return s;
  }
}

function reduce(s: State, e: Event): State {
  if (e.round !== s.round || e.match !== s.match || e.serial !== s.serial || e.phase !== s.phase) return s;
  if (e.kind === 'tick') return e.playerId === undefined && s.pausedAt === undefined && duration(s) ? tick(s) : s;
  const i = s.seats.findIndex(p => p.playerId === e.playerId);
  const p = s.seats[i];
  if (!p) return s;
  if (e.kind === 'next' && e.fromHost && s.phase === 'podium') {
    return { ...s, ...start(s.first, s.round + 1, s.seats) };
  }
  if (results(s)) return s;
  const current = s.seats[s.active]!;
  if (s.pausedAt !== undefined) {
    if (!e.fromHost) return s;
    const resumed = { ...s, pausedAt: undefined, resumedAt: s.pausedAt };
    if (e.kind === 'resume') return resumed;
    if (e.kind === 'clock') return { ...resumed, seconds: s.seconds ? 0 : 20,
      resumedAt: s.phase === 'aim' ? 0 : resumed.resumedAt };
    if (e.kind !== 'skip' || s.phase !== 'aim') return s;
    if (s.practice) return resetPractice({ ...resumed, seats: s.seats.map(q => ({ ...q, ready: true })) });
    return e.awayPlayerIds?.includes(current.playerId) ? tick(resumed) : s;
  }
  if (e.kind === 'pause' && e.fromHost) {
    const ms = duration(s);
    return { ...s, pausedAt: clamp(ms - (e.msRemaining ?? ms), s.resumedAt, Math.max(s.resumedAt, ms - 1)) };
  }
  if ((e.kind === 'cheer' || e.kind === 'applaud') && !s.practice && i !== s.active) {
    return { ...s, seats: update(s, i, { cheer: p.cheer + 1, applause: e.kind === 'applaud' }) };
  }
  if (s.practice && e.kind === 'skip' && e.fromHost && p.ready && s.phase === 'aim') {
    return resetPractice({ ...s, seats: s.seats.map(q => ({ ...q, ready: true })) });
  }
  if (s.practice && e.kind === 'ready' && !p.ready) {
    const next = { ...s, seats: update(s, i, { ready: true, power: s.phase === 'roll' ? p.power : 0 }) };
    if (next.seats.every(q => q.ready)) return resetPractice(next);
    if (s.phase === 'aim' && s.active === i) next.active = next.seats.findIndex(q => !q.ready);
    return next;
  }
  if (s.phase !== 'aim' || p.ready || (!s.practice && i !== s.active) || (e.msRemaining ?? 1) <= 0) return s;
  if (e.kind === 'overview' && !s.practice) return { ...s, wide: !s.wide };
  if (e.kind !== 'aim' && e.kind !== 'strike') return s;
  const aimed = { ...s, active: i, seats: update(s, i, { angle: e.angle, power: e.power }) };
  if (e.kind === 'aim') return aimed;
  if (e.power < 0.055) return s;
  const { flightMs, landing, cues } = simulate(aimed);
  return { ...aimed, phase: 'roll', flightMs, landing, resumedAt: 0, wide: false,
    seats: update(aimed, i, { shots: s.practice ? 0 : s.turn, cues }) };
}

export const studsgolfGameLogic: GameLogic<State, Event, GameSettings> = {
  metadata, settingsSchema, settingsPresentation, stateVersion: 4,
  startSequence: { canCancel: s => s.practice },
  decodeEvent: value => eventSchema.parse(value),
  decodeState: value => stateSchema.parse(value),
  createInitialState: ({ players, match = 0, settings }) => stateSchema.parse({
    match, rounds: Number(settings.rounds ?? courses.length), seconds: Number(settings.seconds ?? 0),
    sound: settings.sound ?? 'all', ...start(Number(settings.start ?? 19) - 1, 0, players, match === 0),
  }),
  withoutPlayer: (s, id) => {
    const i = s.seats.findIndex(p => p.playerId === id);
    if (i < 0) return s;
    const seats = s.seats.filter(p => p.playerId !== id);
    const next = { ...s, seats, active: s.active - Number(i < s.active) };
    if (results(s)) return { ...next, active: Math.min(next.active, seats.length - 1) };
    if (s.practice && (i === s.active || seats.every(p => p.ready))) return resetPractice(next);
    if (i !== s.active) return next;
    return handoff({ ...next, active: i - 1, pausedAt: undefined });
  },
  reduce,
  deadline: s => !duration(s) || s.pausedAt !== undefined ? undefined : {
    afterMs: duration(s) - s.resumedAt, beat: beat(s), event: { kind: 'tick', ...stamp(s) },
  },
  redactStateFor: (s, viewer) => ({
    ...s, landing: undefined,
    seats: viewer ? s.seats.map(p => p.playerId === viewer ? p : { ...p, angle: 0, power: 0, cues: undefined }) : s.seats,
  }),
  isFinished: s => s.phase === 'finished',
};
