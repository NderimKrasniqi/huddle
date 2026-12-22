import type { TvGameScreenProps } from '@huddle/domain';
import { audioFactory, useReturningToRoom } from '@huddle/ui/game-kit';
import { useCallback, useEffect, useRef } from 'react';
import { Platform } from 'react-native';

import { results, type State } from './state';

const sounds: Record<string, number> = {
  bang: require('../sounds/bang.wav'),
  sky: require('../sounds/sky.wav'),
  river: require('../sounds/river.wav'),
  crack: require('../sounds/crack.wav'),
  stress: require('../sounds/stress.wav'),
  whale: require('../sounds/whale.wav'),
  ice: require('../sounds/ice.wav'),
  sand: require('../sounds/sand.wav'),
  gate: require('../sounds/gate.wav'),
  bank: require('../sounds/bank.wav'),
  glass1: require('../sounds/glass1.wav'),
  glass2: require('../sounds/glass2.wav'),
  weak: require('../sounds/weak.wav'),
  turn: require('../sounds/turn.wav'),
  mine: require('../sounds/mine.wav'),
  enter: require('../sounds/enter.wav'),
  exit: require('../sounds/exit.wav'),
  start: require('../sounds/start.wav'),
  finish: require('../sounds/finish.wav'),
  birdie: require('../sounds/birdie.wav'),
  tick: require('../sounds/tick.wav'),
  tap: require('../sounds/tap.wav'),
  lock: require('../sounds/lock.wav'),
  fire: require('../sounds/fire.wav'),
  cheer: require('../sounds/cheer.wav'),
  sink: require('../sounds/sink.wav'),
  boost: require('../sounds/boost.wav'),
  wall: require('../sounds/wall.wav'),
  pad: require('../sounds/pad.wav'),
  jump: require('../sounds/jump.wav'),
  land: require('../sounds/land.wav'),
  pipe: require('../sounds/pipe.wav'),
  splash: require('../sounds/splash.wav'),
  close: require('../sounds/close.wav'),
  snap: require('../sounds/snap.wav'),
  power0: require('../sounds/power0.wav'),
  power1: require('../sounds/power1.wav'),
  power2: require('../sounds/power2.wav'),
  power3: require('../sounds/power3.wav'),
  power4: require('../sounds/power4.wav'),
};

type Factory = NonNullable<TvGameScreenProps<State>['createSound']>;

export function useSounds(state: State, factory?: Factory, viewer?: number) {
  const createSound = audioFactory(factory);
  const phone = viewer !== undefined;
  const returning = useReturningToRoom();
  const enabled = state.sound === 'all' || (!phone && state.sound === 'tv');
  const pool = useRef<ReturnType<Factory>[]>([]);
  const before = useRef(state);
  const clips = useRef(new Map<string, ReturnType<Factory>>());
  const lastImpact = useRef(0);
  useEffect(() => {
    if (!enabled || !createSound) return;
    const bank = clips.current;
    try {
      if (Platform.OS === 'web') {
        for (const [key, file] of Object.entries(sounds)) {
          const controller = key === 'mine' || key === 'tap' || key === 'snap' || key.startsWith('power');
          if (controller === phone || key === 'lock') bank.set(key, createSound(file));
        }
      } else {
        for (let i = 0; i < (phone ? 2 : 4); i++) pool.current.push(createSound(sounds.lock!));
      }
    } catch { /* Audio may be unavailable on this device. */ }
    return () => {
      for (const voice of pool.current) voice.remove();
      pool.current = [];
      for (const voice of bank.values()) voice.remove();
      bank.clear();
    };
  }, [enabled, createSound, phone]);
  const play = useCallback((key: string) => {
    if (key === 'wall' || key === 'pad') {
      const now = Date.now();
      if (now - lastImpact.current < 45) return;
      lastImpact.current = now;
    }
    try {
      const clip = clips.current.get(key);
      if (clip) { clip.play(); return; }
      const voice = pool.current.shift();
      if (!voice) return;
      pool.current.push(voice);
      voice.pause();
      voice.replace(sounds[key]!);
      voice.play();
    } catch { /* Playback is optional. */ }
  }, []);
  useEffect(() => {
    if (!phone) play(returning ? 'exit' : 'enter');
  }, [phone, play, returning, state.round, state.match]);
  useEffect(() => {
    const prev = before.current;
    before.current = state;
    if (returning || prev === state) return;
    if (phone) {
      if (!state.practice && state.phase === 'aim' && state.active === viewer &&
        (prev.phase !== 'aim' || prev.practice || prev.serial !== state.serial)) play('mine');
      return;
    }
    if (state.seats.some(s => s.cheer > (prev.seats.find(p => p.playerId === s.playerId)?.cheer ?? 0))) play('cheer');
    if (prev.practice && !state.practice) play('start');
    else if (!state.practice && prev.phase === 'stop' && state.phase === 'aim') play('turn');
    if (prev.phase !== 'roll' && state.phase === 'roll') play('fire');
    if (results(state) && !results(prev)) play('finish');
  }, [state, play, phone, returning, viewer]);
  return play;
}
