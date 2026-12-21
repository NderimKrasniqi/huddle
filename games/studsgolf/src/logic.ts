import type { GameLogic, GameSettings } from '@huddle/domain';

import { bearing, clamp, courses, holeIndex } from './course';
import { riding, simulate } from './physics';
import { metadata, settingsPresentation, settingsSchema } from './settings';
import { beat, complete, duration, eventSchema, results, stateSchema, type Event, type Seat, type State } from './state';

function start(first: number, round: number, players: { playerId: string; scores?: number[] }[]) {
  const course = courses[holeIndex({ first, round })]!;
  const { x, y } = course.tee;
  const seats = players.map(({ playerId, scores }): Seat => {
    return {
      playerId, scores: scores ?? [], x, y, angle: bearing(course, x, y), power: 0,
      ready: false, sunk: 0, wet: false, cheer: 0, cheerAt: -1,
    };
  });
  return { phase: 'aim' as const, turn: 1, limit: 6, first, round, seats, time: 0, flightMs: 0, wide: true };
}

function advanceTime(state: State, ms: number) {
  const time = state.time + ms / 1000;
  return { ...state, time, seats: state.seats.map(s => ({ ...s, y: riding(holeIndex(state), s, state.time, time) })) };
}

function lock(state: State, elapsed: number): State {
  const next = advanceTime(state, elapsed);
  return { ...next, phase: 'locked', wide: false,
    seats: next.seats.map(s => s.ready || s.sunk ? s : { ...s, power: 0, ready: true }) };
}

function tick(state: State): State {
  switch (state.phase) {
    case 'aim': return lock(state, duration(state));
    case 'locked': {
      const { flightMs, landing, landedAt, cues } = simulate(state);
      const seats = state.seats.map((s, i) => ({ ...s, cues: cues[i] }));
      return { ...state, seats, phase: 'roll', flightMs, landing, landedAt };
    }
    case 'roll': {
      const limit = state.landing!.some(s => s.sunk) ? Math.min(state.limit, state.turn + 2) : state.limit;
      const seats = state.landing!.map((s, i) => ({
        ...s, cheer: state.seats[i]!.cheer, cheerAt: state.seats[i]!.cheerAt,
      }));
      return {
        ...state, seats, limit, phase: 'stop', time: state.landedAt!, landing: undefined, landedAt: undefined,
      };
    }
    case 'stop': {
      if (complete(state)) {
        const seats = state.seats.map(s => ({ ...s, scores: [...s.scores, s.sunk || state.limit + 1] }));
        return { ...state, seats, phase: state.round + 1 === state.rounds ? 'finished' : 'podium' };
      }
      const next = advanceTime(state, duration(state));
      return { ...next, phase: 'aim', turn: state.turn + 1, seats: next.seats.map(s => ({
        ...s, ready: false, angle: bearing(courses[holeIndex(state)]!, s.x, s.y), power: 0, wet: false, broke: false,
      })) };
    }
    default: return state;
  }
}

function aiming(seat: Seat) {
  return !seat.ready && !seat.sunk && seat.power > 0;
}

function reduce(state: State, event: Event): State {
  if (event.round !== state.round || event.match !== state.match || event.turn !== state.turn) return state;
  if (event.kind === 'tick') {
    return event.playerId === undefined && event.phase === state.phase ? tick(state) : state;
  }
  const seat = state.seats.find(s => s.playerId === event.playerId);
  if (!seat) return state;
  if (event.kind === 'next' && event.fromHost && state.phase === 'podium') {
    return { ...state, ...start(state.first, state.round + 1, state.seats) };
  }
  const elapsed = clamp(duration(state) - (event.msRemaining ?? 0), 0, duration(state));
  const replace = (next: Seat) => state.seats.map(s => s === seat ? next : s);
  if (event.kind === 'cheer' && seat.sunk && !results(state) && !(state.phase === 'stop' && complete(state))) {
    const time = state.time + elapsed / 1000;
    if (time - seat.cheerAt < 0.45) return state;
    return { ...state, seats: replace({ ...seat, cheer: seat.cheer + 1, cheerAt: time }) };
  }
  if (state.phase !== 'aim' || seat.sunk || seat.ready || (event.msRemaining ?? 0) <= 0) return state;
  if (event.kind === 'overview') return state.seats.some(aiming) ? state : { ...state, wide: !state.wide };
  if (event.kind !== 'aim' && event.kind !== 'strike') return state;
  const ready = event.kind === 'strike';
  if (ready && event.power < 0.055) return state;
  const seats = replace({ ...seat, ready, angle: event.angle, power: event.power });
  const next = { ...state, seats, wide: state.wide && (!ready || seats.some(aiming)) };
  return seats.every(s => s.ready || s.sunk) ? lock(next, elapsed) : next;
}

export const studsgolfGameLogic: GameLogic<State, Event, GameSettings> = {
  metadata, settingsSchema, settingsPresentation, stateVersion: 2,
  decodeEvent: value => eventSchema.parse(value),
  decodeState: value => stateSchema.parse(value),
  createInitialState: ({ players, match = 0, settings }) => stateSchema.parse({
    match, rounds: Number(settings.rounds ?? courses.length), seconds: Number(settings.seconds ?? 30),
    sound: settings.sound ?? 'all', ...start(Number(settings.start ?? 1) - 1, 0, players.map(({ playerId }) => ({ playerId }))),
  }),
  withoutPlayer: (state, id) => {
    const seats = state.seats.filter(seat => seat.playerId !== id);
    const next = { ...state, seats, landing: state.landing?.filter(seat => seat.playerId !== id) };
    return state.phase === 'aim' && seats.every(s => s.ready || s.sunk) ? { ...next, phase: 'locked', wide: false } : next;
  },
  reduce,
  deadline: state => results(state) ? undefined : {
    afterMs: duration(state), beat: beat(state),
    event: { kind: 'tick', match: state.match, round: state.round, turn: state.turn, phase: state.phase },
  },
  redactStateFor: (state, viewer) => ({
    ...state, landing: undefined, landedAt: undefined,
    cameraBusy: viewer && state.phase === 'aim' ? state.seats.some(aiming) : undefined,
    seats: viewer ? state.seats.map(s => s.playerId === viewer ? s : { ...s, angle: 0, power: 0, cues: undefined }) : state.seats,
  }),
  isFinished: state => state.phase === 'finished',
};
