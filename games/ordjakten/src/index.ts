import type { GameModule } from '@huddle/domain';

import { PhoneScreen } from './phone-screen';
import { metadata, settingsPresentation, settingsSchema } from './settings';
import type { Event, State } from './state';
import { Shutter } from './theme';
import { TvScreen } from './tv-screen';

export const ordjaktenGameModule: GameModule<State, Event> = {
  metadata, settingsSchema, settingsPresentation,
  isFinished: state => state.phase === 'finished',
  roomTransition: { shutter: Shutter, duration: 310 },
  screens: { tv: TvScreen, phone: PhoneScreen },
};
