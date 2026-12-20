import type { GameEvent, GamePlayerId } from '@huddle/domain';

import type { TriviaQuestion } from './questions';
import type { QuestionSeconds, ScoringMode } from './settings';

export type TriviaPhase = 'intro' | 'question' | 'locked' | 'solution' | 'reveal' | 'finished';

export type TriviaStanding = {
  readonly playerId: GamePlayerId;
  readonly score: number;
};

export type TriviaState = {
  readonly questions: readonly TriviaQuestion[];
  readonly questionIndex: number;
  readonly questionSeconds?: QuestionSeconds;
  readonly phase: TriviaPhase;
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
  | { readonly kind: 'answer'; readonly playerId: GamePlayerId; readonly optionIndex: number }
  | { readonly kind: 'hold' | 'resume'; readonly playerId: GamePlayerId }
  | { readonly kind: 'advance'; readonly phase: TriviaPhase }
);

export type TriviaAdvance = Extract<TriviaEvent, { kind: 'advance' }>;
