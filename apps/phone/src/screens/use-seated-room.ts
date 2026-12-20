import { useSystemReducedMotion } from '@huddle/ui/native';
import { defaultGame, gameModuleById, runningGameScreen } from '@huddle/game-registry';
import { useEffect, useMemo, useRef, useState } from 'react';

import {
  hostControlFailureMessage,
  lobbyStanding,
  seatLossNotice,
  type RosterSeat,
} from '../features/room';
import { useHeartbeat } from '../platform/presence/native';
import { useRoomClient } from '../platform/room-client/native';
import { usePhoneSession, type PlayerSession } from '../platform/session';
import { useGameActions } from './use-game-actions';
import { useRoomAction } from './use-room-action';

export function useSeatedRoom({
  session: initialSession,
  onSeatLost,
  onLeft,
}: {
  readonly session: PlayerSession;
  readonly onSeatLost: (reason: string) => void;
  readonly onLeft: () => void | Promise<void>;
}) {
  useHeartbeat();
  const { beginLeave, cancelLeave, sessionToken } = usePhoneSession();
  const reduceMotion = useSystemReducedMotion();
  const token = sessionToken;
  const room = useRoomClient();
  const rosterAnswer = room.useView('roster', token);
  const roster = useMemo(() => rosterAnswer ?? [], [rosterAnswer]);
  const running = room.useView('running', token);
  const connection = room.useView('connection', token);
  const seat = room.useView('session', token);
  const setup = room.useView('setup', token);
  const session = seat ?? initialSession;
  const standing = lobbyStanding(roster, session.playerId);
  const action = useRoomAction(token);
  const { run, confirm, setFailure, setSuccess, dismissConfirmation } = action;
  const [managedPlayer, setManagedPlayer] = useState<RosterSeat>();
  const seatLossReported = useRef(false);

  useEffect(() => {
    if (seatLossReported.current || seat === undefined || seat !== null) return;
    seatLossReported.current = true;
    onSeatLost(seatLossNotice(roster));
  }, [onSeatLost, roster, seat]);

  const screen = runningGameScreen(running);
  const selectedGame = setup ? gameModuleById(setup.gameId) ?? defaultGame : defaultGame;

  function confirmLeave() {
    confirm({
      title: 'Leave the room?',
      message: 'You can rejoin with the same code while the room is open.',
      confirmLabel: 'Leave',
      destructive: true,
      action: 'leave',
      onConfirm: () => {
        void (async () => {
          const didLeave = await run('leave', async () => {
            beginLeave();
            try {
              await room.command('leaveRoom', token as string, {});
              await onLeft();
            } catch (error) {
              cancelLeave();
              throw error;
            }
          });
          if (didLeave) dismissConfirmation();
        })();
      },
    });
  }

  function confirmTransfer(target: RosterSeat) {
    setManagedPlayer(undefined);
    confirm({
      title: `Make ${target.nickname} host?`,
      message: 'They will run the room from their phone.',
      confirmLabel: 'Make host',
      action: 'transfer',
      onConfirm: () => {
        void (async () => {
          const didTransfer = await run('transfer', () => room.command('transferHost', token as string, { playerId: target.playerId }), hostControlFailureMessage);
          if (didTransfer) {
            dismissConfirmation();
            setSuccess(`${target.nickname} is now the host.`);
          }
        })();
      },
    });
  }

  function confirmRemove(target: RosterSeat) {
    setManagedPlayer(undefined);
    confirm({
      title: `Remove ${target.nickname}?`,
      message: 'They will leave this room and can rejoin with a new seat.',
      confirmLabel: 'Remove',
      destructive: true,
      action: 'remove',
      onConfirm: () => {
        void (async () => {
          const didRemove = await run('remove', () => room.command('removePlayer', token as string, { playerId: target.playerId }), hostControlFailureMessage);
          if (didRemove) {
            dismissConfirmation();
            setSuccess(`${target.nickname} was removed from the room.`);
          }
        })();
      },
    });
  }

  const game = useGameActions({
    token,
    youAreHost: standing.youAreHost,
    setup,
    finished: screen.kind === 'finished',
    action,
  });

  function managePlayer(target: RosterSeat) {
    if (!standing.youAreHost || target.host) return;
    setFailure(undefined);
    setManagedPlayer(target);
  }

  return {
    expanded: connection?.joinExpanded && standing.youAreHost,
    address: room.joinAddress(session.code),
    setExpanded: (expanded: boolean) => {
      if (token && standing.youAreHost) void run('invite', () => room.command('setJoinExpanded', token, { expanded }));
    },
    session,
    reduceMotion,
    roster,
    running,
    setup,
    standing,
    screen,
    selectedGame,
    busy: action.busy,
    failure: action.failure,
    success: action.success,
    confirmation: action.confirmation,
    managedPlayer,
    dismissConfirmation,
    dismissManagedPlayer: () => setManagedPlayer(undefined),
    confirmLeave,
    confirmTransfer,
    confirmRemove,
    ...game,
    managePlayer,
  };
}
