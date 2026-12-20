import type { ViewValue } from '@huddle/contracts/protocol';
import type { LanJoin, RoomGameSetup, RunningGameResponse } from '@huddle/domain';

export type OpenRoom = {
  readonly roomId: string;
  readonly code: string;
  readonly restored: boolean;
  readonly hasRunningGame: boolean;
};

export type RosterSeat = ViewValue<'roster'>[number];
export type SeatArrival = ViewValue<'arrivals'>[number];

export type TvSetupView = RoomGameSetup;

export type TvViews = {
  readonly roster: readonly RosterSeat[];
  readonly running: RunningGameResponse;
  readonly setup: TvSetupView | null;
  readonly joinExpanded: boolean;
  readonly arrivals: readonly SeatArrival[];
};

export type TvViewName = keyof TvViews;

export type TvRoomClient = {
  readonly openRoom: () => Promise<OpenRoom>;
  readonly useView: <Name extends TvViewName>(name: Name, enabled?: boolean) => TvViews[Name] | undefined;
  readonly useStillOpen: (roomId: string) => boolean | undefined;
  readonly useLanJoin: () => LanJoin | undefined;
};
