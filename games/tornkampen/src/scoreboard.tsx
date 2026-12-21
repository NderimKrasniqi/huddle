import type { GamePlayer } from '@huddle/domain';
import { AvatarPortrait, nicknameLines } from '@huddle/ui/game-kit';
import { memo, useContext, useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';

import { center } from './motion';
import { rank, totals, type State } from './state';
import { Art, hues, ink, Label, Reduced, Reveal } from './theme';

type Props = { state: State; players: readonly GamePlayer[] };

function playerAt({ state, players }: Props, i: number) {
  return players.find(p => p.playerId === state.seats[i]?.playerId);
}

export function winner(props: Props, scores: number[]) {
  const best = Math.max(...scores);
  if (scores.filter(v => v === best).length > 1) return 'Delad seger!';
  return (playerAt(props, scores.indexOf(best))?.nickname ?? 'Spelaren') + ' vinner!';
}

const Score = memo(function Score({ i, n, player, metres, crown }: {
  i: number; n: number; player?: GamePlayer; metres: number; crown: boolean;
}) {
  const name = player?.nickname ?? 'Spelare ' + (i + 1);
  const size = n >= 5 ? 70 : 84;
  const lines = nicknameLines(name, n >= 5 ? 10 : 14);
  if (lines.length === 1 && name.length > 13 && n >= 5) {
    const half = Math.ceil(name.length / 2);
    lines.splice(0, 1, name.slice(0, half), name.slice(half));
  }
  const lane = 1440 / n;
  const w = Math.min(lane - 18, Math.max(204, size + 22 + Math.max(...lines.map(a => a.length)) * 21));
  return <View style={{ width: lane, alignItems: 'center', justifyContent: 'center' }}>
    {i > 0 && <View style={styles.sep} />}
    {crown && <View style={{ position: 'absolute', top: 0, width: lane * 0.6, height: 7, backgroundColor: hues[i] }} />}
    <View style={[styles.row, { width: w, gap: 12 }]}>
      <View>
        {player && <AvatarPortrait avatarId={player.avatar} size={size} displayName={name} />}
        {crown && <Art source={require('../assets/crown.png')} x={size / 2 - 3} y={5} w={56} h={45} />}
      </View>
      <View style={{ flex: 1 }}>
        {lines.map((part, j) => <Label key={j} align="left" size={lines.length > 1 ? 27 : n >= 5 ? 34 : 39}
          style={{ lineHeight: lines.length > 1 ? 30 : 45 }}>{part}</Label>)}
        <Label align="left" size={n >= 5 ? 39 : 43} color={hues[i]} style={{ lineHeight: 47 }}>{metres} m</Label>
      </View>
    </View>
  </View>;
});

export function Scores({ state, players, values, measuring, done }: Props & {
  values: number[]; measuring: boolean; done: boolean;
}) {
  const best = Math.max(...values);
  const showLeader = done || (!measuring && values.filter(v => v === best).length === 1);
  return <View style={styles.scores}>
    <Art source={require('../assets/stripe.png')} w={1440} h={12} x={720} y={-6} />
    {values.map((v, i) => <Score key={i} i={i} n={values.length} player={playerAt({ state, players }, i)}
      metres={v} crown={showLeader && v === best} />)}
  </View>;
}

export function Ruler({ props, values, m, scale }: {
  props: Props; values: number[]; m: number; scale: number;
}) {
  const best = Math.max(...values);
  const y = 646 - m * scale / 3;
  return <>
    <Art source={require('../assets/ruler.png')} x={16} y={381} w={32} h={570} />
    <Art source={require('../assets/ruler.png')} x={1424} y={381} w={32} h={570} angle={Math.PI} />
    {m < best && <>
      <Art source={require('../assets/scan.png')} x={720} y={y} w={1380} h={4} />
      <View style={[styles.mark, { right: 46, width: 188, top: 17, backgroundColor: ink.gold }]}>
        <Label color={ink.navy} size={42}>{m} m</Label>
      </View>
    </>}
    {values.map((v, i) => {
      const color = v === best ? ink.gold : ink.cream;
      return v <= m && <View key={i} style={[styles.mark, { top: 568 - v * scale / 3,
        left: center(i, values.length) - 81, backgroundColor: color }]}>
        <View style={{ position: 'absolute', bottom: -11, width: 20, height: 20, backgroundColor: color,
          transform: [{ rotate: '45deg' }] }} />
        <Label size={44} color={ink.navy}>{v} m</Label>
        {v === best && <Art source={require('../assets/crown.png')} x={77} y={-32} w={94} h={75} />}
      </View>;
    })}
    {m >= best && <View style={styles.winner}><Reveal><Label size={60} display color={ink.gold}
      style={{ maxWidth: 790 }}>{winner(props, values)}</Label></Reveal></View>}
  </>;
}

function Confetti() {
  const [v] = useState(() => new Animated.Value(0));
  const reduced = useContext(Reduced);
  useEffect(() => {
    if (reduced) return;
    const a = Animated.loop(Animated.timing(v, { toValue: 1, duration: 8500, easing: Easing.linear, useNativeDriver: true,
      isInteraction: false }));
    a.start();
    return () => a.stop();
  }, [reduced, v]);
  if (reduced) return null;
  return <View style={{ position: 'absolute', top: 18, bottom: 18, width: 1440, overflow: 'hidden' }}>
    {[0, 1, 2].map(j => <Animated.View key={j} style={{ position: 'absolute', transform: [
      { translateY: Animated.multiply(v, (1 + j) * 820) },
      { translateX: v.interpolate({ inputRange: [0, 0.5, 1], outputRange: [-9, 9, -9] }) },
    ] }}>
      {Array.from({ length: 16 * (2 + j) }, (_, k) => <View key={k} style={{ position: 'absolute',
        top: k * 51.25 - (1 + j) * 820 + j * 13, left: (k % 2 ? 1340 : 76) + 60 * Math.sin(k % 16 * 77 + j * 12),
        width: 11, height: 22, borderRadius: 2, backgroundColor: hues[(k % 16 + j) % 6],
        transform: [{ rotate: k % 16 * 34 + 'deg' }] }} />)}
    </Animated.View>)}
  </View>;
}

function Champion({ player, x }: { player: GamePlayer; x: number }) {
  const reduced = useContext(Reduced);
  const [offset] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (reduced) { offset.setValue(0); return; }
    const move = (toValue: number) => Animated.timing(offset, {
      toValue, duration: 1047, easing: Easing.inOut(Easing.sin), useNativeDriver: true, isInteraction: false,
    });
    offset.setValue(-6);
    const animation = Animated.loop(Animated.sequence([move(6), move(-6)]));
    animation.start();
    return () => animation.stop();
  }, [offset, reduced]);
  return <>
    <View style={[styles.shadow, { left: x - 130 }]} />
    <Animated.View style={{ position: 'absolute', left: x - 139, top: 305, transform: [{ translateY: offset }] }}>
      <AvatarPortrait avatarId={player.avatar} displayName={player.nickname} size={278} />
      <Art source={require('../assets/crown.png')} w={205} h={165} x={115} y={-16} />
    </Animated.View>
    <Art source={require('../assets/cup.png')} w={236} h={189} x={x + 104} y={545} />
  </>;
}

