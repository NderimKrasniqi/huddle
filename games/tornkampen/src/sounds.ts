import type { PhoneFeedback, TvGameScreenProps } from '@huddle/domain';
import { audioFactory, useReturningToRoom } from '@huddle/ui/game-kit';
import { useCallback, useEffect, useRef } from 'react';
import { Platform } from 'react-native';

import { countdown, results, roundMs, type State } from './state';

const effects = {
  pulse: require('../sounds/pulse.wav'), lift: require('../sounds/lift.wav'), peak: require('../sounds/peak.wav'),
  release: require('../sounds/release.wav'), land: require('../sounds/land.wav'),
  perfect: require('../sounds/perfect.wav'), bonus: require('../sounds/bonus.wav'),
  crash: require('../sounds/crash.wav'), shutter: require('../sounds/shutter.wav'),
  enter: require('../sounds/enter.wav'), ready: require('../sounds/ready.wav'),
  count: require('../sounds/count.wav'), start: require('../sounds/start.wav'),
  rush: require('../sounds/rush.wav'), tick: require('../sounds/tick.wav'),
  measure: require('../sounds/measure.wav'), podium: require('../sounds/podium.wav'),
};

type Voice = ReturnType<NonNullable<TvGameScreenProps<State>['createSound']>>;
type Cue = keyof typeof effects;

export function useSounds(s: State, at: number, factory?: TvGameScreenProps<State>['createSound'],
  me?: number, feedback?: (kind: PhoneFeedback) => void) {
  const create = audioFactory(factory);
  const enabled = s.sound === 'all' || (s.sound === 'tv' && me === undefined);
  const returning = useReturningToRoom();
  const pool = useRef<Voice[]>([]);
  const bank = useRef(new Map<string, Voice>());
  const lastImpact = useRef(0);
  const heard = useRef(new Map<string, string>());
  useEffect(() => {
    if (!enabled || !create) return;
    const clips = bank.current;
    const voices = pool.current;
    try {
      if (Platform.OS === 'web') {
        for (const [key, file] of Object.entries(effects)) clips.set(key, create(file));
      } else {
        for (let i = 0; i < (me === undefined ? 3 : 2); i++) voices.push(create(effects.release));
      }
    } catch { /* Audio may be unavailable. */ }
    return () => {
      voices.splice(0).forEach(v => v.remove());
      clips.forEach(v => v.remove());
      clips.clear();
    };
  }, [enabled, create, me]);
  const play = useCallback((key: Cue) => {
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
    if (s.pausedAt !== undefined && !returning) return;
    function once(id: string, key: Cue, token: string) {
      const stamp = [s.match, s.round, token].join(':');
      if (heard.current.get(id) === stamp) return false;
      heard.current.set(id, stamp);
      if (me === undefined && Platform.OS !== 'web' && id.startsWith('hit')) {
        const now = Date.now();
        if (now - lastImpact.current < 180 && key !== 'bonus') return false;
        lastImpact.current = now;
      }
      play(key);
      return true;
    }
    if (returning) { once('exit', 'shutter', 'return'); return; }
    if (s.phase === 'practice' && at < 900) {
      once('shutter', 'shutter', 'in');
      if (at >= 350) once('enter', 'enter', 'in');
    }
    if (s.phase === 'countdown') once('count', 'count', String(countdown(at)));
    if (s.phase === 'play') {
      if (at < 300) once('start', 'start', 'play');
      if (at >= 35000 && at < 35500) once('rush', 'rush', 'play');
      if (me === undefined && at >= roundMs - 10000 && at < roundMs) {
        const beat = Math.floor((at - roundMs + 10000) / 500);
        once('music', beat < 8 ? 'pulse' : beat < 16 ? 'lift' : 'peak', String(beat));
      }
      if (at >= 40000 && at < roundMs) once('tick', 'tick', String(Math.floor(at / 1000)));
    }
    if (s.phase === 'measure') once('measure', 'measure', 'end');
    if (results(s)) once('podium', 'podium', 'end');
    s.seats.forEach((seat, i) => {
      const d = seat.last;
      if (!d || (me !== undefined && me !== i)) return;
      const token = seat.playerId + ':' + seat.drops + ':' + d.at;
      if (me === undefined && (Platform.OS === 'web' || s.sound === 'tv') && at >= d.at && at - d.at <= 180) once('release' + i, 'release', token);
      if (at < d.hit || at - d.hit > 220) return;
      if (once('hit' + i, d.missed ? 'crash' : d.bonus ? 'bonus' : d.perfect ? 'perfect' : 'land', token)) {
        feedback?.(d.missed ? 'error' : d.perfect ? 'success' : 'select');
      }
    });
  }, [s, at, me, play, feedback, returning]);
  return play;
}
