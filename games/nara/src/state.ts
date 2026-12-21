import type { GameEvent } from '@huddle/domain';
import { z } from 'zod';

const playerId = z.string().min(1);
const value = z.number().int().min(0).max(100);
const round = z.number().int().min(0).max(20);
const match = z.number().int().nonnegative();
const phase = z.enum(['intro', 'guess', 'locked', 'pins', 'sweep', 'answer', 'break', 'finished']);

export const questionSchema = z.tuple([z.string().min(1), z.string().min(1), value]);
const seat = z.strictObject({
  playerId, score: z.number().int().min(-210).max(2100),
  guess: value.optional(), ready: z.boolean().optional(), best: z.boolean().optional(),
  delta: z.number().int().min(-10).max(100).optional(),
});

export const stateSchema = z.strictObject({
  phase, match, round, rounds: z.literal([7, 14, 21]), seconds: z.literal([15, 30, 45]),
  points: z.enum(['round', 'final']).default('round'),
  sound: z.enum(['tv', 'all', 'off']).default('tv'),
  seats: z.array(seat).min(1).max(10),
  order: z.array(z.number().int().nonnegative()).optional(),
  seed: z.number().int().nonnegative().optional(),
  prompt: z.string().optional(), unit: z.string().optional(), answer: value.optional(),
});

const fields = {
  playerId, match, round, msRemaining: z.number().finite().optional(),
  awayPlayerIds: z.array(playerId).optional(), fromHost: z.boolean().optional(),
};

export const eventSchema = z.union([
  z.strictObject({ ...fields, kind: z.literal('guess'), guess: value }),
  z.strictObject({ ...fields, kind: z.literal('tick'), phase, playerId: playerId.optional() }),
  z.strictObject({ ...fields, kind: z.literal('next'), phase }),
]);

export type State = z.infer<typeof stateSchema>;
export type Seat = z.infer<typeof seat>;
export type Event = z.infer<typeof eventSchema> & GameEvent;

export const flight = {
  hold: 590,
  stagger: 67,
  guesses: (count: number) => 1450 + count * 67,
  sun: 600,
  lift: 980,
};

export function ranking(seats: readonly Seat[]) {
  return [...seats].sort((a, b) => a.score - b.score).map(seat => ({
    ...seat, rank: 1 + seats.filter(other => other.score < seat.score).length,
  }));
}

export const points = (score: number) => String(score).replace('-', '−');
export const signed = (delta: number) => delta > 0 ? '+' + delta : points(delta);
export const checkpoint = (state: State) => state.points === 'round' && (state.round + 1) % 7 === 0;
