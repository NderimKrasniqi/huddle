import type { GamePlayer } from '@huddle/contracts';

export function practiceStatus(
  seats: readonly { playerId: string; ready?: boolean }[],
  players?: readonly GamePlayer[],
  language: 'sv' | 'en' = 'sv',
) {
  const waiting = seats.filter(seat => !seat.ready);
  const last = waiting.length === 1 && players?.find(p => p.playerId === waiting[0]?.playerId);
  if (last) return (language === 'sv' ? 'Väntar på ' : 'Waiting for ') + last.nickname;
  const count = seats.length - waiting.length;
  return language === 'sv' ? count + ' av ' + seats.length + ' redo' : count + ' of ' + seats.length + ' ready';
}
