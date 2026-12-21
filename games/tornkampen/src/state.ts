import type { GameEvent } from '@huddle/domain';
import { z } from 'zod';

export const roundMs = 45_000;
export const measureMs = 4690;
const count = z.number().int().nonnegative();
const playerId = z.string().min(1);
const phase = z.enum(['play', 'settle', 'measure', 'podium', 'finished']);
const floor = z.strictObject({ x: z.number(), width: z.number().positive() });
const drop = z.strictObject({
  at: count, hit: count, resolved: count, ready: count, x: z.number(), tilt: z.number(),
  y: z.number(), dx: z.number(), width: z.number(), perfect: z.boolean(), bonus: z.boolean(),
  missed: z.boolean(), rubble: z.array(floor).max(3), previousChain: count, previousCount: count,
});
const seat = z.strictObject({
  playerId, stack: z.array(floor).min(1).max(120), drops: count, total: count, chain: count.max(2),
  stress: z.number().nonnegative(), index: count, stage: count.max(3), last: drop.optional(),
});
export const stateSchema = z.strictObject({
  phase, seed: count, match: count, rounds: z.literal([1, 3, 5]), round: count.max(4),
  pattern: z.enum(['mixed', 'classic', 'accelerate', 'hesitate', 'feint']),
  pace: z.enum(['original', 'fast', 'turbo']), sound: z.enum(['tv', 'all', 'off']),
  seats: z.array(seat).min(2).max(6), settleMs: count.max(2000),
});

const fields = { match: count, round: count, fromHost: z.boolean().optional(),
  msRemaining: z.number().optional(), awayPlayerIds: z.array(playerId).optional() };
export const eventSchema = z.union([
  z.strictObject({ ...fields, kind: z.literal('drop'), playerId, turn: count }),
  z.strictObject({ ...fields, kind: z.literal('next'), playerId }),
  z.strictObject({ ...fields, kind: z.literal('tick'), phase }),
]);

export type State = z.infer<typeof stateSchema>;
export type Seat = State['seats'][number];
export type Floor = Seat['stack'][number];
export type Drop = NonNullable<Seat['last']>;
export type Event = z.infer<typeof eventSchema> & GameEvent;
export const results = (s: State) => s.phase === 'finished' || s.phase === 'podium';
export const beat = (s: State) => [s.match, s.round, s.phase].join(':');
export const duration = (s: State) => s.phase === 'play' ? roundMs : s.phase === 'settle' ? s.settleMs
  : s.phase === 'measure' ? measureMs : 0;
export const origin = (s: State) => s.phase === 'play' ? 0 : roundMs + (s.phase === 'settle' ? 0 : s.settleMs);
export const rank = (scores: number[], i: number) => 1 + scores.filter(score => score > scores[i]!).length;
export const totals = (s: State) => s.seats.map(p => p.total + p.stack.length * 3);
export const heightAt = (p: Seat, at: number) =>
  p.last && at < p.last.resolved ? p.last.previousCount : p.stack.length;
export function stackAt(p: Seat, at: number) {
  const d = p.last;
  if (!d || at >= d.resolved) return p.stack;
  return d.missed ? [...p.stack, ...d.rubble] : p.stack.slice(0, d.previousCount);
}
export function callout(d: Drop, at: number) {
  if (at < d.hit || at >= d.ready) return '';
  if (d.missed) return at < d.resolved ? 'Ras!' : d.rubble.length ? '−' + d.rubble.length * 3 + ' m' : 'Miss!';
  return d.bonus ? 'Bonus +6 m' : d.perfect ? 'Perfekt!' : Math.abs(d.dx) > d.width * 0.4 ? 'Oj! +3 m' : '+3 m';
}
