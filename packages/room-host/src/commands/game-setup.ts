import { gameLogicById } from '@huddle/game-registry/logic';

import { Refusal } from '../refusal';
import { setupForGame } from '../setup';
import type { CommandTable, RoomCore } from '../core';

export function gameSetupCommands(core: RoomCore): Pick<CommandTable, 'setJoinExpanded' | 'suggestGame' | 'configureGame' | 'startCountdown' | 'stopCountdown'> {
  return {
    setJoinExpanded: (connection, { expanded }) => {
      const host = core.requireHost(connection, 'hostCommand');
      core.room.joinExpandedBy = expanded ? host.playerId : undefined;
      return null;
    },

    suggestGame: (connection, { gameId }) => {
      const seat = core.requireSeat(connection);
      core.limiter.consume('memberCommand', seat.playerId);
      if (core.room.game || core.room.setup?.stage === 'countdown') {
        throw new Refusal({ kind: 'setupLocked' });
      }
      if (gameId && !gameLogicById(gameId)) throw new Refusal({ kind: 'gameNotInstalled', gameId });
      if (seat.playerId !== core.room.hostPlayerId) seat.suggestion = gameId ?? undefined;
      return null;
    },

    configureGame: (connection, { gameId, mode, settings }) => {
      core.requireHost(connection, 'hostCommand');
      if (core.room.game) throw new Refusal({ kind: 'setupAlreadyRunning' });
      if (core.room.setup?.stage === 'countdown') throw new Refusal({ kind: 'setupLocked' });
      const selected = setupForGame(gameId, mode, settings);
      core.room.setup = { gameId, settings: selected.settings, mode, stage: 'configuring' };
      return null;
    },

    startCountdown: (connection) => {
      core.requireHost(connection, 'hostCommand');
      core.startCountdown();
      return null;
    },

    stopCountdown: (connection) => {
      const seat = core.requireSeat(connection);
      core.limiter.consume('memberCommand', seat.playerId);
      core.stopCountdown();
      return null;
    },
  };
}
