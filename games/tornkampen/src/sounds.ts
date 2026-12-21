import type { PhoneFeedback, TvGameScreenProps } from '@huddle/domain';
import { useCallback, useEffect, useRef } from 'react';
import { Platform } from 'react-native';

import { audioFactory } from './audio';
import { results, roundMs, type State } from './state';

const effects = {
  release: require('../sounds/release.wav'), land: require('../sounds/land.wav'),
  perfect: require('../sounds/perfect.wav'), bonus: require('../sounds/bonus.wav'),
  crack: require('../sounds/crack.wav'), crash: require('../sounds/crash.wav'),
};
const soundtrack = {
  city: require('../sounds/city.wav'), rush: require('../sounds/rush.wav'),
  sprint: require('../sounds/sprint.wav'), measure: require('../sounds/measure.wav'),
  podium: require('../sounds/podium.wav'),
};

type Factory = NonNullable<TvGameScreenProps<State>['createSound']>;
type Voice = ReturnType<Factory>;

export function useSounds(s: State, at: number, factory?: Factory, me?: number, feedback?: (kind: PhoneFeedback) => void) {
  const create = audioFactory(factory);
  const enabled = s.sound === 'all' || (s.sound === 'tv' && me === undefined);
  const track = results(s) ? 'podium' : s.phase === 'measure' ? 'measure' : at >= roundMs ? undefined
    : at >= 40000 ? 'sprint' : at >= 35000 ? 'rush' : 'city';
  const pool = useRef<Voice[]>([]);
  const bank = useRef(new Map<string, Voice>());
  const heard = useRef(new Map<string, string>());
  useEffect(() => {
    if (!enabled || !create || me !== undefined || !track) return;
    let music: Voice | undefined;
    try {
      music = create(soundtrack[track]);
      music.play();
    } catch { /* Audio may be unavailable. */ }
    return () => music?.remove();
  }, [create, enabled, me, track]);
  useEffect(() => {
    if (!enabled || !create) return;
    const clips = bank.current;
    const voices = pool.current;
    try {
      if (Platform.OS === 'web') {
        for (const [key, file] of Object.entries(effects)) clips.set(key, create(file));
      } else {
        for (let i = 0; i < (me === undefined ? 4 : 2); i++) voices.push(create(effects.release));
      }
    } catch { /* Keep playing without audio. */ }
    return () => {
      voices.splice(0).forEach(v => v.remove());
      clips.forEach(v => v.remove());
      clips.clear();
    };
  }, [enabled, create, me]);
  const play = useCallback((key: keyof typeof effects) => {
    try {
      const clip = bank.current.get(key);
      if (clip) { clip.play(); return; }
      const v = pool.current.shift();
      if (!v) return;
      pool.current.push(v);
      v.pause();
      v.replace(effects[key]);
      v.play();
    } catch { /* The output device can change during play. */ }
  }, []);
  useEffect(() => {
    if (results(s) || s.phase === 'measure') return;
    s.seats.forEach((seat, i) => {
      const d = seat.last;
      if (!d || (me !== undefined && me !== i)) return;
      const cue = (when: number, key: keyof typeof effects) => {
        if (at < when || at - when > 200) return;
        const id = i + ':' + key;
        const token = [s.match, s.round, seat.drops].join(':');
        if (heard.current.get(id) === token) return;
        heard.current.set(id, token);
        play(key);
        if (key !== 'release' && key !== 'crack') feedback?.(d.missed ? 'error' : d.perfect ? 'success' : 'select');
      };
      if (me === undefined) cue(d.at, 'release');
      cue(d.hit, d.missed ? 'crack' : d.bonus ? 'bonus' : d.perfect ? 'perfect' : 'land');
      if (d.missed) cue(d.resolved, 'crash');
    });
  }, [s, at, me, play, feedback]);
  return play;
}
