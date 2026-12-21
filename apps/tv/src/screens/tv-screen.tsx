import { PlayroomLaunch } from '@huddle/ui/native';
import * as SplashScreen from 'expo-splash-screen';

import { useRoomOpening } from '../platform/room-session/native';
import { TvSessionController } from './tv-session-controller';

export default function TvScreen() {
  const { opening, reopen } = useRoomOpening();
  return (
    <PlayroomLaunch
      tv
      ready={opening.kind === 'open'}
      restored={opening.kind === 'open' && opening.room.restored}
      status={opening.kind === 'reconnecting' ? 'Reconnecting to your room…' : 'Creating a room…'}
      onPresent={SplashScreen.hide}
    >
      {opening.kind === 'open' && (
        <TvSessionController key={opening.room.roomId} room={opening.room} onExpired={reopen} />
      )}
    </PlayroomLaunch>
  );
}
