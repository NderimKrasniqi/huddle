import { gameModuleById, runningGameScreen, type RunningGameScreen } from '@huddle/game-registry';
import { gamePlayersFrom, type LanJoin } from '@huddle/domain';

import { TvGameFlowStage, TvPlatformStatusScreen, type TvGameSetupProjection } from '../features/game-flow/native';
import { GameStage, TvRuntimeStatus } from '../features/game-session/native';
import { RoomStage } from '../features/room/native';
import type { RosterSeat, SeatArrival } from '../models';
import type { OpenRoom } from '../platform/room-session';
import { tvRoomClient } from '../platform/room-client/native';
import { useRoomExpiry } from '../platform/room-session/native';
import { tvPurposeForSurface } from './tv-purpose';
import { tvSurface, type TvSurface } from './tv-surface';

export function TvSessionController({
  room,
  onExpired,
}: {
  readonly room: OpenRoom;
  readonly onExpired: () => void;
}) {
  const roster = tvRoomClient.useView('roster');
  useRoomExpiry(room, onExpired);

  const running = tvRoomClient.useView('running');
  const runtime = runningGameScreen(running);
  const browsingAt = tvRoomClient.useView('browsing');
  const setup = tvRoomClient.useView('setup');
  const hasBrowsing = browsingAt !== undefined && browsingAt !== null;
  const surface = tvSurface({
    runtime: runtime.kind,
    hasBrowsing,
    hasSetup: setup !== null && setup !== undefined,
    runningPending: running === undefined,
    hasRunningGame: room.hasRunningGame,
  });
  const arrivals = tvRoomClient.useView('arrivals', surface === 'room' || surface === 'setup');
  const lan = tvRoomClient.useLanJoin();

  const expanded = tvRoomClient.useView('joinExpanded');
  const gameId = runtime.kind === 'game' || runtime.kind === 'finished' ? runtime.module.metadata.id : undefined;
  return (
    <TvSessionPresentation
      expanded={expanded}
      surface={surface}
      runtime={runtime.kind}
      runtimeScreen={runtime}
      gameId={gameId}
      roomCode={room.code}
      roster={roster ?? []}
      arrivals={arrivals ?? []}
      browsingAt={browsingAt}
      setup={setup}
      lan={lan}
    />
  );
}

function TvSessionPresentation({
  surface,
  runtime,
  runtimeScreen,
  gameId,
  roomCode,
  roster,
  arrivals = [],
  browsingAt,
  setup,
  reduceMotion,
  expanded,
  lan,
}: {
  readonly lan?: LanJoin;
  readonly expanded?: boolean;
  readonly surface: TvSurface;
  readonly runtime: RunningGameScreen['kind'];
  readonly runtimeScreen?: RunningGameScreen;
  readonly gameId?: string;
  readonly roomCode: string;
  readonly roster: readonly RosterSeat[];
  readonly arrivals?: readonly SeatArrival[];
  readonly browsingAt?: number | null;
  readonly setup?: TvGameSetupProjection | null;
  readonly reduceMotion?: boolean;
}) {
  if (runtimeScreen?.kind === 'game' || runtimeScreen?.kind === 'finished') {
    return (
      <GameStage
        module={runtimeScreen.module}
        state={runtimeScreen.state}
        players={gamePlayersFrom(roster)}
        clockRemainingMs={runtimeScreen.kind === 'game' ? runtimeScreen.clockRemainingMs : undefined}
        hostNickname={roster.find((seat) => seat.host)?.nickname}
      />
    );
  }

  if (runtimeScreen?.kind === 'paused' || runtimeScreen?.kind === 'unavailable') {
    return (
      <TvRuntimeStatus
        kind={runtimeScreen.kind}
        reason={runtimeScreen.kind === 'paused' ? runtimeScreen.reason : undefined}
        gameId={runtimeScreen.gameId}
        roomCode={roomCode}
        players={roster}
      />
    );
  }

  if (runtimeScreen?.kind === 'lobby' && surface === 'runtime-status') {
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

  if (surface === 'room' || (setup && setup.stage !== 'countdown' && gameModuleById(setup.gameId))) {
    return (
      <RoomStage
        roomCode={roomCode}
        roster={roster}
        arrivals={arrivals}
        expanded={expanded}
        lan={lan}
        setup={setup}
      />
    );
  }

  if (surface === 'carousel' || surface === 'setup') {
    return (
      <TvGameFlowStage
        browsingAt={browsingAt}
        setup={setup}
        roster={roster}
        roomCode={roomCode}
        reduceMotion={reduceMotion}
      />
    );
  }

  const title = tvPurposeForSurface(surface, runtime, gameId);
  return <TvPlatformStatusScreen
    kind="error"
    title={title}
    message="Huddle is waiting for the authoritative room state."
    testID="tv-runtime-fallback"
    roomCode={roomCode}
  />;
}
