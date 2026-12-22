import type { GameLogic, GameSettings } from '@huddle/domain';

import boards from './boards.json';
import { metadata, settingsPresentation, settingsSchema } from './settings';
import { adjacent, durations, eventSchema, gridSide, hasBonus, points, practiceGrid, stateSchema, type Event, type Seat, type State } from './state';

const dictionary = new Map(Object.entries(boards).map(([grid, words]) => [grid, new Set(words.split(' '))]));
const boardsFor = (side: number) => Object.keys(boards).filter(grid => grid !== practiceGrid && grid.length === side * side);

function start(seed: number, round: number, side: State['side'], seats: Seat[]) {
  const grids = boardsFor(side);
  return {
    phase: 'ready' as const, seed, round, side, grid: grids[(seed + round) % grids.length]!,
    seats: seats.map(({ playerId, score }) => ({ playerId, score, base: score, words: [], paths: [] })),
    highlights: undefined, lastReveal: undefined, spotlight: undefined, callout: undefined, paused: false, remaining: undefined,
  };
}

function submit(state: State, event: Extract<Event, { path: number[] }>): State {
  const practice = state.phase === 'practice';
  if (practice ? event.kind !== 'practiceWord' :
    state.phase !== 'race' || event.kind !== 'word' || (event.msRemaining ?? 0) <= 0) return state;
  const { path } = event;
  const seat = state.seats.find(s => s.playerId === event.playerId);
  const grid = practice ? practiceGrid : state.grid!;
  const side = practice ? 5 : state.side;
  if (!seat?.words || seat.ready || new Set(path).size !== path.length ||
    path.some((cell, i) => cell >= grid.length || (i > 0 && !adjacent(path[i - 1]!, cell, side)))) return state;
  const word = path.map(i => grid[i]).join('');
  const status = !practice && seat.words.includes(word) ? 'duplicate' : dictionary.get(grid)?.has(word) ? 'valid' : 'invalid';
  const accepted = !practice && status === 'valid';
  const next: Seat = {
    ...seat, response: { sequence: (seat.response?.sequence ?? 0) + 1, word, status },
    score: seat.score + (accepted ? points(word) : 0),
    words: accepted ? [...seat.words, word] : practice && status === 'valid' ? [word] : seat.words,
    paths: accepted ? [...seat.paths!, path] : seat.paths,
  };
  return { ...state, seats: state.seats.map(s => s === seat ? next : s),
    spotlight: practice && status === 'valid' ? { word, path, playerIds: [seat.playerId] } : state.spotlight,
    callout: accepted ? { playerId: seat.playerId, letters: word.length, count: next.words!.length } : state.callout };
}

function discoveries(seats: Seat[]) {
  const entries = new Map<string, NonNullable<State['spotlight']>>();
  for (const seat of seats) {
    seat.words!.forEach((word, i) => {
      const known = entries.get(word);
      if (known) known.playerIds.push(seat.playerId);
      else entries.set(word, { word, path: seat.paths![i]!, playerIds: [seat.playerId] });
    });
  }
  const list = [...entries.values()].sort((a, b) => b.word.length - a.word.length);
  const shared = list.filter(w => w.playerIds.length > 1).sort((a, b) => b.playerIds.length - a.playerIds.length)[0];
  const unique = list.find(w => w.playerIds.length === 1);
  const highlights = [...(shared ? [shared] : []), ...(unique ? [unique] : [])];
  return { highlights, seats: seats.map(s => ({
    ...s, unique: s.words!.filter(w => entries.get(w)!.playerIds.length === 1),
  })) };
}

function advance(state: State): State {
  switch (state.phase) {
    case 'ready': return { ...state, phase: 'race', remaining: undefined };
    case 'race': return { ...state, ...discoveries(state.seats), phase: 'tally', remaining: undefined, callout: undefined };
    case 'tally':
    case 'shared':
    case 'unique': {
      const [spotlight, ...highlights] = state.highlights ?? [];
      const phase = !spotlight ? 'bonus' : spotlight.playerIds.length === 1 ? 'unique' : 'shared';
      return { ...state, phase, highlights, spotlight, lastReveal: !!spotlight && !highlights.length };
    }
    case 'bonus': return { ...state, phase: 'finish', seats: state.seats.map(s => ({
      ...s, score: s.unique!.reduce((sum, w) => sum + points(w), s.score),
    })) };
    case 'finish': return { ...state, phase: state.round + 1 === state.rounds ? 'finished' : 'podium' };
    default: return state;
  }
}

