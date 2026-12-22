import type { GameModule } from '@huddle/domain';

import { Shutter } from './theme';
import { PhoneScreen } from './phone-screen';
import { metadata, settingsPresentation, settingsSchema } from './settings';
import type { Event, State } from './state';
import { TvScreen } from './tv-screen';

export const tornkampenGameModule: GameModule<State, Event> = {
  metadata, settingsSchema, settingsPresentation,
  roomTransition: { shutter: Shutter },
  isFinished: state => state.phase === 'finished',
  screens: { tv: TvScreen, phone: PhoneScreen },
};
