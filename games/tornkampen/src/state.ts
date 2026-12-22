import type { GameEvent } from '@huddle/domain';
import { z } from 'zod';

export const roundMs = 45_000;
export const measureMs = 2840;
export const countStepMs = 790;
export const countdownMs = 3 * countStepMs;
export const practiceWindowMs = 60_000;
const count = z.number().int().nonnegative();
const playerId = z.string().min(1);
const phase = z.enum(['practice', 'ready', 'countdown', 'play', 'settle', 'measure', 'podium', 'finished']);
const floor = z.strictObject({ x: z.number(), width: z.number().positive() });
const swing = z.strictObject({ u: z.number(), speed: z.number(), theta: z.number(), spin: z.number() });
const drop = z.strictObject({
  at: count, hit: count, resolved: count, ready: count, x: z.number(), tilt: z.number(),
  fromY: z.number(), landing: z.number(), y: z.number(), dx: z.number(), width: z.number(),
  perfect: z.boolean(), bonus: z.boolean(), missed: z.boolean(), early: z.boolean(),
  rubble: z.array(floor).max(3), previousChain: count, previousCount: count,
});
const seat = z.strictObject({
  playerId, stack: z.array(floor).min(1).max(120), drops: count, total: count, chain: count.max(2),
  stress: z.number().nonnegative(), swing, ready: z.boolean(), perfects: count, last: drop.optional(),
});
export const stateSchema = z.strictObject({
  phase, match: count, rounds: z.literal([1, 3, 5]), round: count.max(4),
  pattern: z.enum(['mixed', 'classic', 'accelerate', 'hesitate', 'feint']),
  pace: z.enum(['original', 'fast', 'turbo']), sound: z.enum(['tv', 'all', 'off']),
  seats: z.array(seat).min(2).max(6), settleMs: count.max(2000),
  offset: count, skyOffset: count, pausedAt: count.optional(), resumedAt: count,
});

const fields = { match: count, round: count, fromHost: z.boolean().optional(),
  msRemaining: z.number().optional(), awayPlayerIds: z.array(playerId).optional() };
export const eventSchema = z.union([
  z.strictObject({ ...fields, kind: z.literal('drop'), playerId, turn: count, phase }),
  z.strictObject({ ...fields, kind: z.enum(['next', 'ready', 'start']), playerId }),
  z.strictObject({ ...fields, kind: z.enum(['pause', 'resume']), phase, playerId }),
  z.strictObject({ ...fields, kind: z.literal('tick'), phase }),
]);

export type State = z.infer<typeof stateSchema>;
export type Seat = State['seats'][number];
export type Swing = Seat['swing'];
export type Floor = Seat['stack'][number];
export type Drop = NonNullable<Seat['last']>;
export type Event = z.infer<typeof eventSchema> & GameEvent;
export const results = (s: State) => s.phase === 'finished' || s.phase === 'podium';
export const practice = (s: State) => s.phase === 'practice' || s.phase === 'ready';
export const beat = (s: State) => [s.match, s.round, s.phase, s.offset, s.resumedAt, s.pausedAt].join(':');
export const duration = (s: State) => {
  switch (s.phase) {
    case 'practice': return practiceWindowMs;
    case 'ready': return 550 + Math.max(0, ...s.seats.map(p => (p.last?.resolved ?? 0) - s.offset));
    case 'countdown': return countdownMs;
    case 'play': return roundMs;
    case 'settle': return s.settleMs;
    case 'measure': return measureMs;
    default: return 0;
  }
};
export const countdown = (at: number) => Math.max(1, 3 - Math.floor(at / countStepMs));
export const timer = (at: number) => '0:' + String(Math.max(0, Math.ceil((roundMs - at) / 1000))).padStart(2, '0');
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
  if (at < d.hit || at >= d.hit + 720) return '';
  if (d.missed) return d.rubble.length ? '−' + d.rubble.length * 3 + ' m' : d.early ? 'För tidigt!' : 'För sent!';
  return d.bonus ? 'Bonus +6 m' : d.perfect ? 'Perfekt!' : '+3 m';
}
