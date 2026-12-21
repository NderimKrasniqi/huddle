import type { GameEvent } from '@huddle/domain';
import { z } from 'zod';

const item = z.enum(['plate', 'glass', 'moon', 'clock', 'remote', 'coins', 'pizza', 'cat',
  'coffee', 'game', 'duck', 'books', 'broom', 'phone', 'mic', 'popcorn']);
const option = z.tuple([item, z.string().min(1)]);
export const questionSchema = z.tuple([z.string().min(1), option, option, option, option]);
const phase = z.enum(['intro', 'voting', 'guesses', 'reveal', 'result', 'scores', 'finished']);
const playerId = z.string().min(1);
const round = z.number().int().min(0).max(7);
const match = z.number().int().nonnegative();
const choice = z.number().int().min(0).max(3);
const guess = z.number().int().min(1).max(10);
const seat = z.strictObject({
  playerId, score: z.number().int().min(0).max(16),
  choice: choice.optional(), guess: guess.optional(), ready: z.boolean().optional(),
  gain: z.number().int().min(0).max(2).optional(),
});

export const stateSchema = z.strictObject({
  phase, round, match, rounds: z.number().int().min(3).max(8),
  seconds: z.number().int().min(30).max(60),
  seats: z.array(seat).min(4).max(10),
  allPicked: z.boolean().optional(),
  question: questionSchema.optional(),
  order: z.array(z.number().int().nonnegative()).optional(),
  seed: z.number().int().nonnegative().optional(),
  best: z.number().int().min(0).max(10).optional(),
});

const fields = {
  playerId, round, match,
  msRemaining: z.number().finite().optional(),
  awayPlayerIds: z.array(playerId).optional(),
  fromHost: z.boolean().optional(),
};

export const eventSchema = z.union([
  z.strictObject({ ...fields, kind: z.literal('pick'), choice }),
  z.strictObject({ ...fields, kind: z.literal('change') }),
  z.strictObject({ ...fields, kind: z.literal('guess'), guess }),
  z.strictObject({ ...fields, kind: z.literal('tick'), phase, playerId: playerId.optional() }),
  z.strictObject({ ...fields, kind: z.enum(['next', 'scores', 'replay']), phase }),
]);

export type State = z.infer<typeof stateSchema>;
export type Seat = z.infer<typeof seat>;
export type Option = z.infer<typeof option>;
export type Event = z.infer<typeof eventSchema> & GameEvent;

export function tally(seats: readonly Seat[]) {
  return [0, 1, 2, 3].map(i => seats.filter(seat => seat.choice === i).length);
}

export function ranking(seats: readonly Seat[]) {
  return [...seats].sort((a, b) => b.score - a.score).map(seat => ({
    ...seat, rank: 1 + seats.filter(other => other.score > seat.score).length,
  }));
}

export const revealInterval = (count: number) => Math.min(210, 1330 / count);
export const revealDuration = (count: number) => Math.round(430 + count * revealInterval(count));
