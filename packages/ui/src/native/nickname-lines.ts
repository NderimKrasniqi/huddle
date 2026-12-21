export function nicknameLines(name: string, singleLineLimit: number): string[] {
  if (name.length <= singleLineLimit) return [name];
  const middle = name.length / 2;
  let split = -1;
  for (let i = 1; i < name.length - 1; i++) {
    if (name[i] === ' ' && Math.abs(i - middle) < Math.abs(split - middle)) split = i;
  }
  return split < 0 ? [name] : [name.slice(0, split).trimEnd(), name.slice(split + 1).trimStart()];
}
