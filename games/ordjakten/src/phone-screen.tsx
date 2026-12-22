import type { PhoneGameScreenProps } from '@huddle/domain';
import { practiceStatus, AvatarPortrait, useCountdownSeconds, useGameSounds } from '@huddle/ui/game-kit';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';

import { WordGrid } from './phone-grid';
import { phoneSounds } from './sounds';
import { hasResults, place, points, type Event, type Seat, type State } from './state';
import { Enter, ink, Label, Layer, Motion, Surf, timeLabel } from './theme';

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
  const [expanded, setExpanded] = useState(false);
  const final = phase === 'finished';
  const rank = me ? place(seats, me) : 0;
  const count = me?.unique?.length ?? 0;
  const bonus = (me?.unique ?? []).reduce((sum, w) => sum + points(w), 0);
  const size = width * 0.06;
  const avatar = <AvatarPortrait avatarId={player.avatar} size={width * 0.35} displayName={player.nickname} />;
  const heading = (title: string) => <Label size={width * 0.106}>{title}</Label>;
  if (state.paused) return <>
    <Enter style={styles.center}>
      {heading('Paus')}
      {!isHost && <Label size={size} numberOfLines={2}>{props.hostNickname ?? 'Värden'} fortsätter strax.</Label>}
    </Enter>
    {isHost && <Action id="resume" label="Fortsätt" press={() => sendEvent({ kind: 'resume', phase, match, round, playerId: player.playerId })} />}
    {isHost && phase === 'practice' && <Action id="start" label="Starta direkt"
      press={() => sendEvent({ kind: 'start', phase, match, round, playerId: player.playerId })} />}
    {props.onOpenMenu && <Action id="exit" secondary label={isHost ? 'Till Huddle' : 'Lämna rummet'} press={isHost && phase === 'practice' ? props.onCancelStart ?? props.onOpenMenu : props.onOpenMenu} />}
  </>;
  if (hasResults(state)) return <>
    <Enter style={styles.center}>
      {avatar}
      {me ? <>
        {heading(rank === 1 && final ? seats.filter(s => s.score === me.score).length > 1 ?
          'Delad seger!' : 'Du vann!' : 'Plats ' + rank + ' av ' + seats.length)}
        <Label size={width * 0.2} color={ink.sun}>{me.score} p</Label>
        <Label size={size}>{bonus
          ? count + (count === 1 ? ' unikt ord' : ' unika ord') + ' · +' + bonus + ' p i bonus'
          : 'Inga unika ord den här rundan'}</Label>
      </> : <Label size={size}>Du är med i nästa spel.</Label>}
    </Enter>
    {!!me?.words?.length && <Action id="words" secondary label={expanded ? 'Dölj mina ord' : 'Visa mina ord'}
      press={() => setExpanded(!expanded)} />}
    {expanded && <Enter style={styles.list}>
      {me?.words?.map(word => {
        const unique = me.unique?.includes(word);
        const color = unique ? ink.mint : ink.white;
        return <View style={styles.row} key={word}>
          <Label size={size} color={color} style={styles.name} align="left">{word}</Label>
          <Label size={size} color={color}>{unique ? 'Unikt · ' : 'Delat · '}{points(word) * (unique ? 2 : 1)} p</Label>
        </View>;
      })}
    </Enter>}
    {isHost && !final && <Action id="next" label="Nästa runda"
      press={() => sendEvent({ kind: 'next', playerId: player.playerId, round, match })} />}
    {!isHost && !final && <Label size={size} numberOfLines={2}>{props.hostNickname ?? 'Värden'} startar nästa runda.</Label>}
    {onReplay && <Action id="again" label="Spela igen" press={onReplay} />}
    {props.onChangeGame && <Action id="change" label="Byt spel" secondary press={props.onChangeGame} />}
    {onReturnToRoom ? <Action id="room" secondary label="Till Huddle" press={props.onEndGame ?? onReturnToRoom} />
      : onLeaveRoom && <Action id="leave" secondary label="Lämna rummet" press={onLeaveRoom} />}
  </>;
  if (!me || phase === 'practice' || phase === 'ready') return <><Enter style={styles.center}>
    {avatar}
    {heading(phase === 'practice' && me ? 'Du är redo' : 'Titta på tv:n')}
    <Label size={size}>{!me ? 'Du är med i nästa spel.' : phase === 'practice' ?
      practiceStatus(seats, props.players) : 'Brädet öppnas vid start.'}</Label>
  </Enter>
    {isHost && me && phase === 'practice' && <Action id="start" label="Starta direkt"
      press={() => sendEvent({ kind: 'start', phase, match, round, playerId: player.playerId })} />}
  </>;
  if (phase === 'bonus' || phase === 'finish') return <Enter style={styles.center}>
    {avatar}
    {heading('Slutspurt!')}
    <View style={styles.list}>
      <View style={styles.row}>
        <Label size={size}>Före bonus</Label><Label size={size}>{me.score - (phase === 'finish' ? bonus : 0)} p</Label>
      </View>
      <View style={styles.row}>
        <Label size={size} color={ink.mint}>Unika ord</Label>
        <Label size={size} color={ink.mint} testID="ordjakten-bonus">+{bonus} p</Label>
      </View>
    </View>
    <Label size={size}>Se vem som går i mål först.</Label>
  </Enter>;
  return <Enter style={styles.center}>
    <View style={styles.tv}><View style={styles.neck} /><View style={styles.foot} /></View>
    {heading('Titta på tv:n')}
    <Label size={size}>Vilka ord var du ensam om?</Label>
  </Enter>;
}

