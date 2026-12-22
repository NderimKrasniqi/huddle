import type { GameModule } from '@huddle/domain';

import { PhoneScreen } from './phone-screen';
import { metadata, settingsPresentation, settingsSchema } from './settings';
import type { Event, State } from './state';
import { Shutter } from './theme';
import { TvScreen } from './tv-screen';

export const studsgolfGameModule: GameModule<State, Event> = {
  metadata, settingsSchema, settingsPresentation,
  roomTransition: { shutter: Shutter, horizontal: true },
  isFinished: state => state.phase === 'finished',
  screens: { tv: TvScreen, phone: PhoneScreen },
};
