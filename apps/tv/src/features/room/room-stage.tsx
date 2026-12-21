import { type LanJoin, type RoomGameSetup, ROOM_PLAYER_CAP, roomJoinLink } from '@huddle/domain';
import { Platform } from 'react-native';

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
  readonly setup?: RoomGameSetup | null;
  readonly roomCode: string;
  readonly roster: readonly RosterSeat[];
  readonly arrivals?: readonly SeatArrival[];
}) {
  const controllerOrigin = Platform.OS === 'web' ? process.env.EXPO_PUBLIC_HUDDLE_JOIN_URL : undefined;
  const players = roster.slice(0, ROOM_PLAYER_CAP).map((seat) => ({
    id: String(seat.playerId),
    name: seat.nickname,
    avatarId: seat.avatar,
    host: seat.host,
    away: seat.away,
  }));

  return (
    <RoomInvitationScreen
      setup={setup}
      expanded={expanded}
      roomCode={roomCode}
      joinUrl={roomJoinLink(roomCode, lan, controllerOrigin)}
      players={players}
      arriving={arrivals.map((arrival) => ({ id: String(arrival.previewId), name: arrival.nickname, avatarId: arrival.avatar }))}
    />
  );
}
