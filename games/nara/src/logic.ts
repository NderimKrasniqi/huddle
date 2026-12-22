import { questionOrder, type GameLogic, type GameSettings } from '@huddle/domain';

import pack from './questions.json';
import { metadata, settingsPresentation, settingsSchema } from './settings';
import { checkpoint, eventSchema, questionSchema, stateSchema, durations, type Event, type State } from './state';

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

function play(state: State): State {
  return { ...state, phase: 'guess', paused: false, remaining: undefined,
    seats: state.seats.map(({ playerId, score }) => ({ playerId, score })) };
}

function advanceIfComplete(state: State, away?: readonly string[]): State {
  if (state.paused) return state;
  if (state.phase === 'practice' && state.seats.every(s => s.ready)) return play(state);
  if (state.phase === 'guess' && state.seats.every(s => s.guess !== undefined || away?.includes(s.playerId))) {
    return { ...state, phase: 'locked', remaining: undefined };
  }
  return state;
}

function advance(state: State): State {
  const round = state.round + 1;
  if (round === state.rounds) return { ...state, remaining: undefined, phase: 'finished' };
  if (state.phase === 'answer' && checkpoint(state)) return { ...state, remaining: undefined, phase: 'break' };
  return { ...state, remaining: undefined, phase: 'next' };
}

function reduce(state: State, event: Event): State {
  if (event.round !== state.round || event.match !== state.match) return state;
  if ('phase' in event && event.phase !== state.phase) return state;
  if (event.fromHost && event.kind === 'start' && state.phase === 'practice') return play(state);
  if (state.paused) return event.fromHost && event.kind === 'resume' ? advanceIfComplete({ ...state, paused: false }) : state;
  if (event.kind === 'tick') {
    if (event.playerId !== undefined) return state;
    switch (state.phase) {
      case 'next': {
        const round = state.round + 1;
        return play({ ...state, round, ...questionFor(state.order!, round) });
      }
      case 'guess':
      case 'locked': return { ...state, phase: 'pins', remaining: undefined };
      case 'pins': return { ...state, phase: 'sweep' };
      case 'sweep': return { ...state, phase: 'sun' };
      case 'sun': return reveal(state);
      case 'answer': return advance(state);
      default: return state;
    }
  }
  const me = state.seats.find(seat => seat.playerId === event.playerId);
  if (event.kind === 'ready' && state.phase === 'practice' && me && !me.ready) {
    const seats = state.seats.map(s => s === me ? { ...s, ready: true } : s);
    return advanceIfComplete({ ...state, seats });
  }
  if (event.kind === 'pause' && event.fromHost && ['practice', 'guess', 'answer', 'break'].includes(state.phase)) {
    if ((state.phase === 'guess' || state.phase === 'answer') && (event.msRemaining ?? 0) <= 0) return state;
    return { ...state, paused: true, remaining: event.msRemaining };
  }
  if (event.kind === 'guess') {
    if (state.phase !== 'guess' || !me || me.guess !== undefined || (event.msRemaining ?? 1) <= 0) return state;
    const seats = state.seats.map(seat => seat === me ? { ...seat, guess: event.guess } : seat);
    return advanceIfComplete({ ...state, seats }, event.awayPlayerIds);
  }
  if (!event.fromHost) return state;
  if (event.kind !== 'next' || (state.phase !== 'answer' && state.phase !== 'break')) return state;
  return advance(state);
}

function project(state: State, viewer?: string): State {
  const { phase, match, round, rounds, seconds } = state;
  const tv = viewer === undefined;
  const result = phase === 'answer' || phase === 'next';
  const pins = phase === 'pins' || phase === 'sweep' || phase === 'sun';
  return {
    phase, match, round, rounds, seconds, points: state.points, sound: state.sound, paused: state.paused, remaining: state.remaining,
    prompt: phase === 'guess' || phase === 'locked' || pins || (tv && result) ? state.prompt : undefined,
    unit: (!tv && phase !== 'practice') || phase === 'guess' || result || phase === 'sun' ? state.unit : undefined,
    answer: result || (tv && phase === 'sun') ? state.answer : undefined,
    seats: state.seats.map(({ playerId, score, guess, delta, best, ready }) => ({
      playerId, score,
      ready: phase === 'practice' ? !!ready : tv && (phase === 'guess' || phase === 'locked') ? guess !== undefined : undefined,
      guess: viewer === playerId || (tv && (pins || result)) ? guess : undefined,
      delta: result && (tv || viewer === playerId) ? delta : undefined,
      best: result && (tv || viewer === playerId) ? best : undefined,
    })),
  };
}

export const naraGameLogic: GameLogic<State, Event, GameSettings> = {
  metadata, settingsSchema, settingsPresentation, stateVersion: 3,
  startSequence: { canCancel: s => s.phase === 'practice' },
  decodeEvent: value => eventSchema.parse(value),
  decodeState: value => stateSchema.parse(value),
  createInitialState: ({ players, match = 0, settings, seed = 0, recentQuestions }) => {
    const order = questionOrder(questions, seed, recentQuestions);
    return stateSchema.parse({
      phase: match === 0 ? 'practice' : 'guess', match, round: 0, order, rounds: Number(settings.rounds ?? 14), seconds: Number(settings.seconds ?? 30),
      points: settings.points, sound: settings.sound,
      ...questionFor(order, 0), seats: players.map(({ playerId }) => ({ playerId, score: 0 })),
    });
  },
  currentQuestion: state => state.phase === 'practice' ? undefined : state.prompt,
  withoutPlayer: (state, id) => advanceIfComplete({ ...state, seats: state.seats.filter(s => s.playerId !== id) }),
  reduce,
  deadline: ({ phase, round, match, seconds, paused, remaining }) => {
    if (paused || phase === 'practice' || phase === 'break' || phase === 'finished') return undefined;
    const afterMs = remaining ?? (phase === 'guess' ? seconds * 1000 : durations[phase]);
    return { beat: [match, round, phase].join(':'), afterMs, event: { kind: 'tick', phase, round, match } };
  },
  redactStateFor: project,
  isFinished: state => state.phase === 'finished',
};