function Controller(props: Props) {
  const { player, state, safeAreaInsets: insets } = props;
  const { match, round, phase, seats, paused } = state;
  const screen = useWindowDimensions();
  const top = (insets?.top ?? 0) + (props.hostChromeInsetTop ?? 0) + 10;
  const bottom = (insets?.bottom ?? 0) + (props.hostChromeInsetBottom ?? 0) + 15;
  const height = screen.height - top - bottom;
  const width = Math.min(442, screen.width - 44 - (insets?.left ?? 0) - (insets?.right ?? 0), Math.max(252, height / 1.92));
  const me = seats.find(s => s.playerId === player.playerId);
  const grid = me && !!state.grid && !me.ready && !paused;
  const race = phase === 'race' && !paused;
  const seconds = useCountdownSeconds(race ? props.clockRemainingMs : undefined, race ? state.seconds : 0,
    [match, round, phase].join(':'));
  const play = useGameSounds(props.createSound, phoneSounds, state.sound === 'all', match);
  const send = (kind: 'pause' | 'ready') => {
    props.feedback?.('select');
    props.sendEvent({ kind, playerId: player.playerId, round, match, phase });
  };
  const practice = phase === 'practice';
  const innerHeight = Math.max(height, width * 1.92, 500);
  const recap = phase === 'tally' || phase === 'shared' || phase === 'unique';
  return (
    <View style={styles.viewport} testID="ordjakten-phone">
      <Layer source={require('../assets/deep.jpg')} />
      <ScrollView scrollEnabled={!grid || height + 1 < innerHeight} showsVerticalScrollIndicator={false}
        contentContainerStyle={{ alignItems: 'center', paddingTop: top, paddingBottom: bottom }}>
        <View style={hasResults(state) ? { width, minHeight: innerHeight } : { width, height: innerHeight }}>
          {!paused && !hasResults(state) && <View style={[styles.heading, { height: width * 0.175 }]}>
            <AvatarPortrait onOpenMenu={props.onOpenMenu} avatarId={player.avatar} displayName={player.nickname} size={width * 0.15} />
            <Label size={width * 0.072} align="left" style={styles.name}>{player.nickname}</Label>
            <Label size={width * 0.083} color={race && seconds <= 5 ? ink.red : ink.sun}>
              {practice ? 'Övning' : race || phase === 'ready' ? timeLabel(race ? seconds : state.seconds) : (me?.words?.length ?? 0) + ' ord'}
            </Label>
            {props.isHost && (practice || race || phase === 'ready') &&
              <Pressable accessibilityLabel="Pausa spelet" accessibilityRole="button" onPress={() => send('pause')}
                testID="ordjakten-pause" style={styles.pause}><View style={styles.bar} /><View style={styles.bar} /></Pressable>}
          </View>}
          {grid ? <WordGrid key={match + ':' + round + phase} props={props} width={width} me={me}
            active={practice || seconds > 0} play={play} ready={() => send('ready')} />
            : <View style={styles.sheet} key={paused ? 'pause' : recap ? 'recap' : phase === 'finish' ? 'bonus' : phase}>
              <Summary props={props} me={me} width={width} />
            </View>}
        </View>
      </ScrollView>
      <Surf state={state} height={screen.height} />
    </View>
  );
}

export function PhoneScreen(props: Props) {
  return <Motion><Controller {...props} /></Motion>;
}

const styles = StyleSheet.create({
  viewport: { flex: 1, backgroundColor: ink.navy },
  heading: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  name: { flex: 1 },
  pause: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', width: 44, height: 44,
    backgroundColor: ink.edge, borderRadius: 13, gap: 5 },
  bar: { height: 19, width: 5, borderRadius: 2, backgroundColor: ink.pale },
  sheet: { flexGrow: 1, gap: 9 },
  center: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', gap: 14 },
  tv: { width: 94, height: 68, borderRadius: 12, borderWidth: 8, borderColor: ink.sun, alignItems: 'center', marginBottom: 22 },
  neck: { top: 57, width: 8, height: 12, backgroundColor: ink.sun },
  foot: { top: 54, width: 44, height: 8, borderRadius: 4, backgroundColor: ink.sun },
  list: { width: '100%', backgroundColor: ink.hud, borderRadius: 14, padding: 14, gap: 8 },
  row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 5 },
  action: { width: '100%', height: 58, justifyContent: 'center', borderRadius: 13, backgroundColor: ink.sun,
    borderColor: ink.orange, borderBottomWidth: 4 },
  secondary: { backgroundColor: ink.blue, borderBottomWidth: 0 },
  pressed: { opacity: 0.8, transform: [{ scale: 0.97 }] },
});
