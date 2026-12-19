import type { GameMetadata } from '@huddle/domain';

export const triviaMetadata: GameMetadata = {
  id: 'trivia',
  title: 'Trivia',
  playerRange: { min: 1, max: 10 },
  estimatedMinutes: 15,
  category: 'Quiz',
  tagline: 'Pick one of four answers and see who knows the most.',
};
