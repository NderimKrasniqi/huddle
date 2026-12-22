import { z } from 'zod';

const playerIdSchema = z.string().min(1);
const awayPlayerIdsSchema = z.array(playerIdSchema);

const triviaQuestionSchema = z.strictObject({
  text: z.string(),
  options: z.tuple([z.string(), z.string(), z.string(), z.string()]),
  correctIndex: z.number().int().min(-2).max(3).refine((value) => value !== -1),
  category: z.string().optional(),
});

const phase = z.enum(['practice', 'ready', 'countdown', 'question', 'locked', 'reveal', 'finished']);

export const triviaStateSchema = z.strictObject({
  questions: z.array(triviaQuestionSchema).min(1),
  questionIndex: z.number().int().nonnegative(),
  phase,
  ready: z.array(playerIdSchema),
  practiceAnswers: z.record(playerIdSchema, z.number().int().min(0).max(3)),
  answers: z.record(playerIdSchema, z.number().int().min(0).max(3)),
  answerSeconds: z.record(playerIdSchema, z.number().finite().nonnegative()).optional(),
  participationCount: z.number().int().nonnegative().optional(),
  revealVerdicts: z.record(playerIdSchema, z.boolean()).optional(),
  revealGains: z.record(playerIdSchema, z.number().finite()).optional(),
  questionSeconds: z.number().int().min(10).max(30).optional(),
  standings: z.array(
    z.strictObject({ playerId: playerIdSchema, score: z.number().finite(), correct: z.number().int().nonnegative() }),
  ),
  revealClock: z.strictObject({
    paused: z.boolean(),
    remainingMs: z.number().finite().nonnegative(),
  }).optional(),
  scoring: z.enum(['flat', 'speed']).optional(),
});

const eventFields = {
  playerId: playerIdSchema,
  questionIndex: z.number().int().nonnegative(),
  msRemaining: z.number().finite().optional(),
  awayPlayerIds: awayPlayerIdsSchema.optional(),
  fromHost: z.boolean().optional(),
};

export const triviaEventSchema = z.union([
  z.strictObject({
    ...eventFields,
    kind: z.enum(['try', 'answer']),
    optionIndex: z.number().int().min(0).max(3),
  }),
  z.strictObject({ ...eventFields, kind: z.literal('advance'), playerId: playerIdSchema.optional(), phase }),
  z.strictObject({ ...eventFields, kind: z.enum(['ready', 'start', 'hold', 'resume']) }),
]);
