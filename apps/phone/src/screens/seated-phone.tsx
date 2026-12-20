import { nameList, ROOM_PLAYER_CAP } from '@huddle/domain';
import { PlayroomLaunch } from '@huddle/ui/native';

import type { PlayerSession } from '../platform/session';
import { ConfirmationSheet } from './seated/confirmation-sheet';
import { HostToast, useHostToast } from './seated/host-toast';
import { InviteScreen } from './seated/invite';
import { LobbyScreen, ManagePlayerScreen } from './seated/lobby-screen';
import { PhoneRuntimeMount, PhoneRuntimeStatus } from './seated/runtime-screens';
import { CountdownScreen } from './seated/countdown-screen';
import { useSeatedRoom } from './use-seated-room';

export function SeatedPhone({
  session: initialSession,
  onSeatLost,
  onLeft,
}: {
  readonly session: PlayerSession;
  readonly onSeatLost: (reason: string) => void;
  readonly onLeft: () => void | Promise<void>;
}) {
  const room = useSeatedRoom({ session: initialSession, onSeatLost, onLeft });
  const {
    session,
    roster,
    running,
    setup,
    standing,
    screen,
    selectedGame,
    busy,
    failure,
    success,
    confirmation,
    managedPlayer,
    reduceMotion,
  } = room;
  const hostToast = useHostToast(roster, session.playerId);
  const me = roster.find((seat) => seat.playerId === session.playerId);
  const you = { nickname: me?.nickname ?? session.nickname, avatarId: me?.avatar ?? session.avatar, roomCode: session.code };
  const sheet = (
    <>
      <HostToast toast={hostToast} reduceMotion={reduceMotion !== false} />
      <ConfirmationSheet confirmation={confirmation} busy={busy} failure={failure} onCancel={room.dismissConfirmation} />
    </>
  );

  if (screen.kind === 'game' || screen.kind === 'finished') {
    return (
      <>
        <PhoneRuntimeMount
          screen={screen}
          roster={roster}
          session={session}
          failure={failure}
          busy={busy}
          youAreHost={standing.youAreHost}
          onBackToLobby={room.end}
          onLeave={room.confirmLeave}
          onEvent={room.event}
        />
        {sheet}
      </>
    );
  }

  if (screen.kind === 'paused' || screen.kind === 'unavailable') {
    const disconnected = screen.kind === 'paused' && screen.reason === 'playerDisconnected';
    const missing = roster.filter((seat) => seat.away).map((seat) => seat.nickname);
    const hostSeat = roster.find((seat) => seat.host);
    return (
      <>
        <PhoneRuntimeStatus
          variant={screen.kind}
          title={screen.kind === 'paused' ? 'Game paused' : 'Game unavailable'}
          message={
            screen.kind === 'unavailable'
              ? `This game could not be restored on this phone. ${hostSeat?.nickname ?? 'The host'} can return the room to the lobby.`
              : disconnected
                ? `${missing.length > 0 ? nameList(missing) : 'A phone'} went quiet. The game resumes when everyone is back.`
                : 'The TV is reconnecting. Keep Huddle open on the phones.'
          }
          youAreHost={standing.youAreHost}
          failure={failure}
          busy={busy}
          primary={disconnected ? { label: 'Continue without waiting', onPress: room.continueGame, action: 'continue' } : undefined}
          onBackToLobby={room.end}
          you={you}
          hostNickname={hostSeat?.nickname}
        />
        {sheet}
      </>
    );
  }

  if (running === undefined) {
    return <PlayroomLaunch ready={false} status="Restoring your room…" />;
  }

  const invite = standing.youAreHost && roster.length < ROOM_PLAYER_CAP ? () => room.setExpanded(true) : undefined;
  if (room.expanded && invite && setup?.stage !== 'countdown') {
    return <InviteScreen you={{ nickname: you.nickname + ' · Host', avatarId: you.avatarId }} code={session.code} address={room.address} count={roster.length} failure={failure} onClose={() => room.setExpanded(false)} />;
  }

  if (setup?.stage === 'countdown' && setup.countdownEndsAt !== undefined) {
    return (
      <>
        <CountdownScreen
          countdownEndsAt={setup.countdownEndsAt}
          you={{ nickname: you.nickname, avatarId: you.avatarId }}
          youAreHost={standing.youAreHost}
          busy={busy}
          failure={failure}
          onStop={room.stopCountdown}
        />
        {sheet}
      </>
    );
  }

  if (managedPlayer !== undefined) {
    return (
      <>
        <ManagePlayerScreen
          player={managedPlayer}
          you={you}
          busy={busy}
          onBack={room.dismissManagedPlayer}
          onTransfer={room.confirmTransfer}
          onRemove={room.confirmRemove}
        />
        {sheet}
      </>
    );
  }

  return (
    <>
      <LobbyScreen
        session={session}
        key={String(standing.youAreHost)}
        game={selectedGame}
        setup={setup}
        onConfigure={room.configure}
        onSuggest={room.suggest}
        roster={roster}
        standing={standing}
        busy={busy}
        failure={failure}
        success={success}
        onInvite={invite}
        onStart={() => room.startRound(selectedGame)}
        onManage={room.managePlayer}
        onLeave={room.confirmLeave}
      />
      {sheet}
    </>
  );
}
