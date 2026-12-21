import { questionOrder, type GameLogic, type GameSettings } from '@huddle/domain';

import pack from './questions.json';
import { metadata, settingsPresentation, settingsSchema } from './settings';
import { checkpoint, eventSchema, questionSchema, stateSchema, flight, type Event, type State } from './state';

const questions = pack.map(value => questionSchema.parse(value));

function questionFor(order: number[], round: number) {
  const [prompt, unit, answer] = questions[order[round]!]!;
  return { prompt, unit, answer };
}

function reveal(state: State): State {
  const seats = state.seats.map(seat => {
    const distance = seat.guess === undefined ? 100 : Math.abs(seat.guess - state.answer!);
    const delta = distance === 0 ? -10 : distance;
    return { ...seat, delta, score: seat.score + delta };
  });
  const closest = Math.min(...seats.map(seat => seat.delta));
  return { ...state, phase: 'answer', seats: seats.map(seat => ({
    ...seat, best: seat.guess !== undefined && seat.delta === closest,
  })) };
}

function reduce(state: State, event: Event): State {
  if (event.round !== state.round || event.match !== state.match) return state;
  if ('phase' in event && event.phase !== state.phase) return state;
  if (event.kind === 'tick') {
    if (event.playerId !== undefined) return state;
    switch (state.phase) {
      case 'intro': return { ...state, phase: 'guess' };
      case 'guess':
      case 'locked': return { ...state, phase: 'pins' };
      case 'pins': return { ...state, phase: 'sweep' };
      case 'sweep': return reveal(state);
      default: return state;
    }
  }
  const me = state.seats.find(seat => seat.playerId === event.playerId);
  if (event.kind === 'guess') {
    if (state.phase !== 'guess' || !me || me.guess !== undefined || (event.msRemaining ?? 1) <= 0) return state;
    const seats = state.seats.map(seat => seat === me ? { ...seat, guess: event.guess } : seat);
    const locked = seats.every(seat => seat.guess !== undefined || event.awayPlayerIds?.includes(seat.playerId));
    return { ...state, seats, phase: locked ? 'locked' : 'guess' };
  }
  if (!event.fromHost) return state;
  if (event.kind !== 'next' || (state.phase !== 'answer' && state.phase !== 'break')) return state;
  const round = state.round + 1;
  if (round === state.rounds) return { ...state, phase: 'finished' };
  if (state.phase === 'answer' && checkpoint(state)) return { ...state, phase: 'break' };
  return {
    ...state, round, phase: 'guess', ...questionFor(state.order ?? questionOrder(questions, state.seed!), round),
    seats: state.seats.map(({ playerId, score }) => ({ playerId, score })),
  };
}

function project(state: State, viewer?: string): State {
  const { phase, match, round, rounds, seconds } = state;
  const tv = viewer === undefined;
  const result = phase === 'answer';
  const pins = phase === 'pins' || phase === 'sweep';
  return {
    phase, match, round, rounds, seconds, points: state.points, sound: state.sound,
    prompt: phase === 'guess' || phase === 'locked' || pins || (tv && result) ? state.prompt : undefined,
    unit: phase === 'guess' || result || (tv && phase === 'sweep') ? state.unit : undefined,
    answer: result || (tv && phase === 'sweep') ? state.answer : undefined,
    seats: state.seats.map(({ playerId, score, guess, delta, best }) => ({
      playerId, score,
      ready: tv && (phase === 'guess' || phase === 'locked') ? guess !== undefined : undefined,
      guess: viewer === playerId || (tv && (pins || result)) ? guess : undefined,
      delta: result && (tv || viewer === playerId) ? delta : undefined,
      best: result && (tv || viewer === playerId) ? best : undefined,
    })),
  };
}

export const naraGameLogic: GameLogic<State, Event, GameSettings> = {
  metadata, settingsSchema, settingsPresentation, stateVersion: 1,
  decodeEvent: value => eventSchema.parse(value),
  decodeState: value => stateSchema.parse(value),
  createInitialState: ({ players, match = 0, settings, seed = 0, recentQuestions }) => {
    const order = questionOrder(questions, seed, recentQuestions);
    return stateSchema.parse({
      phase: 'intro', match, round: 0, order, rounds: Number(settings.rounds ?? 14), seconds: Number(settings.seconds ?? 30),
      points: settings.points, sound: settings.sound,
      ...questionFor(order, 0), seats: players.map(({ playerId }) => ({ playerId, score: 0 })),
    });
  },
  currentQuestion: state => state.phase === 'intro' ? undefined : state.prompt,
  withoutPlayer: (state, id) => {
    const seats = state.seats.filter(s => s.playerId !== id);
    if (state.phase === 'guess' && seats.every(s => s.guess !== undefined)) return { ...state, seats, phase: 'locked' };
    return { ...state, seats };
  },
  reduce,
  deadline: ({ phase, round, match, seconds, seats }) => {
    if (phase === 'answer' || phase === 'break' || phase === 'finished') return undefined;
    const durations = {
      intro: 5500, guess: seconds * 1000, locked: flight.hold, pins: flight.guesses(seats.length), sweep: flight.sun,
    };
    return { beat: [match, round, phase].join(':'), afterMs: durations[phase], event: { kind: 'tick', phase, round, match } };
  },
  redactStateFor: project,
  isFinished: state => state.phase === 'finished',
};
