import type { GameEvent, GamePlayerId } from '@huddle/domain';

import type { TriviaQuestion } from './questions';
import type { QuestionSeconds, ScoringMode } from './settings';

export type TriviaPhase = 'practice' | 'ready' | 'countdown' | 'question' | 'locked' | 'reveal' | 'finished';

export type TriviaStanding = {
  readonly playerId: GamePlayerId;
  readonly score: number;
  readonly correct: number;
};

export type TriviaState = {
  readonly questions: readonly TriviaQuestion[];
  readonly questionIndex: number;
  readonly questionSeconds?: QuestionSeconds;
  readonly phase: TriviaPhase;
  readonly practiceAnswers: Readonly<Record<GamePlayerId, number>>;
  readonly ready: readonly GamePlayerId[];
  readonly answers: Readonly<Record<GamePlayerId, number>>;
  readonly answerSeconds?: Readonly<Record<GamePlayerId, number>>;
  readonly participationCount?: number;
  readonly revealVerdicts?: Readonly<Record<GamePlayerId, boolean>>;
  readonly revealGains?: Readonly<Record<GamePlayerId, number>>;
  readonly standings: readonly TriviaStanding[];
  readonly revealClock?: { readonly paused: boolean; readonly remainingMs: number };
  readonly scoring?: ScoringMode;
};

export type TriviaEvent = GameEvent & { readonly questionIndex: number } & (
  | { readonly kind: 'ready' | 'start'; readonly playerId: GamePlayerId }
  | { readonly kind: 'try' | 'answer'; readonly playerId: GamePlayerId; readonly optionIndex: number }
  | { readonly kind: 'hold' | 'resume'; readonly playerId: GamePlayerId }
  | { readonly kind: 'advance'; readonly phase: TriviaPhase }
);

export type TriviaAdvance = Extract<TriviaEvent, { kind: 'advance' }>;
