import type { TvGameScreenProps } from '@huddle/contracts';
import { useCallback, useEffect, useRef } from 'react';
import { Platform } from 'react-native';

import { audioFactory } from './game-audio';
import { useReturningToRoom } from './room-transition';

type Factory = NonNullable<TvGameScreenProps<unknown>['createSound']>;

export function useGameSounds(factory: Factory | undefined, clips: Record<string, number>, enabled: boolean, match: number) {
  const create = audioFactory(factory);
  const leaving = useReturningToRoom();
  const voices = useRef<ReturnType<Factory>[]>([]);
  const bank = useRef(new Map<string, ReturnType<Factory>>());
  useEffect(() => {
    if (!create || !enabled) return;
    const cache = bank.current;
    try {
      if (Platform.OS === 'web') {
        for (const [key, file] of Object.entries(clips)) cache.set(key, create(file));
      } else {
        for (let i = 0; i < 3; i++) voices.current.push(create(Object.values(clips)[0]!));
      }
    } catch { /* Audio may be unavailable on this device. */ }
    return () => {
      voices.current.forEach(voice => voice.remove());
      voices.current = [];
      cache.forEach(voice => voice.remove());
      cache.clear();
    };
  }, [create, enabled, clips]);
  const play = useCallback((key: string) => {
    if (!clips[key]) return;
    try {
      const loaded = bank.current.get(key);
      if (loaded) return loaded.play();
      const voice = voices.current.shift();
      if (!voice) return;
      voices.current.push(voice);
      voice.pause();
      voice.replace(clips[key]);
      voice.play();
    } catch { /* Audio errors must not block input. */ }
  }, [clips]);
  useEffect(() => { play(leaving ? 'exit' : 'enter'); }, [match, leaving, play]);
  return play;
}
