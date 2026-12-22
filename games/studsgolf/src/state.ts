import type { GameEvent } from '@huddle/domain';
import { z } from 'zod';

import { courses } from './course';

const count = z.number().int().nonnegative();
const hole = count.max(courses.length - 1);
const cue = z.strictObject({
  at: count,
  kind: z.enum(['sky', 'river', 'bang', 'crack', 'ice', 'sand', 'jump', 'pipe', 'boost',
    'gate', 'bank', 'glass1', 'glass2', 'weak']),
});
export type Cue = z.infer<typeof cue>;
const phase = z.enum(['aim', 'roll', 'stop', 'podium', 'finished']);
const playerId = z.string().min(1);
const shot = { angle: z.number().min(-Math.PI).max(Math.PI), power: z.number().min(0).max(1) };
const landing = z.strictObject({
  x: z.number(), y: z.number(), sunk: count, wet: z.boolean(), broke: z.boolean(), mask: count.max(3),
  elapsed: z.number().nonnegative(),
});
const seat = landing.extend({
  playerId, scores: z.array(count).max(courses.length), shots: count.max(6),
  cues: z.array(cue).max(12).optional(), ready: z.boolean(), ...shot, cheer: count, applause: z.boolean().optional(),
});
export const stateSchema = z.strictObject({
  phase, match: count, first: hole, round: hole, rounds: count.min(1).max(courses.length),
  seconds: z.literal([0, 15, 20, 30, 45]), sound: z.enum(['tv', 'all', 'off']),
  turn: count.min(1).max(6), limit: count.min(1).max(6), serial: count,
  active: count.max(3), practice: z.boolean(), wide: z.boolean(), seats: z.array(seat).min(2).max(4),
  flightMs: count, landing: landing.optional(), timedOut: z.boolean(),
  pausedAt: z.number().optional(), resumedAt: z.number(),
});

const fields = {
  round: count, match: count, serial: count, phase, fromHost: z.boolean().optional(),
  awayPlayerIds: z.array(playerId).optional(), msRemaining: z.number().optional(),
};
export const eventSchema = z.union([
  z.strictObject({ ...fields, kind: z.enum(['aim', 'strike']), playerId, ...shot }),
  z.strictObject({ ...fields, kind: z.enum(['overview', 'cheer', 'applaud', 'next', 'ready', 'pause', 'resume', 'skip', 'clock']), playerId }),
  z.strictObject({ ...fields, kind: z.literal('tick') }),
]);

export type State = z.infer<typeof stateSchema>;
export type Seat = z.infer<typeof seat>;
export type Event = z.infer<typeof eventSchema> & GameEvent;
export const total = (s: Seat) => s.scores.reduce((a, b) => a + b, 0);
export const place = (seats: Seat[], s: Seat) => 1 + seats.filter(o => total(o) < total(s)).length;
export const results = (s: State) => s.phase === 'podium' || s.phase === 'finished';
export const beat = (s: State) => [s.match, s.round, s.serial, s.phase].join(':');
export function stamp({ match, round, serial, phase }: State) {
  return { match, round, serial, phase };
}
export function nextPlayer({ seats, active, limit }: State) {
  for (let step = 1; step <= seats.length; step++) {
    const i = (active + step) % seats.length;
    const seat = seats[i]!;
    if (!seat.sunk && seat.shots < limit) return i;
  }
  return -1;
}
export function loweredLimit(s: State) {
  return s.phase === 'stop' && !s.practice && s.limit < 6 && !!s.seats[s.active]?.sunk &&
    s.seats.filter(p => p.sunk).length === 1 && nextPlayer(s) >= 0;
}
export function duration(s: State) {
  switch (s.phase) {
    case 'aim': return s.practice ? 0 : s.seconds * 1000;
    case 'roll': return s.flightMs;
    case 'stop': return s.practice ? 1280 : loweredLimit(s) ? 2100 : s.seats[s.active]?.sunk ? 1100 : 600;
    default: return 0;
  }
}
