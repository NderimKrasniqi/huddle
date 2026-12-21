import type { GameRegistry } from '@huddle/contracts';
import { naraGameModule } from '@huddle/game-nara';
import { ordjaktenGameModule } from '@huddle/game-ordjakten';
import { soffpanelenGameModule } from '@huddle/game-soffpanelen';
import { studsgolfGameModule } from '@huddle/game-studsgolf';
import { tornkampenGameModule } from '@huddle/game-tornkampen';
import { triviaGameModule } from '@huddle/game-trivia';

export const GAME_REGISTRY: GameRegistry = [triviaGameModule, soffpanelenGameModule, naraGameModule, ordjaktenGameModule, studsgolfGameModule, tornkampenGameModule];

export const defaultGame = GAME_REGISTRY[0]!;
