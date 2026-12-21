import type { GamePlayer } from '@huddle/domain';
import { AvatarPortrait } from '@huddle/ui/game-kit';
import { Animated, Image, StyleSheet, View } from 'react-native';

import { laneColor } from './boat';
import { place, type State } from './state';
import { Enter, ink, Label, useLoop } from './theme';

function Confetti({ index }: { index: number }) {
  const fall = useLoop(3050 + index % 4 * 600);
  const x = (index * 127) % 1920;
  const start = -(index * 433 % 920);
  const translateY = fall.interpolate({ inputRange: [0, 1], outputRange: [start - 30, start + 1760] });
  const rotate = fall.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '670deg'] });
  return <Animated.View style={[styles.paper, { left: x, backgroundColor: laneColor(index % 10), transform: [{ translateY }, { rotate }] }]} />;
}

export function Podium({ state, players }: { state: State; players: readonly GamePlayer[] }) {
  const sorted = state.seats.map((s, i) => ({
    ...s, player: players.find(p => p.playerId === s.playerId), color: laneColor(i), rank: place(state.seats, s),
  })).sort((a, b) => b.score - a.score);
  const winner = sorted[0]!;
  const title = state.phase === 'podium' ? 'Efter runda ' + (state.round + 1)
    : sorted[1]?.rank === 1 ? 'Delad seger!' : (winner.player?.nickname ?? 'Spelaren') + ' vinner!';
  const rest = sorted.slice(3);
  const steps = sorted.length === 2 ? [1, 0] : [1, 0, 2];
  return (
    <>
      {Array.from({ length: 42 }, (_, i) => <Confetti key={i} index={i} />)}
      <View style={styles.title}>
        <Label size={110} color={ink.pale} style={styles.titleText}>{title}</Label>
      </View>
      <View style={[styles.top, !rest.length && { bottom: 109 }]}>
        {steps.map(index => {
          const s = sorted[index]!;
          const { player } = s;
          const first = s.rank === 1;
          return (
            <Enter key={s.playerId} distance={480} delay={(2 - index) * 90} style={styles.block}>
              {first ? <Image source={require('../assets/crown.png')} style={styles.crown} fadeDuration={0} /> : null}
              {player ? <AvatarPortrait avatarId={player.avatar} displayName={player.nickname} style={{ marginBottom: -23 }} size={first ? 233 : 200} /> : null}
              <View style={[styles.step, { height: first ? 244 : s.rank === 2 ? 197 : 169,
                backgroundColor: first ? ink.sun : ink.blue, borderColor: first ? ink.pale : s.rank === 2 ? ink.muted : ink.red }]}>
                <Label size={37} color={first ? ink.navy : ink.white} style={styles.index}>{s.rank}</Label>
                <Label size={47} color={first ? ink.navy : ink.white} style={styles.name}>{player?.nickname ?? '–'}</Label>
                <Label size={70} color={first ? ink.navy : ink.white}>{s.score}</Label>
              </View>
            </Enter>
          );
        })}
      </View>
      {rest.length ? (
        <View style={styles.rest}>
          {rest.map(({ playerId, player, rank, score, color }, i) => (
            <Enter key={playerId} style={styles.runner} delay={i * 45}>
              <Label size={36} style={styles.rank} color={ink.muted}>{rank}</Label>
              {player ? <AvatarPortrait avatarId={player.avatar} displayName={player.nickname} size={130} /> : null}
              <Label style={styles.other} size={42}>{player?.nickname ?? '–'}</Label>
              <Label color={color} size={55}>{score}</Label>
            </Enter>
          ))}
        </View>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  paper: { position: 'absolute', top: 0, width: 11, height: 23 },
  title: { position: 'absolute', top: 18, height: 146, width: 1710, justifyContent: 'center' },
  titleText: { transform: [{ skewX: '-10deg' }], textShadowColor: ink.navy, textShadowOffset: { width: 2, height: 8 }, textShadowRadius: 2 },
  top: { position: 'absolute', bottom: 316, flexDirection: 'row', gap: 20, alignItems: 'flex-end' },
  block: { alignItems: 'center', width: 390 },
  crown: { position: 'absolute', top: -53, width: 92, height: 65, transform: [{ rotate: '-9deg' }] },
  step: { width: '100%', justifyContent: 'center', alignItems: 'center', borderTopWidth: 10,
    borderTopLeftRadius: 28, borderTopRightRadius: 28 },
  index: { position: 'absolute', left: 13, top: 9 },
  name: { width: 289 },
  rest: { position: 'absolute', bottom: 0, height: 316, width: 1920, alignItems: 'center', flexDirection: 'row',
    justifyContent: 'center', borderTopWidth: 7, borderColor: ink.dark, backgroundColor: ink.hud },
  runner: { width: 255, alignItems: 'center' },
  other: { width: 249 },
  rank: { position: 'absolute', top: 4, left: 0 },
});
