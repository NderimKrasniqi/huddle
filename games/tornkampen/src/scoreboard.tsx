import type { GamePlayer } from '@huddle/domain';
import { AvatarPortrait, nicknameLines } from '@huddle/ui/game-kit';
import { memo } from 'react';
import { StyleSheet, View } from 'react-native';

import { base, center, deck, mix } from './motion';
import { practice, rank, results, type State } from './state';
import { Art, hues, ink, Label, Reveal } from './theme';

type Props = { state: State; players: readonly GamePlayer[] };

function playerAt({ state, players }: Props, i: number) {
  return players.find(p => p.playerId === state.seats[i]?.playerId);
}

const Score = memo(function Score({ i, n, player, text, crown, won }: {
  i: number; n: number; player?: GamePlayer; text: string; crown: boolean; won: boolean;
}) {
  const name = player?.nickname ?? 'Spelare ' + (i + 1);
  const size = n === 6 ? 64 : 74;
  const lines = nicknameLines(name, n >= 5 ? 10 : 14);
  if (lines.length === 1 && name.length > 13 && n >= 5) {
    const half = Math.ceil(name.length / 2);
    lines.splice(0, 1, name.slice(0, half), name.slice(half));
  }
  const lane = 1440 / n;
  const w = Math.min(lane - 20, Math.max(118, ...lines.map(a => a.length * 22)) + size + 8);
  return <View style={[styles.seat, { width: lane, backgroundColor: won ? ink.button : ink.navy }]}>
    {i > 0 && <View style={styles.sep} />}
    <View style={[styles.row, { width: w }]}>
      <View>
        {player && <AvatarPortrait avatarId={player.avatar} size={size} displayName={name} />}
        {crown && <Art source={require('../assets/crown.png')} x={size / 2} y={2} w={44} h={34} />}
      </View>
      <View style={{ flex: 1 }}>
        {lines.map((part, j) => <Label key={j} size={lines.length > 1 ? 26 : 36}
          style={{ lineHeight: lines.length > 1 ? 29 : 43 }}>{part}</Label>)}
        <Label size={text.endsWith(' m') ? 41 : 34} color={text === 'Redo' ? ink.mint : hues[i]}
          style={{ lineHeight: 44 }}>{text}</Label>
      </View>
    </View>
  </View>;
});

export function Scores({ state, players, values, at }: Props & { values: number[]; at: number }) {
  const best = Math.max(...values);
  const done = results(state);
  return <View style={styles.scores}>
    {values.map((v, i) => <Score key={state.seats[i]!.playerId} i={i} n={values.length} player={playerAt({ state, players }, i)}
      text={practice(state) ? state.seats[i]!.ready ? 'Redo' : 'Övar' : v + ' m'}
      crown={state.phase === 'play' && v > 12 && v === best} won={done && v === best} />)}
    <Art source={require('../assets/stripe.png')} w={1440} h={12} x={720} y={-6} />
    {!done && state.seats.map((seat, i) => {
      const chain = seat.last && at < seat.last.resolved ? seat.last.previousChain : seat.chain;
      return <View key={i} style={[styles.lane, {
        left: center(i, values.length) - 26, backgroundColor: hues[i],
      }]}>
        <Label display size={35} color={ink.low}>{i + 1}</Label>
        {state.phase === 'play' && chain === 2 && <View style={styles.streak}>
          {[0, 1, 2].map(n => <View key={n} style={[styles.pip, n < 2 && { backgroundColor: ink.gold }]} />)}
        </View>}
      </View>;
    })}
  </View>;
}

export function Ruler({ values, tops, zoom, progress, scores }: {
  values: number[]; tops: number[]; zoom: number; progress: number; scores: number[];
}) {
  const n = values.length;
  const y = mix(deck, Math.min(...tops), progress);
  const best = Math.max(...values);
  return <>
    {progress > 0 && progress < 1 && <View style={[styles.scan, { top: y }]} />}
    {values.map((v, i) => {
      const x = center(i, n);
      const line = Math.max(tops[i]!, y);
      return <View key={i} style={{ position: 'absolute', top: line, left: x, opacity: zoom }}>
        <Art source={require('../assets/ruler.png')} x={base(n) * 0.5 + 21} y={(deck - line) / 2} w={17} h={deck - line} />
        <View style={styles.measure}>
          <Label size={39} color={progress === 1 && v === best ? ink.gold : ink.cream}>{scores[i]} m</Label>
        </View>
      </View>;
    })}
  </>;
}

export function Podium({ state, players, values, tops }: Props & { values: number[]; tops: number[] }) {
  const best = Math.max(...values);
  const final = state.phase === 'finished';
  const tied = values.filter(v => v === best).length > 1;
  const name = playerAt({ state, players }, values.indexOf(best))?.nickname ?? 'Spelaren';
  const title = tied ? final ? 'Delad seger!' : 'Delad ledning!' : name + (final ? ' vinner!' : ' leder!');
  const width = Math.min(1150, title.length * 47 + 40);
  return <>
    <View style={styles.headline}>
      <Reveal>
        <View style={[styles.row, { gap: 20 }]}>
          <Art source={require('../assets/star.png')} x={-43} y={60} w={62} />
          <Label display size={88} style={[styles.winner, { width }]}>{title}</Label>
          <Art source={require('../assets/star.png')} x={width + 43} y={60} w={62} />
        </View>
      </Reveal>
    </View>
    {values.map((v, i) => <View key={i} style={{ position: 'absolute', top: tops[i]! - 84, left: center(i, values.length) - 61 }}>
      <Reveal delay={i * 43}>
        <View style={styles.pole} />
        <View style={[styles.place, { backgroundColor: v === best ? ink.gold : ink.low }]}>
          <Label size={50} color={v === best ? ink.low : ink.cream}>#{rank(values, i)}</Label>
          {v === best && <Art source={require('../assets/crown.png')} x={56} y={-19} w={66} h={51} />}
        </View>
      </Reveal>
    </View>)}
  </>;
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  sep: { position: 'absolute', left: 0, top: 24, height: 80, width: 3, backgroundColor: ink.sep },
  scores: { position: 'absolute', top: deck + 4, bottom: 0, width: 1440, flexDirection: 'row', backgroundColor: ink.low },
  seat: { alignItems: 'center', justifyContent: 'center', marginTop: 3 },
  streak: { position: 'absolute', top: -25, left: -12, flexDirection: 'row', gap: 5, padding: 5,
    borderRadius: 12, backgroundColor: ink.low },
  pip: { width: 14, height: 14, borderRadius: 7, borderWidth: 2, borderColor: ink.gold },
  lane: { position: 'absolute', top: -32, width: 52, height: 46, justifyContent: 'center',
    borderWidth: 4, borderColor: ink.low, borderRadius: 9 },
  measure: { position: 'absolute', left: -75, top: -63, width: 150, height: 55, justifyContent: 'center',
    backgroundColor: ink.low, borderRadius: 9 },
  scan: { position: 'absolute', width: 1440, height: 3, opacity: 0.6, backgroundColor: ink.cream },
  headline: { position: 'absolute', width: 1440, top: 100, alignItems: 'center' },
  winner: { lineHeight: 120, textShadowColor: ink.low, textShadowRadius: 5, textShadowOffset: { width: 0, height: 4 } },
  place: { width: 122, height: 72, justifyContent: 'center', borderRadius: 12, borderWidth: 5, borderColor: ink.navy },
  pole: { position: 'absolute', top: 64, left: 58, height: 21, width: 6, backgroundColor: ink.low },
});
