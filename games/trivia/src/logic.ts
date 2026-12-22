import type { GameDeadline, GameLogic, GamePlayerId, GameSettings } from '@huddle/domain';

import { triviaMetadata } from './metadata';
import { questionsFor, type TriviaQuestion } from './questions';
import {
  triviaSettings,
  TRIVIA_SETTINGS_PRESENTATION,
  TRIVIA_SETTINGS_SCHEMA,
} from './settings';
import {
  answersIn,
  beatOf,
  COUNTDOWN_SECONDS,
  playersCounted,
  QUESTION_SECONDS,
  REVEAL_SECONDS,
} from './state';
import { triviaEventSchema, triviaStateSchema } from './schemas';
import type {
  TriviaAdvance,
  TriviaEvent,
  TriviaStanding,
  TriviaState,
} from './types';

export {
  answersIn,
  beatOf,
  COUNTDOWN_SECONDS,
  playersCounted,
  QUESTION_SECONDS,
  REVEAL_SECONDS,
} from './state';
export { triviaEventSchema, triviaStateSchema } from './schemas';
export type {
  TriviaAdvance,
  TriviaEvent,
  TriviaPhase,
  TriviaStanding,
  TriviaState,
} from './types';

const FLAT_SCORE_PER_CORRECT_ANSWER = 100;
const SPEED_BONUS_PER_CORRECT_ANSWER = 100;

function inScoreOrder(standings: readonly TriviaStanding[]): readonly TriviaStanding[] {
  return [...standings].sort((first, second) => second.score - first.score);
}

function isPlaying(state: TriviaState, playerId: GamePlayerId): boolean {
  return state.standings.some((standing) => standing.playerId === playerId);
}

function secondsLeftOn(msRemaining: number | undefined, questionSeconds: number): number {
  if (msRemaining === undefined || !Number.isFinite(msRemaining)) return 0;
  return Math.min(Math.max(msRemaining / 1000, 0), questionSeconds);
}

function scoreForCorrectAnswer(state: TriviaState, secondsRemaining: number): number {
  if (state.scoring !== 'speed') return FLAT_SCORE_PER_CORRECT_ANSWER;

  const questionSeconds = state.questionSeconds ?? QUESTION_SECONDS;
  return (
    FLAT_SCORE_PER_CORRECT_ANSWER +
    Math.round((SPEED_BONUS_PER_CORRECT_ANSWER * secondsRemaining) / questionSeconds)
  );
}

function revealed(state: TriviaState): TriviaState {
  const question = state.questions[state.questionIndex];
  if (question === undefined) return state;

  const gains = revealGainsFor(state);
  const scored = state.standings.map(({ playerId, score, correct }) => ({
    correct: correct + ((gains[playerId] ?? 0) > 0 ? 1 : 0),
    playerId,
    score: score + (gains[playerId] ?? 0),
  }));

  return { ...state, phase: 'reveal', standings: inScoreOrder(scored) };
}

function answerTaken(
  state: TriviaState,
  event: Extract<TriviaEvent, { kind: 'try' | 'answer' }>,
): TriviaState {
  const question = state.questions[state.questionIndex];
  if (
    state.phase !== 'question' ||
    question === undefined ||
    event.questionIndex !== state.questionIndex ||
    !isPlaying(state, event.playerId) ||
    Object.hasOwn(state.answers, event.playerId) ||
    !Number.isInteger(event.optionIndex) ||
    event.optionIndex < 0 ||
    event.optionIndex >= question.options.length
  ) {
    return state;
  }

  const answers = { ...state.answers, [event.playerId]: event.optionIndex };
  const answerSeconds = {
    ...state.answerSeconds,
    [event.playerId]: secondsLeftOn(
      event.msRemaining,
      state.questionSeconds ?? QUESTION_SECONDS,
    ),
  };
  const answered = { ...state, answers, answerSeconds };
  const counted = playersCounted(answered, event.awayPlayerIds);

  return counted > 0 && answersIn(answered) === counted ? { ...answered, phase: 'locked' } : answered;
}

