import type { GameLogic, GameSettings } from '@huddle/domain';

import pack from './questions.json';
import { metadata, settingsPresentation, settingsSchema } from './settings';
import { eventSchema, questionSchema, revealDuration, stateSchema, tally, type Event, type State } from './state';

const questions = pack.map(value => questionSchema.parse(value));

function questionFor(seed: number, round: number) {
  const available = [...questions];
  let value = seed;
  for (let i = 0; i <= round; i++) {
    value = (Math.imul(value, 1664525) + 1013904223) >>> 0;
    const index = i + Math.floor(value / 2 ** 32 * (available.length - i));
    [available[i], available[index]] = [available[index]!, available[i]!];
  }
  return available[round]!;
}

function score(state: State): State {
  if (state.best !== undefined) return { ...state, phase: 'result' };
  const best = Math.max(...tally(state.seats));
  const seats = state.seats.map(seat => {
    const gain = seat.guess === undefined || !best ? 0 : Math.max(0, 2 - Math.abs(seat.guess - best));
    return { ...seat, gain, score: seat.score + gain };
  });
  return { ...state, phase: 'result', seats, best };
}

function reduce(state: State, event: Event): State {
  if (event.round !== state.round || event.match !== state.match) return state;
  if ('phase' in event && event.phase !== state.phase) return state;
  if (event.kind === 'tick') {
    if (event.playerId !== undefined) return state;
    switch (state.phase) {
      case 'intro': return { ...state, phase: 'voting' };
      case 'voting': return { ...state, phase: 'guesses' };
      case 'guesses': return { ...state, phase: 'reveal' };
      case 'reveal': return score(state);
      default: return state;
    }
  }

  const me = state.seats.find(seat => seat.playerId === event.playerId);
  if (state.phase === 'voting') {
    if (!me || me.guess !== undefined || (event.msRemaining ?? 1) <= 0) return state;
    const replace = (choice?: number, guess?: number) => state.seats.map(seat =>
      seat === me ? { ...seat, choice, guess } : seat);
    if (event.kind === 'pick' && me.choice === undefined) return { ...state, seats: replace(event.choice) };
    if (me.choice === undefined) return state;
    if (event.kind === 'change') return { ...state, seats: replace() };
    if (event.kind !== 'guess' || event.guess < Math.ceil(state.seats.length / 4) || event.guess > state.seats.length) return state;
    const seats = replace(me.choice, event.guess);
    const complete = seats.every(seat => seat.guess !== undefined || event.awayPlayerIds?.includes(seat.playerId));
    return { ...state, seats, phase: complete ? 'guesses' : 'voting' };
  }

  if (!event.fromHost) return state;
  if (event.kind === 'scores' && state.phase === 'result') return { ...state, phase: 'scores' };
  if (event.kind === 'replay' && state.phase === 'scores') return { ...state, phase: 'guesses' };
  if (event.kind === 'again' && state.phase === 'finished' && me && !event.awayPlayerIds?.length) {
    const seed = ((state.seed ?? 0) + 0x9e3779b9) >>> 0;
    return {
      ...state, seed, match: state.match + 1, round: 0, phase: 'intro', best: undefined,
      question: questionFor(seed, 0), seats: state.seats.map(({ playerId }) => ({ playerId, score: 0 })),
    };
  }
  if (event.kind !== 'next' || (state.phase !== 'result' && state.phase !== 'scores')) return state;
  const round = state.round + 1;
  if (round === state.rounds) return { ...state, phase: 'finished' };
  return {
    ...state, round, phase: 'voting', best: undefined, question: questionFor(state.seed ?? 0, round),
    seats: state.seats.map(({ playerId, score }) => ({ playerId, score })),
  };
}

function project(state: State, viewer?: string): State {
  const tv = viewer === undefined;
  const { phase, round, match, rounds, seconds } = state;
  const result = phase === 'result' || phase === 'scores' || phase === 'finished';
  const guesses = tv && (phase === 'guesses' || phase === 'reveal' || phase === 'result');
  const votes = tv && (phase === 'reveal' || phase === 'result');
  return {
    phase, round, match, rounds, seconds,
    allPicked: tv && phase === 'voting' ? state.seats.every(seat => seat.choice !== undefined) : undefined,
    question: phase === 'intro' || phase === 'finished' ? undefined : state.question,
    best: result ? state.best : undefined,
    seats: state.seats.map(({ playerId, score, choice, guess, gain }) => ({
      playerId, score,
      ready: tv && phase === 'voting' ? guess !== undefined : undefined,
      choice: votes || viewer === playerId ? choice : undefined,
      guess: guesses || viewer === playerId ? guess : undefined,
      gain: result && (tv || viewer === playerId) ? gain : undefined,
    })),
  };
}

export const soffpanelenGameLogic: GameLogic<State, Event, GameSettings> = {
  metadata, settingsSchema, settingsPresentation, stateVersion: 1,
  decodeEvent: value => eventSchema.parse(value),
  decodeState: value => stateSchema.parse(value),
  createInitialState: ({ players, settings, seed = 0 }) => ({
    phase: 'intro', match: 0, round: 0, seed, rounds: Number(settings.rounds ?? 5), seconds: Number(settings.seconds ?? 45),
    question: questionFor(seed, 0), seats: players.map(({ playerId }) => ({ playerId, score: 0 })),
  }),
  reduce,
  deadline: ({ phase, round, match, seats, seconds }) => {
    const durations = { intro: 4300, voting: seconds * 1000, guesses: 1250, reveal: revealDuration(seats.length) };
    if (phase === 'result' || phase === 'scores' || phase === 'finished') return undefined;
    return { beat: [match, round, phase].join(':'), afterMs: durations[phase], event: { kind: 'tick', phase, round, match } };
  },
  redactStateFor: project,
  isFinished: state => state.phase === 'finished',
};
