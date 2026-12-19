import type { TvGameSetupProjection } from '../game-flow/native';
import { type LanJoin, ROOM_PLAYER_CAP, roomJoinLink } from '@huddle/domain';

import type { RosterSeat, SeatArrival } from '../../models';
import { RoomInvitationScreen } from './room-invitation-screen';

export function RoomStage({
  roomCode,
  roster,
  arrivals = [],
  expanded,
  setup,
  lan,
}: {
  readonly lan?: LanJoin;
  readonly expanded?: boolean;
  readonly setup?: TvGameSetupProjection | null;
  readonly roomCode: string;
  readonly roster: readonly RosterSeat[];
  readonly arrivals?: readonly SeatArrival[];
}) {
  const players = roster.slice(0, ROOM_PLAYER_CAP).map((seat) => ({
    id: String(seat.playerId),
    name: seat.nickname,
    avatarId: seat.avatar,
    host: seat.host,
    away: seat.away,
    ready: setup?.readyPlayerIds.includes(seat.playerId),
  }));

  return (
    <RoomInvitationScreen
      setup={setup}
      expanded={expanded}
      roomCode={roomCode}
      joinUrl={roomJoinLink(roomCode, lan)}
      players={players}
      arriving={arrivals.map((arrival) => ({ id: String(arrival.previewId), name: arrival.nickname, avatarId: arrival.avatar }))}
    />
  );
}
