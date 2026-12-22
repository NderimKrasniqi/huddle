import type { GamePlayer } from '@huddle/domain';
import { AvatarPortrait } from '@huddle/ui/game-kit';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { points, type State } from './state';
import { Enter, ink, Label, useReduced } from './theme';
import { Tiles } from './tiles';

const lesson = [13, 14, 18];

export function Replay({ state, players, play }: {
  state: State; players: readonly GamePlayer[]; play: (key: string) => void;
}) {
  const { phase, grid, side, spotlight, paused } = state;
  const practice = phase === 'practice';
  const unique = phase === 'unique';
  const reduced = useReduced();
  const path = spotlight?.path ?? lesson;
  const [length, setLength] = useState(0);
  const [revealed, setRevealed] = useState(!unique);
  const people = players.filter(p => spotlight?.playerIds.includes(p.playerId));
  const example = practice && people[0];
  const size = Math.min(196, 820 / Math.max(1, people.length));
  const word = spotlight?.word ?? 'SOL';
  const score = points(word);
  useEffect(() => {
    if (paused || reduced) return;
    let timers: ReturnType<typeof setTimeout>[] = [];
    function trace() {
      setLength(0);
      timers = Array.from({ length: path.length }, (_, i) => setTimeout(() => {
        setLength(i + 1);
        if (!practice) play('trace' + i);
      }, practice ? 220 * (i + 1) : 160 + 135 * i));
    }
    trace();
    const loop = practice ? setInterval(trace, 220 * path.length + 1700) : undefined;
    return () => { clearInterval(loop); timers.forEach(clearTimeout); };
  }, [practice, reduced, paused, path.length, play]);
  useEffect(() => {
    if (!unique) return;
    const reveal = setTimeout(() => { setRevealed(true); play('start'); }, 1290);
    return () => clearTimeout(reveal);
  }, [unique, play]);
  const badge = (text: string) => <Enter style={styles.badge}><Label size={48} color={ink.navy}>{text}</Label></Enter>;
  return <View style={styles.stage}>
    <Tiles width={730} grid={grid!} side={side} path={reduced ? path : path.slice(0, length)} />
    {practice ? <Enter style={styles.story}>
      <Label size={60} style={styles.who}>{example ? 'Snyggt, ' + example.nickname + '!' : 'Dra mellan grannar'}</Label>
      <Label size={Math.min(90, 1220 / word.length)} color={ink.sun}>{word}</Label>
      <Label size={48} numberOfLines={2} color={ink.muted}>
        {example ? 'Nu kan du prova fler ord.' : 'Även diagonalt. Släpp\nför att skicka ordet.'}
      </Label>
      {badge('Unika ord ger dubbelt')}
    </Enter> : <View style={styles.story}>
      <View style={{ height: size }}>
        {revealed && <Enter style={styles.people}>{people.map(p =>
          <AvatarPortrait key={p.playerId} avatarId={p.avatar} size={size} displayName={p.nickname} />)}</Enter>}
      </View>
      <Label size={59} style={styles.who}>{!revealed ? 'Vem hittade ordet?' : unique ?
        'Bara ' + (people[0]?.nickname ?? 'en spelare') + ' hittade' : spotlight!.playerIds.length + ' spelare hittade'}</Label>
      <Enter><Label size={Math.min(143, 1220 / word.length)} color={ink.sun}>{word}</Label></Enter>
      <View style={{ height: 100 }}>
        {revealed && badge(unique ? score + ' × 2 = ' + score * 2 + ' p' : score + ' p var')}
      </View>
    </View>}
  </View>;
}

const styles = StyleSheet.create({
  stage: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 156, width: 1700, flex: 1 },
  story: { width: 860, alignItems: 'center', justifyContent: 'center', gap: 25 },
  people: { flexDirection: 'row' },
  who: { width: '100%' },
  badge: { borderRadius: 22, backgroundColor: ink.sun, paddingHorizontal: 35, paddingVertical: 15 },
});
