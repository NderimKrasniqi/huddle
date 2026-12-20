import type { GameSettings, GameSetupMode, RoomGameSetup } from '@huddle/domain';
import { settingsFrom, settingsRefusalForMode } from '@huddle/domain';
import { gameLogicById } from '@huddle/game-registry/logic';

import { Refusal } from './refusal';

export function withoutCountdown({ gameId, settings, mode }: RoomGameSetup): RoomGameSetup {
  return { gameId, settings, mode, stage: 'configuring' };
}

export function setupForGame(gameId: string, mode: GameSetupMode, chosen?: GameSettings) {
  const game = gameLogicById(gameId);
  if (game === undefined) throw new Refusal({ kind: 'gameNotInstalled', gameId });
  const preset = game.settingsPresentation?.presets?.find(candidate => candidate.mode === mode);
  const requested = chosen ?? preset?.settings;
  const refusal = settingsRefusalForMode(game.settingsSchema, game.settingsPresentation, requested, mode);
  if (refusal !== null) throw new Refusal(refusal);
  return { game, settings: settingsFrom(game.settingsSchema, requested), mode };
}
