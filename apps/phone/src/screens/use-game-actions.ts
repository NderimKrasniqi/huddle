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

  async function endConfirmed() {
    if (hostToken === undefined) return;
    if (await run('end', () => room.command('endGame', hostToken, {}))) dismissConfirmation();
  }

  function end() {
    if (hostToken === undefined) return;
    confirm({
      title: finished ? 'Back to the room?' : 'End the game for everyone?',
      message: finished ? 'Everyone goes back to the room to choose the next game.' : 'This match will end. Everyone stays in the room with the same settings.',
      confirmLabel: finished ? 'Back to room' : 'End game for everyone',
      destructive: !finished,
      action: 'end',
      onConfirm: () => void endConfirmed(),
    });
  }

  function replay(gameId: string) {
    if (!hostToken || !finished) return;
    void run('start', () => room.command('replayGame', hostToken, { gameId }));
  }

  function continueGame() {
    if (hostToken === undefined) return;
    void run('continue', () => room.command('continueAfterDisconnect', hostToken, {}));
  }

  function event(event: GameEvent, delivery?: 'preview') {
    if (token === undefined || action.busy !== null) return;
    if (delivery === 'preview') {
      // A transient preview must never block the release that commits the move.
      void room.command('sendEvent', token, { event }).catch(() => {});
      return;
    }
    void run('event', () => room.command('sendEvent', token, { event }));
  }

  return { startRound, suggest, configure, stopCountdown, end, endConfirmed, replay, continueGame, event };
}
