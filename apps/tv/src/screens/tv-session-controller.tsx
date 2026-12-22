import { RoomTransition } from '@huddle/ui/native';
import { gameModuleById, runningGameScreen } from '@huddle/game-registry';
import { gamePlayersFrom } from '@huddle/domain';

import { TvCountdownScreen, TvPlatformStatusScreen } from '../features/game-flow/native';
import { GameStage, TvRuntimeStatus } from '../features/game-session/native';
import { RoomStage } from '../features/room/native';
import type { OpenRoom } from '../platform/room-session';
import { tvRoomClient } from '../platform/room-client/native';
import { useRoomExpiry } from '../platform/room-session/native';

export function TvSessionController({
  room,
  onExpired,
}: {
  readonly room: OpenRoom;
  readonly onExpired: () => void;
}) {
  const roster = tvRoomClient.useView('roster') ?? [];
  useRoomExpiry(room, onExpired);

  const running = tvRoomClient.useView('running');
  const runtime = runningGameScreen(running);
  const setup = tvRoomClient.useView('setup');
  const arrivals = tvRoomClient.useView('arrivals', runtime.kind === 'lobby' && setup?.stage !== 'countdown');
  const lan = tvRoomClient.useLanJoin();
  const expanded = tvRoomClient.useView('joinExpanded');
  const roomCode = room.code;

  if (runtime.kind === 'game' || runtime.kind === 'finished') {
    const game = (
      <GameStage
        module={runtime.module}
        state={runtime.state}
        players={gamePlayersFrom(roster)}
        clockRemainingMs={runtime.kind === 'game' ? runtime.clockRemainingMs : undefined}
        hostNickname={roster.find((seat) => seat.host)?.nickname}
      />
    );
    return runtime.module.roomTransition ? <RoomTransition playing tv effect={runtime.module.roomTransition}>{game}</RoomTransition> : game;
  }

  if (runtime.kind === 'paused' || runtime.kind === 'unavailable') {
    return (
      <TvRuntimeStatus
        kind={runtime.kind}
        reason={runtime.kind === 'paused' ? runtime.reason : undefined}
        gameId={runtime.gameId}
        roomCode={roomCode}
        players={roster}
      />
    );
  }

  if (running === undefined && room.hasRunningGame) {
    return (
      <TvPlatformStatusScreen
        kind="loading"
        title="Restoring the game"
        message="Reconnecting to the live Huddle room."
        testID="tv-runtime-pending"
        roomCode={roomCode}
      />
    );
  }

  if (setup) {
    const game = gameModuleById(setup.gameId);
    if (!game || (setup.stage === 'countdown' && setup.countdownEndsAt === undefined)) {
      return (
        <TvPlatformStatusScreen
          kind="error"
          title="Game unavailable"
          message="Choose another game on the host phone."
          testID="tv-game-flow-unavailable"
          roomCode={roomCode}
        />
      );
    }
    if (setup.stage === 'countdown' && setup.countdownEndsAt !== undefined) {
      return <TvCountdownScreen gameTitle={game.metadata.title} countdownEndsAt={setup.countdownEndsAt} />;
    }
  }

  return (
    <RoomTransition playing={false} tv effect={setup ? gameModuleById(setup.gameId)?.roomTransition : undefined}>
      <RoomStage
        roomCode={roomCode}
        roster={roster}
        arrivals={arrivals}
        expanded={expanded}
        lan={lan}
        setup={setup}
      />
    </RoomTransition>
  );
}
