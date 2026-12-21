export function leastRecentlyPlayed<T>(
  items: readonly T[], history: readonly string[], key: (item: T) => string,
): T[] {
  const age = new Map(history.map((id, i) => [id, i]));
  return [...items].sort((a, b) => (age.get(key(a)) ?? -1) - (age.get(key(b)) ?? -1));
}

export function questionOrder(pack: readonly (readonly [string, ...unknown[]])[], seed: number, history: readonly string[] = []) {
  const available = pack.map((_, i) => i);
  let value = seed;
  for (let i = 0; i < available.length; i++) {
    value = (Math.imul(value, 1664525) + 1013904223) >>> 0;
    const index = i + Math.floor(value / 2 ** 32 * (available.length - i));
    [available[i], available[index]] = [available[index]!, available[i]!];
  }
  return leastRecentlyPlayed(available, history, i => pack[i]![0]);
}
