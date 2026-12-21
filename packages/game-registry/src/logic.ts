import type { GameLogic, GameLogicRegistry } from '@huddle/contracts';
import { naraGameLogic } from '@huddle/game-nara/logic';
import { ordjaktenGameLogic } from '@huddle/game-ordjakten/logic';
import { soffpanelenGameLogic } from '@huddle/game-soffpanelen/logic';
import { studsgolfGameLogic } from '@huddle/game-studsgolf/logic';
import { tornkampenGameLogic } from '@huddle/game-tornkampen/logic';
import { triviaGameLogic } from '@huddle/game-trivia/logic';

export const GAME_LOGIC_REGISTRY: GameLogicRegistry = [triviaGameLogic, soffpanelenGameLogic, naraGameLogic, ordjaktenGameLogic, studsgolfGameLogic, tornkampenGameLogic];

export function gameLogicById(gameId: string): GameLogic | undefined {
  return GAME_LOGIC_REGISTRY.find((game) => game.metadata.id === gameId);
}