export function Podium(props: Props) {
  const { state: s } = props;
  const scores = totals(s);
  const order = scores.map((_, i) => i).sort((a, b) => scores[b]! - scores[a]!);
  const single = s.rounds === 1;
  const done = s.phase === 'finished';
  const first = order[0]!;
  const hero = done && scores[first] !== scores[order[1]!] ? playerAt(props, first) : undefined;
  const cx = single ? 306 : 276;
  const h = Math.min(107, 522 / scores.length);
  const width = single ? 697 : 787;
  return <>
    <Art source={require('../assets/finale.jpg')} w={1440} h={810} x={720} y={405} />
    <Confetti />
    <View style={styles.headline}><Reveal>
      <Label display size={89} color={ink.gold} style={{ maxWidth: 1130 }}>
        {done ? winner(props, scores) : 'Efter runda ' + (s.round + 1)}
      </Label>
    </Reveal></View>
    {hero ? <Champion player={hero} x={cx} />
      : <Art source={require('../assets/cup.png')} w={471} h={378} x={cx} y={418} />}
    <View style={{ position: 'absolute', top: 612, width: cx * 2 }}>
      <Label size={hero ? 64 : 47} display>{hero ? scores[first] + ' m' : done ? 'Delad etta' : 'Totalt'}</Label>
    </View>
    <View style={{ position: 'absolute', top: 459 - scores.length * h / 2, left: single ? 552 : 499, width }}>
      {!single && <View style={[styles.row, { position: 'absolute', top: -46, right: 24 }]}>
        <Label size={32} style={{ width: 153 }} align="right">Rundan</Label>
        <Label size={32} color={ink.gold} style={{ width: 182 }} align="right">Totalt</Label>
      </View>}
      {order.map((i, k) => {
        const r = rank(scores, i);
        const player = playerAt(props, i);
        return <Reveal key={i} delay={k * 52}>
          <View style={[styles.result, { backgroundColor: r === 1 ? ink.gold : ink.cream, height: h - 10 }]}>
            <View style={styles.badge}><Label size={39}>{r}</Label></View>
            {player && <AvatarPortrait avatarId={player.avatar} size={64} displayName={player.nickname} />}
            <Label display align="left" color={ink.navy} size={44} style={{ flex: 1 }}>{player?.nickname}</Label>
            {!single && <Label color={ink.steel} align="right" size={36} style={{ width: 140 }}>+{s.seats[i]!.stack.length * 3} m</Label>}
            <Label display color={ink.navy} align="right" size={46} style={{ width: 168 }}>{scores[i]} m</Label>
          </View>
        </Reveal>;
      })}
    </View>
  </>;
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  scores: { position: 'absolute', top: 676, height: 134, width: 1440, backgroundColor: ink.navy, flexDirection: 'row' },
  sep: { position: 'absolute', height: 81, width: 3, backgroundColor: ink.steel, left: 0 },
  mark: { position: 'absolute', width: 162, height: 63, alignItems: 'center', justifyContent: 'center',
    borderColor: ink.navy, borderWidth: 4, borderRadius: 12 },
  winner: { position: 'absolute', top: 0, width: 1440, height: 96, alignItems: 'center', justifyContent: 'center' },
  shadow: { position: 'absolute', top: 573, width: 260, height: 34, borderRadius: 100, backgroundColor: ink.dark, opacity: 0.4 },
  headline: { position: 'absolute', top: 22, height: 126, width: 1440, justifyContent: 'center', alignItems: 'center' },
  result: { flexDirection: 'row', alignItems: 'center', paddingLeft: 13, paddingRight: 24, gap: 14, marginBottom: 10, borderRadius: 13 },
  badge: { width: 58, height: 58, backgroundColor: ink.navy, borderRadius: 8, justifyContent: 'center' },
});
