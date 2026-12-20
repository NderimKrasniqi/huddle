import type { GameEvent, GameModule, GameSettings, GameSettingsMode } from '@huddle/domain';

import type { RoomViews } from '../platform/room-client';
import { useRoomClient } from '../platform/room-client/native';
import type { RoomAction } from './use-room-action';

export function useGameActions({
  token,
  youAreHost,
  setup,
  finished,
  action,
}: {
  readonly token: string | undefined;
  readonly youAreHost: boolean;
  readonly setup: RoomViews['setup'] | undefined;
  readonly finished: boolean;
  readonly action: RoomAction;
}) {
  const room = useRoomClient();
  const { run, confirm, dismissConfirmation } = action;
  const hostToken = youAreHost ? token : undefined;

  function suggest(gameId: string | null) {
    if (!token || youAreHost) return;
    void run('suggest', () => room.command('suggestGame', token, { gameId }));
  }

  function startRound(module: GameModule) {
    if (hostToken === undefined) return;
    void run('start', async () => {
      if (!setup) await room.command('configureGame', hostToken, { gameId: module.metadata.id, mode: 'standard' });
      await room.command('startCountdown', hostToken, {});
    });
  }

  async function configure(gameId: string, mode: GameSettingsMode, settings: GameSettings) {
    if (hostToken === undefined) return false;
    return run('configure', () => room.command('configureGame', hostToken, { gameId, settings: { ...settings }, mode }));
  }

  function stopCountdown() {
    if (token === undefined) return;
    void run('stop', () => room.command('stopCountdown', token, {}));
  }

  function end() {
    if (hostToken === undefined) return;
    confirm({
      title: 'Back to the room?',
      message: finished ? 'Everyone goes back to the room to choose the next game.' : 'This ends the current game for everyone.',
      confirmLabel: 'Back to room',
      destructive: !finished,
      action: 'end',
      onConfirm: () => {
        void (async () => {
          if (await run('end', () => room.command('endGame', hostToken, {}))) {
            dismissConfirmation();
          }
        })();
      },
    });
  }

  function continueGame() {
    if (hostToken === undefined) return;
    void run('continue', () => room.command('continueAfterDisconnect', hostToken, {}));
  }

  function event(event: GameEvent) {
    if (token === undefined || action.busy !== null) return;
    void run('event', () => room.command('sendEvent', token, { event }));
  }

  return { startRound, suggest, configure, stopCountdown, end, continueGame, event };
}
