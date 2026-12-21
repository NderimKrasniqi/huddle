import type { GameEvent } from '@huddle/domain';
import { z } from 'zod';

import { courses } from './course';

const count = z.number().int().nonnegative();
const hole = count.max(courses.length - 1);
const cue = z.strictObject({
  at: z.number().nonnegative(),
  kind: z.enum(['sky', 'river', 'bang', 'crack', 'ice', 'sand', 'jump', 'pipe', 'boost']),
});
export type Cue = z.infer<typeof cue>;
const phase = z.enum(['aim', 'locked', 'roll', 'stop', 'podium', 'finished']);
const playerId = z.string().min(1);
const shot = { angle: z.number().min(-Math.PI).max(Math.PI), power: z.number().min(0).max(1) };
const seat = z.strictObject({
  playerId, scores: z.array(count).max(courses.length), x: z.number(), y: z.number(), sunk: count, wet: z.boolean(),
  broke: z.boolean().optional(), cues: z.array(cue).max(12).optional(),
  ready: z.boolean(), ...shot, cheer: count, cheerAt: z.number(),
});
export const stateSchema = z.strictObject({
  phase, match: count, first: hole, round: hole, rounds: count.min(1).max(courses.length), seconds: z.literal([15, 30, 45]),
  sound: z.enum(['tv', 'all', 'off']), turn: count.min(1).max(6), limit: count.min(1).max(6),
  time: z.number().nonnegative(), wide: z.boolean(), cameraBusy: z.boolean().optional(), seats: z.array(seat).min(2).max(4),
  flightMs: count, landing: z.array(seat).max(4).optional(), landedAt: z.number().optional(),
});

const fields = {
  round: count, match: count, turn: count, fromHost: z.boolean().optional(),
  awayPlayerIds: z.array(playerId).optional(), msRemaining: z.number().optional(),
};
export const eventSchema = z.union([
  z.strictObject({ ...fields, kind: z.enum(['aim', 'strike']), playerId, ...shot }),
  z.strictObject({ ...fields, kind: z.enum(['overview', 'cheer', 'next']), playerId }),
  z.strictObject({ ...fields, kind: z.literal('tick'), phase }),
]);

export type State = z.infer<typeof stateSchema>;
export type Seat = z.infer<typeof seat>;
export type Event = z.infer<typeof eventSchema> & GameEvent;
export const total = (s: Seat) => s.scores.reduce((a, b) => a + b, 0);
export const place = (seats: Seat[], s: Seat) => 1 + seats.filter(o => total(o) < total(s)).length;
export const results = (s: State) => s.phase === 'podium' || s.phase === 'finished';
export const complete = (s: State) => s.turn >= s.limit || s.seats.every(p => p.sunk);
export const beat = (s: State) => [s.match, s.round, s.turn, s.phase].join(':');
export function duration(s: State) {
  switch (s.phase) {
    case 'aim': return s.seconds * 1000;
    case 'locked': return 640;
    case 'roll': return s.flightMs;
    case 'stop': return complete(s) ? 950 : 530;
    default: return 0;
  }
}