function advanced(
  state: TriviaState,
  event: Extract<TriviaEvent, { kind: 'advance' }>,
): TriviaState {
  if (event.playerId !== undefined && !(event.fromHost === true && event.phase === 'reveal')) return state;
  if (event.questionIndex !== state.questionIndex || event.phase !== state.phase) return state;

  switch (state.phase) {
    case 'practice':
      return state;
    case 'ready':
      return { ...state, phase: 'countdown' };
    case 'countdown':
      return { ...state, phase: 'question' };
    case 'question':
      return { ...state, phase: 'locked' };
    case 'locked':
      return revealed(state);
    case 'reveal': {
      const nextIndex = state.questionIndex + 1;
      return nextIndex < state.questions.length
        ? { ...state, phase: 'question', questionIndex: nextIndex, revealClock: undefined, answers: {}, answerSeconds: {} }
        : { ...state, phase: 'finished', revealClock: undefined };
    }
    case 'finished':
      return state;
  }
}

const HIDDEN_CORRECT_INDEX = -2;

const WITHHELD_QUESTION: TriviaQuestion = {
  text: '',
  options: ['', '', '', ''],
  correctIndex: HIDDEN_CORRECT_INDEX,
};

function isStarting(state: TriviaState): boolean {
  return state.phase === 'practice' || state.phase === 'ready' || state.phase === 'countdown';
}

function questionsForViewer(state: TriviaState): readonly TriviaQuestion[] {
  const showKey = state.phase === 'reveal';
  return state.questions.map((question, index) => {
    if (index !== state.questionIndex || isStarting(state) || state.phase === 'finished') {
      return WITHHELD_QUESTION;
    }
    return showKey ? question : { ...question, correctIndex: HIDDEN_CORRECT_INDEX };
  });
}

function revealGainsFor(state: TriviaState): Readonly<Record<GamePlayerId, number>> {
  const question = state.questions[state.questionIndex];
  if (question === undefined) return {};

  return Object.fromEntries(
    state.standings.map(({ playerId }) => [
      playerId,
      state.answers?.[playerId] === question.correctIndex
        ? scoreForCorrectAnswer(state, state.answerSeconds?.[playerId] ?? 0)
        : 0,
    ]),
  );
}

function forViewer<T>(
  all: Readonly<Record<GamePlayerId, T>>,
  viewer: GamePlayerId | undefined,
): Readonly<Record<GamePlayerId, T>> | undefined {
  if (viewer === undefined) return all;
  const value = all[viewer];
  return value !== undefined && Object.hasOwn(all, viewer) ? { [viewer]: value } : undefined;
}

function revealVerdictsFor(
  state: TriviaState,
): Readonly<Record<GamePlayerId, boolean>> {
  const question = state.questions[state.questionIndex];
  if (question === undefined) return {};

  return Object.fromEntries(
    state.standings.map(({ playerId }) => [
      playerId,
      state.answers?.[playerId] === question.correctIndex,
    ]),
  );
}

function redactTriviaStateFor(
  state: TriviaState,
  viewer: GamePlayerId | undefined,
): TriviaState {
  const { phase, answers } = state;
  const showingResult = phase === 'reveal';
  const ownAnswer = viewer === undefined ? undefined : answers[viewer];
  return {
    ...state,
    questions: questionsForViewer(state),
    practiceAnswers: phase === 'practice' && viewer !== undefined
      ? forViewer(state.practiceAnswers, viewer) ?? {} : {},
    ready: phase === 'practice' ? state.ready : [],
    answers: phase !== 'finished' && viewer !== undefined && ownAnswer !== undefined
      ? { [viewer]: ownAnswer }
      : {},
    answerSeconds: undefined,
    participationCount: phase === 'practice' ? Object.keys(state.practiceAnswers).length
      : phase === 'question' || phase === 'locked' ? answersIn(state) : undefined,
    revealVerdicts: showingResult ? forViewer(revealVerdictsFor(state), viewer) : undefined,
    revealGains: phase === 'reveal' ? forViewer(revealGainsFor(state), viewer) : undefined,
  };
}

