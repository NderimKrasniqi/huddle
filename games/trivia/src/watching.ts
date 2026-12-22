import type { GamePlayer } from '@huddle/domain';
import type { TriviaStanding, TriviaState } from './types';

export type ScoreRow = TriviaStanding & {
  readonly nickname: string;
  readonly avatar?: GamePlayer['avatar'];
  readonly away: boolean;
  readonly gain: number;
};

export type FinalStanding = ScoreRow & { readonly rank: number };

export function scoreboard(state: TriviaState, players: readonly GamePlayer[]): ScoreRow[] {
  return state.standings.map(({ playerId, score, correct }) => {
    const seat = players.find((player) => player.playerId === playerId);
    return {
      playerId, score, correct, nickname: seat?.nickname ?? 'Player', avatar: seat?.avatar,
      away: seat?.away ?? false, gain: state.revealGains?.[playerId] ?? 0,
    };
  });
}

export function inSeatOrder(rows: ScoreRow[], players: readonly GamePlayer[]) {
  const positions = new Map(players.map((player, index) => [player.playerId, index]));
  return [...rows].sort((a, b) => (positions.get(a.playerId) ?? players.length) - (positions.get(b.playerId) ?? players.length));
}

export function finalStandings(rows: ScoreRow[]): FinalStanding[] {
  return rows.map((row) => ({ ...row, rank: rows.findIndex((other) => other.score === row.score) + 1 }));
}

export function victoryHeadline(rows: FinalStanding[]): string {
  const first = rows[0];
  if (!first || rows.length === 1 || first.score === 0) return 'Final scores';
  return rows[1]?.rank === 1 ? 'It’s a tie!' : first.nickname + ' wins!';
}
