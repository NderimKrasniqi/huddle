import type { GameRegistry } from '@huddle/contracts';
import { triviaGameModule } from '@huddle/game-trivia';

export const GAME_REGISTRY: GameRegistry = [triviaGameModule];

export const singleGame = GAME_REGISTRY.length === 1 ? GAME_REGISTRY[0] : undefined;
