import type { GameMetadata } from '@huddle/domain';

export const triviaMetadata: GameMetadata = {
  id: 'trivia',
  title: 'Trivia',
  playerRange: { min: 1, max: 10 },
  estimatedMinutes: 5,
  category: 'Quiz',
  language: 'English', roundOverheadSeconds: 10,
  tagline: 'Pick one of four answers. Most points wins.',
};
