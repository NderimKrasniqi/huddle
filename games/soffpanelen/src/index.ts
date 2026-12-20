import type { GameModule } from '@huddle/domain';

import { PhoneScreen } from './phone-screen';
import { metadata, settingsPresentation, settingsSchema } from './settings';
import type { Event, State } from './state';
import { TvScreen } from './tv-screen';

export const soffpanelenGameModule: GameModule<State, Event> = {
  metadata, settingsSchema, settingsPresentation,
  screens: { tv: TvScreen, phone: PhoneScreen },
};
