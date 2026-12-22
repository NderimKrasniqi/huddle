import type { GamePlayerId } from '@huddle/domain';
import type { TriviaState } from './types';

export function personalResult(state: TriviaState, playerId: GamePlayerId) {
  const own = state.standings.find((row) => row.playerId === playerId);
  if (!own) return undefined;
  const verdict = state.revealVerdicts?.[playerId];
  const chosen = state.answers[playerId];
  return {
    score: own.score,
    correct: own.correct,
    chosen,
    gain: state.revealGains?.[playerId] ?? 0,
    verdict: verdict === undefined ? undefined : verdict ? 'right' : chosen === undefined ? 'missed' : 'wrong',
  } as const;
}

export function finishLabel(state: TriviaState, score: number) {
  if (state.standings.length === 1 || !state.standings[0]?.score) return 'Final score';
  const rank = state.standings.findIndex((row) => row.score === score) + 1;
  const tied = state.standings[rank]?.score === score;
  if (rank === 1) return tied ? 'Joint first!' : 'You won!';
  return (tied ? 'Joint ' : '') + rank + (rank === 2 ? 'nd' : rank === 3 ? 'rd' : 'th') + ' place';
}
