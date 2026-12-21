import { useEffect, useState } from 'react';

import { clamp } from './motion';
import { beat, duration, origin, roundMs, type State } from './state';

export function useClock(s: State, remaining: number | undefined) {
  const key = beat(s);
  const length = duration(s);
  const start = length - (remaining ?? length);
  const [frame, setFrame] = useState({ key, elapsed: start });
  useEffect(() => {
    if (!length) return;
    const zero = Date.now() - start;
    let last = -Infinity;
    let id = 0;
    function draw() {
      const elapsed = clamp(Date.now() - zero, 0, length);
      if (elapsed - last >= 15 || elapsed === length) {
        setFrame({ key, elapsed });
        last = elapsed;
      }
      if (elapsed < length) id = requestAnimationFrame(draw);
    }
    id = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(id);
  }, [key, length, start]);
  return origin(s) + (frame.key === key ? Math.max(start, frame.elapsed) : start);
}

export function usePhoneClock(s: State, remaining: number | undefined) {
  const key = beat(s);
  const start = origin(s) + duration(s) - (remaining ?? duration(s));
  const [frame, setFrame] = useState({ key, at: start });
  useEffect(() => {
    if (!duration(s)) return;
    const zero = Date.now() - start;
    const moments = [35000, roundMs, origin(s) + duration(s)];
    if (s.phase === 'measure') moments.push(origin(s) + 2920);
    for (const { last } of s.seats) {
      if (last) moments.push(last.hit, last.resolved, last.ready);
    }
    const timers = [...new Set(moments)].filter(ms => ms > start).map(ms =>
      setTimeout(() => setFrame({ key, at: Math.max(ms, Date.now() - zero) }), ms - start));
    return () => timers.forEach(clearTimeout);
  }, [key, s, start]);
  return frame.key === key ? Math.max(start, frame.at) : start;
}
