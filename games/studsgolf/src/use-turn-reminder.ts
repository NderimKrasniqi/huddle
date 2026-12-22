import { useEffect, useMemo, useState } from 'react';
import { beat, type State } from './state';

export function useTurnReminder(s: State) {
  const waiting = !s.practice && !s.seconds && s.phase === 'aim' && s.pausedAt === undefined && !s.seats[s.active]?.power;
  const key = waiting ? beat(s) : undefined;
  const turn = useMemo(() => key ? { key } : undefined, [key]);
  const [reminder, setReminder] = useState<typeof turn>();
  useEffect(() => {
    if (!turn) return;
    const timer = setTimeout(() => setReminder(turn), 15000);
    return () => clearTimeout(timer);
  }, [turn]);
  return !!turn && reminder === turn;
}
