import type { PhoneGameScreenProps } from '@huddle/domain';
import { AvatarPortrait, useCountdownSeconds } from '@huddle/ui/game-kit';
import { Image, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';

import { WordGrid } from './phone-grid';
import { hasResults, place, points, type Event, type Seat, type State } from './state';
import { Enter, ink, Label, Layer, Motion, timeLabel, Wave } from './theme';

type Props = PhoneGameScreenProps<State, Event>;

function Action({ label, press, secondary, id }: { label: string; press: () => void; secondary?: boolean; id: string }) {
  return (
    <Pressable onPress={press} accessibilityRole="button" testID={'ordjakten-' + id}
      style={({ pressed }) => [styles.action, secondary && styles.secondary, pressed && styles.pressed]}>
      <Label size={22} color={secondary ? ink.white : ink.dark}>{label}</Label>
    </Pressable>
  );
}

function Summary({ props, me, width }: { props: Props; me?: Seat; width: number }) {
  const { player, state, isHost, sendEvent, onReturnToRoom, onLeaveRoom, onReplay } = props;
  const { round, match, phase, seats } = state;
  const results = hasResults(state);
  const final = phase === 'finished';
  const rank = me ? place(seats, me) : 0;
  const won = rank === 1;
  const tie = me && seats.some(s => s !== me && s.score === me.score);
  const ready = !!onReplay;
  const words = me?.words ?? [];
  const longest = words.reduce((a, b) => a.length >= b.length ? a : b, '');
  const unique = me?.unique ?? [];
  const n = unique.length;
  const bonus = unique.reduce((sum, w) => sum + points(w), 0);
  const size = width * 0.063;
  const send = () => final ? onReplay?.() : sendEvent({ kind: 'next', playerId: player.playerId, round, match });
  const row = (label: string, value: string) => (
    <View key={label} style={styles.row}>
      <Label size={size} style={{ maxWidth: '78%' }}>{label}</Label>
      <Label color={ink.mint} size={size}>{value}</Label>
    </View>
  );
  return (
    <Enter style={styles.sheet} key={phase === 'finish' ? 'bonus' : phase}>
      {won && results ? <Image source={require('../assets/cup.png')} style={{ width: width * 0.26, height: width * 0.25 }} /> :
        <AvatarPortrait avatarId={player.avatar} size={width * 0.26} displayName={player.nickname} />}
      {!me ? <Label numberOfLines={2} size={size}>Du är med i nästa spel.</Label> : results ? (
        <>
          <Label size={width * 0.105} color={ink.sun}>{won && final ? tie ? 'Delad seger!' : 'Du vann!' : 'Plats ' + rank + ' av ' + seats.length}</Label>
          <Label size={size}>{me.score} poäng totalt</Label>
          <View style={styles.list}>
            {row('Tidigare', String(me.base))}
            {row(words.length + ' ord', '+' + (me.score - me.base - bonus))}
            {row('Bonus', '+' + bonus)}
          </View>
          {longest ? <View style={styles.best}>
            <Label color={ink.muted} size={size * 0.8}>Ditt längsta ord</Label>
            <Label size={size * 1.15}>{longest}</Label>
          </View> : null}
        </>
      ) : phase === 'tally' ? (
        <>
          <Label size={width * 0.1} color={ink.sun}>Tiden är ute!</Label>
          <Label size={size} numberOfLines={2}>Vilka ord var du ensam om?</Label>
        </>
      ) : (
        <>
          <Label size={width * 0.102} color={ink.sun}>{n ? n + (n === 1 ? ' unikt ord' : ' unika ord') : 'Inga unika ord'}</Label>
          <Label size={size * 0.9} numberOfLines={2}>{n ? 'Du får dubbla poäng!' : words.length ? 'Fler hittade samma ord' : 'Du hann inte hitta några ord'}</Label>
          <View style={styles.list}>
            {unique.slice(0, 5).map(word => row(word, '+' + points(word)))}
            {n > 5 ? row((n - 5) + ' till', '+' + unique.slice(5).reduce((sum, w) => sum + points(w), 0)) : null}
          </View>
          <Label size={width * 0.09} color={ink.mint} testID="ordjakten-bonus">+{bonus} poäng</Label>
        </>
      )}
      {results && isHost && (!final || ready) ?
        <Action id={final ? 'again' : 'next'} label={final ? 'Spela igen' : 'Nästa runda'} press={send} /> : null}
      {results && !final && !isHost ? <Label size={size} numberOfLines={2} color={ink.muted}>
        {props.hostNickname ?? 'Värden'} startar nästa runda.
      </Label> : null}
      {onReturnToRoom ? <Action id="room" secondary label="Till Huddle" press={onReturnToRoom} />
        : onLeaveRoom ? <Action id="leave" secondary label="Lämna rummet" press={onLeaveRoom} /> : null}
    </Enter>
  );
}

function Controller(props: Props) {
  const { player, state, safeAreaInsets: insets } = props;
  const { match, round, phase, seats } = state;
  const screen = useWindowDimensions();
  const top = (insets?.top ?? 0) + (props.hostChromeInsetTop ?? 0) + 16;
  const bottom = (insets?.bottom ?? 0) + (props.hostChromeInsetBottom ?? 0) + 15;
  const height = screen.height - top - bottom;
  const width = Math.min(442, screen.width - 38 - (insets?.left ?? 0) - (insets?.right ?? 0), Math.max(264, height / 1.91));
  const me = seats.find(s => s.playerId === player.playerId);
  const grid = me && !!state.grid;
  const seconds = useCountdownSeconds(phase === 'race' ? props.clockRemainingMs : undefined,
    phase === 'race' ? state.seconds : 0, [match, round, phase].join(':'));
  const ready = phase === 'ready';
  const innerHeight = Math.max(height, grid ? width * 1.91 : width * 1.99, 510);
  return (
    <View style={styles.viewport} testID="ordjakten-phone">
      <Layer source={require('../assets/deep.jpg')} />
      <ScrollView scrollEnabled={!grid || height + 1 < innerHeight} showsVerticalScrollIndicator={false}
        contentContainerStyle={{ alignItems: 'center', paddingTop: top, paddingBottom: bottom }}>
        <View style={{ width, minHeight: innerHeight, height: grid ? innerHeight : undefined }}>
          <View style={[styles.heading, { height: width * 0.21 }]}>
            <AvatarPortrait onOpenMenu={props.onOpenMenu} avatarId={player.avatar} displayName={player.nickname} size={width * 0.16} />
            <View style={{ flex: 1 }}>
              <Label size={width * 0.079} align="left">{player.nickname}</Label>
              <Label size={width * 0.052} color={ink.mint} align="left">
                {me ? 'Plats ' + place(seats, me) + ' av ' + seats.length : 'Publik'}
              </Label>
            </View>
            {grid ? <View style={[styles.time, { width: width * 0.36, height: width * 0.178 }]}>
              <Label size={width * 0.103} color={!ready && seconds <= 5 ? ink.red : ink.pale}>
                {timeLabel(ready ? state.seconds : seconds)}
              </Label>
            </View> : null}
          </View>
          {grid ? <WordGrid key={match + ':' + round} props={props} width={width} me={me} active={!ready && seconds > 0} />
            : <Summary props={props} me={me} width={width} />}
        </View>
      </ScrollView>
      {hasResults(state) || phase === 'finish' || ready ? <Wave key={phase} height={screen.height} closing={phase === 'finish'} /> : null}
    </View>
  );
}

export function PhoneScreen(props: Props) {
  return <Motion><Controller {...props} /></Motion>;
}

const styles = StyleSheet.create({
  viewport: { flex: 1, backgroundColor: ink.navy },
  heading: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  time: { borderRadius: 16, backgroundColor: ink.dark, alignItems: 'center', justifyContent: 'center',
    borderBottomWidth: 3, borderColor: ink.edge },
  sheet: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 11, paddingVertical: 12 },
  best: { marginVertical: 6 },
  list: { width: '100%', marginVertical: 4 },
  row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6, borderBottomWidth: 1, borderColor: ink.edge },
  action: { width: '100%', height: 58, justifyContent: 'center', borderRadius: 13, backgroundColor: ink.sun,
    borderColor: ink.orange, borderBottomWidth: 4 },
  secondary: { backgroundColor: ink.blue, borderBottomWidth: 0 },
  pressed: { transform: [{ scale: 0.97 }] },
});
