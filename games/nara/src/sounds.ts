import type { TvGameScreenProps } from '@huddle/domain';
import { useEffect, useRef } from 'react';

import type { State } from './state';

const locks: number[] = [
  require('../sounds/lock-0.wav'), require('../sounds/lock-1.wav'), require('../sounds/lock-2.wav'),
  require('../sounds/lock-3.wav'), require('../sounds/lock-4.wav'), require('../sounds/lock-5.wav'),
  require('../sounds/lock-6.wav'), require('../sounds/lock-7.wav'), require('../sounds/lock-8.wav'),
  require('../sounds/lock-9.wav'),
];
const guesses: number[] = [
  require('../sounds/guesses-1.wav'), require('../sounds/guesses-2.wav'), require('../sounds/guesses-3.wav'),
  require('../sounds/guesses-4.wav'), require('../sounds/guesses-5.wav'), require('../sounds/guesses-6.wav'),
  require('../sounds/guesses-7.wav'), require('../sounds/guesses-8.wav'), require('../sounds/guesses-9.wav'),
  require('../sounds/guesses-10.wav'),
];
const sun: number = require('../sounds/sun.wav');
const lift: number = require('../sounds/lift.wav');
const hit: number = require('../sounds/hit.wav');
type Factory = NonNullable<TvGameScreenProps<State>['createSound']>;

export function useSounds(state: State, createSound?: Factory, personalId?: string) {
  const tv = personalId === undefined;
  const count = state.seats.length;
  const me = state.seats.findIndex(seat => seat.playerId === personalId);
  const enabled = state.sound !== 'off' && (tv || (state.sound === 'all' && me >= 0));
  const play = useRef<(asset: number) => void>(() => {});
  const previous = useRef(state);
  const lastLock = useRef(0);

  useEffect(() => {
    if (!createSound || !enabled) return;
    const voices: ReturnType<Factory>[] = [];
    const initial = tv ? locks.slice(0, Math.min(3, count)) : [locks[me]!];
    for (const asset of initial) {
      try { voices.push(createSound(asset)); } catch {
        for (const voice of voices) voice.remove();
        return;
      }
    }
    let next = 0;
    play.current = asset => {
      const slot = next++ % voices.length;
      const voice = voices[slot]!;
      try {
        if (next > voices.length || initial[slot] !== asset) {
          voice.pause();
          voice.replace(asset);
        }
        voice.play();
      } catch {
        // An unavailable audio device must not interrupt the round.
      }
    };
    return () => {
      play.current = () => {};
      for (const voice of voices) voice.remove();
    };
  }, [count, createSound, enabled, me, tv]);

  useEffect(() => {
    const before = previous.current;
    previous.current = state;
    if (!enabled || before === state) return;
    const { phase, seats } = state;
    if (before.phase === 'guess' && (phase === 'guess' || phase === 'locked')) {
      const index = seats.findIndex((seat, i) => {
        if (!tv && i !== me) return false;
        const wasLocked = tv ? before.seats[i]?.ready : before.seats[i]?.guess !== undefined;
        return !wasLocked && (seat.ready || seat.guess !== undefined);
      });
      const now = Date.now();
      if (index >= 0 && now - lastLock.current >= 110) {
        play.current(locks[index]!);
        lastLock.current = now;
      }
    }
    if (before.phase === phase) return;
    if (tv && phase === 'pins') play.current(guesses[count - 1]!);
    if (tv && phase === 'sweep') play.current(sun);
    if (phase === 'answer') {
      const bullseye = tv ? seats.some(s => s.delta === -10) : seats[me]?.delta === -10;
      play.current(bullseye ? hit : lift);
    }
    if (phase === 'finished') play.current(hit);
  }, [count, enabled, me, state, tv]);
}
