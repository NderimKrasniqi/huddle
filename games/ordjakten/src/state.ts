import type { GameEvent } from '@huddle/domain';
import { z } from 'zod';

const count = z.number().int().nonnegative();
const phase = z.enum(['practice', 'ready', 'race', 'tally', 'shared', 'unique', 'bonus', 'finish', 'podium', 'finished']);
const playerId = z.string().min(1);
const word = z.string().regex(/^[A-ZÅÄÖ]{3,16}$/);
const cells = z.array(z.number().int().min(0).max(35)).min(3).max(16);
const discovery = z.strictObject({ playerIds: z.array(playerId).max(10), word, path: cells });
const seat = z.strictObject({
  playerId, score: count, base: count, ready: z.boolean().optional(), paths: z.array(cells).optional(), words: z.array(word).optional(), unique: z.array(word).optional(),
  response: z.strictObject({ sequence: count, word, status: z.enum(['valid', 'duplicate', 'invalid']) }).optional(),
});

export const gridSide = z.literal([4, 5, 6]);
export const stateSchema = z.strictObject({
  phase, round: count, match: count, rounds: z.literal([1, 3, 5]), seconds: z.literal([30, 60, 90]),
  side: gridSide, grid: z.string().regex(/^[A-ZÅÄÖ]{16,36}$/).optional(), seed: count.optional(),
  paused: z.boolean().optional(), remaining: z.number().nonnegative().optional(),
  sound: z.enum(['tv', 'all', 'off']).default('all'),
  lastReveal: z.boolean().optional(),
  spotlight: discovery.optional(), highlights: z.array(discovery).max(2).optional(),
  callout: z.strictObject({ playerId, letters: count, count }).optional(),
  seats: z.array(seat).min(2).max(10),
});

const fields = {
  round: count, match: count, fromHost: z.boolean().optional(), awayPlayerIds: z.array(playerId).optional(),
  msRemaining: z.number().finite().optional(),
};
export const eventSchema = z.union([
  z.strictObject({ ...fields, kind: z.enum(['word', 'practiceWord']), playerId, path: cells }),
  z.strictObject({ ...fields, kind: z.literal('tick'), phase }),
  z.strictObject({ ...fields, kind: z.literal('next'), playerId }),
  z.strictObject({ ...fields, kind: z.enum(['ready', 'pause', 'resume', 'start']), phase, playerId }),
]);

export type State = z.infer<typeof stateSchema>;
export type Seat = z.infer<typeof seat>;
export type Event = z.infer<typeof eventSchema> & GameEvent;

export const adjacent = (a: number, b: number, side: number) =>
  Math.max(Math.abs(a % side - b % side), Math.abs(Math.floor(a / side) - Math.floor(b / side))) === 1;

export const points = (word: string) => [0, 0, 0, 1, 2, 4, 7][word.length] ?? 10;

export function place(seats: Seat[], seat: Seat) {
  return 1 + seats.filter(other => other.score > seat.score).length;
}

export const hasResults = (state: State) => state.phase === 'finished' || state.phase === 'podium';
export const hasBonus = (state: State) => state.phase === 'bonus' || state.phase === 'finish' || hasResults(state);
export const practiceGrid = 'LENKFNDSEEONHSORÅELTVIÖRÄ';
export const durations = { ready: 3000, tally: 1320, shared: 2600, unique: 4360, bonus: 1600, finish: 3600 };