export const triviaGameLogic: GameLogic<TriviaState, TriviaEvent, GameSettings> = {
  stateVersion: 3,
  startSequence: { canCancel: isStarting },
  decodeState: (value) => triviaStateSchema.parse(value) as TriviaState,
  decodeEvent: (value) => triviaEventSchema.parse(value) as TriviaEvent,
  metadata: triviaMetadata,
  settingsSchema: TRIVIA_SETTINGS_SCHEMA,
  settingsPresentation: TRIVIA_SETTINGS_PRESENTATION,
  createInitialState: ({ players, settings, seed, recentQuestions, match }) => {
    const chosen = triviaSettings(settings);

    return {
      questions: questionsFor(chosen.category, chosen.questions, chosen.difficulty, seed, recentQuestions),
      questionIndex: 0,
      questionSeconds: chosen.questionSeconds,
      phase: match ? 'ready' : 'practice',
      ready: [],
      practiceAnswers: {},
      answers: {},
      answerSeconds: {},
      standings: players.map((player) => ({ playerId: player.playerId, score: 0, correct: 0 })),
      scoring: chosen.scoring,
    };
  },
  currentQuestion: state => isStarting(state) ? undefined : state.questions[state.questionIndex]?.text,
  withoutPlayer: (state, id) => {
    const standings = state.standings.filter(s => s.playerId !== id);
    const answers = { ...state.answers };
    const answerSeconds = { ...state.answerSeconds };
    delete answers[id];
    delete answerSeconds[id];
    const practiceAnswers = { ...state.practiceAnswers };
    delete practiceAnswers[id];
    const ready = state.ready.filter(player => player !== id);
    const next = { ...state, standings, answers, answerSeconds, ready, practiceAnswers };
    if (state.phase === 'practice' && ready.length === standings.length) return { ...next, phase: 'ready' };
    return state.phase === 'question' && answersIn(next) === standings.length ? { ...next, phase: 'locked' } : next;
  },
  reduce: (state, event) => {
    switch (event.kind) {
      case 'start':
        return event.fromHost && state.phase === 'practice' && state.ready.includes(event.playerId)
          ? { ...state, phase: 'ready', ready: [], practiceAnswers: {} } : state;
      case 'try':
      case 'ready': {
        const { playerId } = event;
        if (state.phase !== 'practice' || !isPlaying(state, playerId) || state.ready.includes(playerId)) return state;
        if (event.kind === 'try') {
          if (Object.hasOwn(state.practiceAnswers, playerId)) return state;
          return { ...state, practiceAnswers: { ...state.practiceAnswers, [playerId]: event.optionIndex } };
        }
        const ready = [...state.ready, playerId];
        return ready.length === state.standings.length
          ? { ...state, phase: 'ready', ready: [], practiceAnswers: {} }
          : { ...state, ready };
      }
      case 'answer':
        return answerTaken(state, event);
      case 'advance':
        return advanced(state, event);
      case 'hold':
      case 'resume': {
        if (!event.fromHost || state.phase !== 'reveal' || event.questionIndex !== state.questionIndex) return state;
        if (event.kind === 'resume') {
          if (!state.revealClock?.paused) return state;
          return { ...state, revealClock: { ...state.revealClock, paused: false } };
        }
        if (state.revealClock?.paused || event.msRemaining === undefined || event.msRemaining <= 0) return state;
        return { ...state, revealClock: { paused: true, remainingMs: event.msRemaining } };
      }
    }
  },
  deadline: triviaDeadline,
  redactStateFor: redactTriviaStateFor,
  isFinished: (state) => state.phase === 'finished',
};

function triviaDeadline(state: TriviaState): GameDeadline<TriviaAdvance> | undefined {
  const { phase, questionIndex } = state;
  if (phase === 'practice' || phase === 'finished' || (phase === 'reveal' && state.revealClock?.paused)) return undefined;

  const durations = {
    ready: 1650,
    countdown: COUNTDOWN_SECONDS * 1000,
    question: (state.questionSeconds ?? QUESTION_SECONDS) * 1000,
    locked: 690,
    reveal: state.revealClock?.remainingMs ?? REVEAL_SECONDS * 1000,
  };
  return {
    beat: beatOf(state),
    afterMs: durations[phase],
    event: { kind: 'advance', questionIndex, phase },
  };
}
