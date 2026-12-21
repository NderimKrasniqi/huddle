import type { GameLogic, GameSettings } from '@huddle/domain';

import boards from './boards.json';
import { metadata, settingsPresentation, settingsSchema } from './settings';
import { adjacent, durations, eventSchema, gridSide, hasBonus, points, stateSchema, type Event, type Seat, type State } from './state';

const dictionary = new Map(Object.entries(boards).map(([grid, words]) => [grid, new Set(words.split(' '))]));

function start(seed: number, round: number, side: State['side'], seats: Seat[]) {
  const grids = Object.keys(boards).filter(grid => grid.length === side * side);
  return {
    phase: 'ready' as const, seed, round, side, grid: grids[(seed + round) % grids.length]!,
    seats: seats.map(({ playerId, score }) => ({ playerId, score, base: score, words: [] })),
    spotlight: undefined,
  };
}

function submit(state: State, event: Extract<Event, { kind: 'word' }>): State {
  if (state.phase !== 'race' || !state.grid || (event.msRemaining ?? 0) <= 0) return state;
  const { path } = event;
  const seat = state.seats.find(s => s.playerId === event.playerId);
  if (!seat?.words || new Set(path).size !== path.length ||
    path.some((cell, i) => cell >= state.grid!.length || (i > 0 && !adjacent(path[i - 1]!, cell, state.side)))) return state;
  const word = path.map(i => state.grid![i]).join('');
  const status = seat.words.includes(word) ? 'duplicate' : dictionary.get(state.grid)?.has(word) ? 'valid' : 'invalid';
  const next: Seat = {
    ...seat, response: { sequence: (seat.response?.sequence ?? 0) + 1, word, status },
    score: seat.score + (status === 'valid' ? points(word) : 0),
    words: status === 'valid' ? [...seat.words, word] : seat.words,
  };
  return { ...state, seats: state.seats.map(s => s === seat ? next : s) };
}

function award(state: State): State {
  const counts = new Map<string, number>();
  for (const seat of state.seats) {
    for (const word of seat.words!) counts.set(word, (counts.get(word) ?? 0) + 1);
  }
  let spotlight: State['spotlight'];
  const seats = state.seats.map(seat => {
    const unique = seat.words!.filter(word => counts.get(word) === 1);
    let score = seat.score;
    for (const word of unique) {
      score += points(word);
      if (!spotlight || word.length > spotlight.word.length) spotlight = { playerId: seat.playerId, word };
    }
    return { ...seat, score, unique };
  });
  return { ...state, phase: 'bonus', seats, spotlight };
}

function reduce(state: State, event: Event): State {
  if (event.round !== state.round || event.match !== state.match) return state;
  if (event.kind === 'word') return submit(state, event);
  if (event.kind === 'tick') {
    if (event.playerId !== undefined || event.phase !== state.phase) return state;
    switch (state.phase) {
      case 'ready': return { ...state, phase: 'race' };
      case 'race': return { ...state, phase: 'tally' };
      case 'tally': return award(state);
      case 'bonus': return { ...state, phase: 'finish' };
      case 'finish': return { ...state, phase: state.round + 1 === state.rounds ? 'finished' : 'podium' };
      default: return state;
    }
  }
  if (!event.fromHost) return state;
  if (event.kind === 'next' && state.phase === 'podium') {
    return { ...state, ...start(state.seed!, state.round + 1, state.side, state.seats) };
  }
  return state;
}

export const ordjaktenGameLogic: GameLogic<State, Event, GameSettings> = {
  metadata, settingsSchema, settingsPresentation, stateVersion: 1,
  decodeEvent: value => eventSchema.parse(value),
  decodeState: value => stateSchema.parse(value),
  createInitialState: ({ players, match = 0, settings, seed = 0, recentQuestions = [] }) => {
    const side = gridSide.parse(Number(settings.side ?? 5));
    const rounds = Number(settings.rounds ?? 3);
    const grids = Object.keys(boards).filter(grid => grid.length === side * side);
    const recent = recentQuestions.filter(grid => grid.length === side * side).slice(-rounds);
    const offset = grids.findIndex((_, i) => {
      for (let r = 0; r < rounds; r++) if (recent.includes(grids[(seed + i + r) % grids.length]!)) return false;
      return true;
    });
    return stateSchema.parse({
      match, rounds, seconds: Number(settings.seconds ?? 60),
      ...start(seed + Math.max(0, offset), 0, side, players.map(({ playerId }) => ({ playerId, score: 0, base: 0 }))),
    });
  },
  currentQuestion: state => state.phase === 'race' ? state.grid : undefined,
  withoutPlayer: (state, id) => ({
    ...state, seats: state.seats.filter(seat => seat.playerId !== id),
    spotlight: state.spotlight?.playerId === id ? undefined : state.spotlight,
  }),
  reduce,
  deadline: ({ phase, round, match, seconds }) => {
    if (phase === 'podium' || phase === 'finished') return undefined;
    const afterMs = phase === 'race' ? seconds * 1000 : durations[phase];
    return { beat: [match, round, phase].join(':'), afterMs, event: { kind: 'tick', phase, round, match } };
  },
  redactStateFor: (state, viewer) => ({
    ...state, seed: undefined,
    grid: viewer && (state.phase === 'ready' || state.phase === 'race') ? state.grid : undefined,
    spotlight: !viewer && hasBonus(state) ? state.spotlight : undefined,
    seats: state.seats.map(({ playerId, score, base, words, response, unique }) => ({
      playerId, score, base,
      ...playerId === viewer ? { words, response, unique: hasBonus(state) ? unique : undefined } : {},
    })),
  }),
  isFinished: state => state.phase === 'finished',
};
