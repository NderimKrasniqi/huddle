import type { TvGameScreenProps } from '@huddle/domain';

import type { State } from './state';

type Factory = TvGameScreenProps<State>['createSound'];

export function audioFactory(create: Factory): Factory {
  return create;
}
