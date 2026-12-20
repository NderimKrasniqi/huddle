import type { GameLogic, GameLogicRegistry } from '@huddle/contracts';
import { soffpanelenGameLogic } from '@huddle/game-soffpanelen/logic';
import { triviaGameLogic } from '@huddle/game-trivia/logic';

export const GAME_LOGIC_REGISTRY: GameLogicRegistry = [triviaGameLogic, soffpanelenGameLogic];

export function gameLogicById(gameId: string): GameLogic | undefined {
  return GAME_LOGIC_REGISTRY.find((game) => game.metadata.id === gameId);
}
