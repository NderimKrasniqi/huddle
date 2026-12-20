import type { GameRegistry } from '@huddle/contracts';
import { soffpanelenGameModule } from '@huddle/game-soffpanelen';
import { triviaGameModule } from '@huddle/game-trivia';

export const GAME_REGISTRY: GameRegistry = [triviaGameModule, soffpanelenGameModule];

export const defaultGame = GAME_REGISTRY[0]!;