function reduce(state: State, event: Event): State {
  if (event.round !== state.round || event.match !== state.match) return state;
  if ('phase' in event && event.phase !== state.phase) return state;
  if (event.fromHost && event.kind === 'start' && state.phase === 'practice') {
    return { ...state, ...start(state.seed!, 0, state.side, state.seats) };
  }
  if (state.paused) return event.fromHost && event.kind === 'resume' ? { ...state, paused: false } : state;
  if ('path' in event) return submit(state, event);
  if (event.kind === 'tick') return event.playerId === undefined ? advance(state) : state;
  if (event.kind === 'ready' && state.phase === 'practice') {
    const seats = state.seats.map(s => s.playerId === event.playerId ? { ...s, ready: true } : s);
    return seats.every(s => s.ready) ? { ...state, ...start(state.seed!, 0, state.side, seats) } : { ...state, seats };
  }
  if (!event.fromHost) return state;
  if (event.kind === 'pause' && ['practice', 'ready', 'race'].includes(state.phase)) {
    if (state.phase !== 'practice' && (event.msRemaining ?? 0) <= 0) return state;
    return { ...state, paused: true, remaining: event.msRemaining };
  }
  if (event.kind === 'next' && state.phase === 'podium') {
    return { ...state, ...start(state.seed!, state.round + 1, state.side, state.seats) };
  }
  return state;
}

export const ordjaktenGameLogic: GameLogic<State, Event, GameSettings> = {
  metadata, settingsSchema, settingsPresentation, stateVersion: 3,
  startSequence: { canCancel: s => s.phase === 'practice' || (s.phase === 'ready' && s.round === 0) },
  decodeEvent: value => eventSchema.parse(value),
  decodeState: value => stateSchema.parse(value),
  createInitialState: ({ players, match = 0, settings, seed = 0, recentQuestions = [] }) => {
    const side = gridSide.parse(Number(settings.side ?? 5));
    const rounds = Number(settings.rounds ?? 3);
    const grids = boardsFor(side);
    const recent = recentQuestions.filter(grid => grid.length === side * side).slice(-rounds);
    const offset = grids.findIndex((_, i) => {
      for (let r = 0; r < rounds; r++) if (recent.includes(grids[(seed + i + r) % grids.length]!)) return false;
      return true;
    });
    return stateSchema.parse({
      match, rounds, seconds: Number(settings.seconds ?? 60), sound: settings.sound,
      ...start(seed + Math.max(0, offset), 0, side, players.map(({ playerId }) => ({ playerId, score: 0, base: 0 }))),
      phase: match === 0 ? 'practice' : 'ready',
    });
  },
  currentQuestion: state => state.phase === 'race' ? state.grid : undefined,
  withoutPlayer: (state, id) => {
    const seats = state.seats.filter(s => s.playerId !== id);
    if (state.phase === 'practice' && seats.every(s => s.ready)) return { ...state, ...start(state.seed!, 0, state.side, seats) };
    return { ...state, seats };
  },
  reduce,
  deadline: ({ phase, round, match, seconds, paused, remaining }) => {
    if (paused || phase === 'practice' || phase === 'podium' || phase === 'finished') return undefined;
    const afterMs = remaining ?? (phase === 'race' ? seconds * 1000 : durations[phase]);
    return { beat: [match, round, phase].join(':'), afterMs, event: { kind: 'tick', phase, round, match } };
  },
  redactStateFor: (state, viewer) => ({
    ...state, seed: undefined, highlights: undefined,
    side: state.phase === 'practice' ? 5 : state.side,
    grid: state.phase === 'practice' ? practiceGrid :
      (viewer ? state.phase === 'race' : !!state.spotlight) ? state.grid : undefined,
    spotlight: viewer ? undefined : state.spotlight,
    callout: viewer ? undefined : state.callout,
    seats: state.seats.map(({ playerId, score, base, words, response, unique, ready }) => ({
      playerId, score, base, ready,
      ...playerId === viewer ? { words, response, unique: hasBonus(state) ? unique : undefined } : {},
    })),
  }),
  isFinished: state => state.phase === 'finished',
};
