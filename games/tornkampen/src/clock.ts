import { useEffect, useRef, useState } from 'react';

import { clamp } from './motion';
import { beat, countStepMs, duration, results, type State } from './state';

function useTimeline(s: State, remaining: number | undefined, seat?: number) {
  const key = beat(s);
  const length = seat === undefined && results(s) ? 1100 : duration(s);
  const start = s.offset + (s.pausedAt ?? (length - (remaining ?? length - s.resumedAt)));
  const end = s.offset + length;
  const [frame, setFrame] = useState({ key, at: start });
  const origin = useRef(0);
  const at = frame.key === key ? Math.max(start, frame.at) : start;
  const last = seat === undefined ? undefined : s.seats[seat]?.last;
  useEffect(() => {
    if (s.pausedAt !== undefined || !length) return;
    const zero = Date.now() - start;
    if (seat !== undefined) {
      const moments = [end];
      if (s.phase === 'practice') moments.push(350);
      if (s.phase === 'play') {
        for (let ms = 1000; ms < length; ms += 1000) moments.push(ms);
      }
      if (s.phase === 'countdown') moments.push(countStepMs, 2 * countStepMs);
      if (last) moments.push(last.hit, last.resolved, last.hit + 720, last.ready);
      let timer: ReturnType<typeof setTimeout>;
      function schedule(now: number) {
        const next = Math.min(...moments.filter(t => t > now && t <= end));
        if (!Number.isFinite(next)) return;
        timer = setTimeout(() => {
          const at = Math.max(next, Date.now() - zero);
          setFrame({ key, at });
          schedule(at);
        }, next - now);
      }
      schedule(start);
      return () => clearTimeout(timer);
    }
    origin.current = zero;
  }, [key, length, start, end, last, seat, s.phase, s.pausedAt]);

  // Keep only one frame in flight so the TV can service room commands between paints.
  useEffect(() => {
    if (seat !== undefined || s.pausedAt !== undefined || at >= end) return;
    const id = requestAnimationFrame(() => {
      setFrame({ key, at: clamp(Date.now() - origin.current, start, end) });
    });
    return () => cancelAnimationFrame(id);
  }, [key, frame, at, start, end, seat, s.pausedAt]);
  return at;
}

export const useClock = (s: State, remaining?: number) => useTimeline(s, remaining);
export const usePhoneClock = (s: State, seat: number, remaining?: number) => useTimeline(s, remaining, seat);
