import type { TvGameScreenProps } from '@huddle/contracts';

type Factory = TvGameScreenProps<unknown>['createSound'];

export function audioFactory(create: Factory): Factory {
  return create;
}
