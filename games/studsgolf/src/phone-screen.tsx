import type { PhoneGameScreenProps } from '@huddle/domain';
import { AvatarPortrait, useCountdownSeconds, useOncePerKey } from '@huddle/ui/game-kit';
import { Image, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';

import { courses } from './course';
import { Dial } from './dial';
import { useSounds } from './sounds';
import { beat, complete, place, results, total, type Event, type State } from './state';
import { Enter, ink, Label, Motion, Wipe } from './theme';

type Props = PhoneGameScreenProps<State, Event>;
const colors = ['gula', 'rosa', 'blå', 'lila'];

function Button({ label, press, id, secondary }: { label: string; press: () => void; id: string; secondary?: boolean }) {
  return <Pressable testID={'studsgolf-' + id} accessibilityRole="button" onPress={press}
    style={({ pressed }) => [styles.button, secondary && styles.secondary, pressed && { transform: [{ scale: 0.96 }] }]}>
    <Label color={secondary ? ink.cream : ink.deep} size={24}>{label}</Label>
  </Pressable>;
}

function Status({ props, index, width }: { props: Props; index: number; width: number }) {
  const { state, player, feedback, isHost, sendEvent, onReplay, onReturnToRoom, onLeaveRoom } = props;
  const { round, match, phase, turn, seats } = state;
  const me = seats[index];
  const final = phase === 'finished';
  const end = results(state);
  const rank = me ? place(seats, me) : 0;
  const tied = me && seats.some(s => s !== me && total(s) === total(me));
  const ready = !!onReplay;
  const left = seats.filter(s => !s.sunk).length;
  function send(kind: 'cheer' | 'next') {
    feedback?.('select');
    sendEvent({ kind, playerId: player.playerId, round, match, turn });
  }
  let title = 'Låst!', caption = 'Titta på TV:n';
  let note = me?.power ? Math.round(me.power * 100) + ' % kraft' : 'Tiden är ute';
  if (!me) {
    title = 'Publik';
    note = 'Du är med i nästa spel';
  } else if (end) {
    title = final && rank === 1 ? tied ? 'Delad seger!' : 'Du vann!' : 'Plats ' + rank + ' av ' + seats.length;
    note = me.sunk ? me.sunk + ' slag på hålet' : state.limit + ' slag + 1 straffslag';
    caption = final ? total(me) + ' slag totalt' : 'Nästa bana är ' + courses[round + 1]!.name;
  } else if (me.sunk) {
    title = me.sunk === 1 ? 'Hole in one!' : 'I hål!';
    note = me.sunk + ' slag på ' + courses[round]!.name;
    caption = !left ? 'Alla är i mål' : left === 1 ? 'En spelare kvar' : left + ' spelare kvar';
  } else if (phase === 'roll') {
    title = 'Nu kör vi!';
    note = '';
    caption = 'Följ din ' + colors[index] + ' boll på TV:n';
  } else if (phase === 'stop') {
    title = complete(state) ? 'Hålet klart!' : me.wet ? 'Plums!' : 'Nytt läge!';
    note = '';
    caption = complete(state) ? 'Dags att räkna slagen' : 'Gör dig redo för slag ' + (turn + 1);
  } else if (me.ready && phase === 'aim') {
    caption = 'Väntar på de andra';
  }
  return <View style={styles.status} testID={'studsgolf-' + (end ? 'results' : phase === 'aim' ? 'waiting' : phase)}>
    <Enter key={title}>
      <View style={{ width: width * 0.88, alignItems: 'center', gap: width * 0.047 }}>
        <AvatarPortrait avatarId={player.avatar} size={width * 0.34} displayName={player.nickname} />
        <Label script size={width * 0.102} style={{ marginTop: width * 0.048 }}>{title}</Label>
        {!!note && <Label size={width * 0.067} color={ink.gold}>{note}</Label>}
        <Label size={width * 0.054} numberOfLines={2} color={ink.mint}>{caption}</Label>
        {end && isHost && (!final || ready) && <Button id={final ? 'again' : 'next'} label={final ? 'Spela igen' : 'Nästa hål'}
          press={() => final ? onReplay?.() : send('next')} />}
        {end && !final && !isHost && <Label numberOfLines={2} size={width * 0.05}>{props.hostNickname ?? 'Värden'} startar nästa hål</Label>}
        {me?.sunk && !end && left && !(phase === 'stop' && complete(state))
          ? <Button id="cheer" label="Heja!" press={() => send('cheer')} /> : null}
        {onReturnToRoom ? <Button secondary id="room" label="Till Huddle" press={onReturnToRoom} />
          : onLeaveRoom ? <Button secondary id="leave" label="Lämna rummet" press={onLeaveRoom} /> : null}
      </View>
    </Enter>
  </View>;
}

function Controller(props: Props) {
  const { state, player, safeAreaInsets: insets, feedback } = props;
  const { round, match, phase, seats, turn, limit } = state;
  const screen = useWindowDimensions();
  const top = (insets?.top ?? 0) + (props.hostChromeInsetTop ?? 0);
  const bottom = (insets?.bottom ?? 0) + (props.hostChromeInsetBottom ?? 0);
  const height = Math.max(484, screen.height - top - bottom);
  const width = Math.min(458, screen.width - (insets?.left ?? 0) - (insets?.right ?? 0), height / 1.94);
  const index = seats.findIndex(s => s.playerId === player.playerId);
  const seat = seats[index];
  const active = phase === 'aim' && seat && !seat.ready && !seat.sunk;
  const end = results(state);
  const seconds = useCountdownSeconds(active ? props.clockRemainingMs : undefined, active ? state.seconds : 0, beat(state));
  const play = useSounds(state, props.createSound, true);
  useOncePerKey(seat?.sunk ? [match, round, 'sink'].join(':') : undefined, () => feedback?.('success'));
  useOncePerKey(phase === 'roll' && !seat?.sunk ? beat(state) : undefined, () => feedback?.('select'));
  useOncePerKey(phase === 'stop' && seat?.wet ? beat(state) : undefined, () => feedback?.('error'));
  return <View style={styles.root} testID="studsgolf-phone">
    <Image source={require('../assets/felt.jpg')} resizeMode="stretch" style={styles.felt} />
    <ScrollView showsVerticalScrollIndicator={false} scrollEnabled={screen.height < 484 + top + bottom}
      contentContainerStyle={{ alignItems: 'center', paddingBottom: bottom }}>
      <View style={[styles.header, { paddingTop: top, height: top + Math.min(height * 0.155, width * 0.33) }]}>
        <View style={[styles.identity, { width: width * 0.89, gap: width * 0.034 }]}>
          <AvatarPortrait onOpenMenu={props.onOpenMenu} avatarId={player.avatar} displayName={player.nickname} size={width * 0.16} />
          <View style={{ flex: 1 }}>
            <Label align="left" size={width * 0.077}>{player.nickname}</Label>
            <Label align="left" color={ink.mint} size={width * 0.047}>{courses[round]!.name}</Label>
          </View>
          <Label color={ink.honey} size={width * 0.063}>{end ? 'Hål ' + (round + 1) + '/' + state.rounds
            : 'Slag ' + turn + '/' + limit}</Label>
        </View>
      </View>
      <View style={{ width, height: height - Math.min(height * 0.155, width * 0.33) }}>
        {active ? <Dial props={props} width={width} index={index} key={beat(state)} seconds={seconds} play={play} />
          : <Status props={props} index={index} width={width} />}
      </View>
    </ScrollView>
    {phase === 'stop' && complete(state) && <Wipe width={screen.width} closing />}
    <Wipe key={[match, round, end].join(':')} width={screen.width} />
  </View>;
}

export function PhoneScreen(props: Props) {
  return <Motion><Controller {...props} /></Motion>;
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: ink.felt, overflow: 'hidden' },
  felt: { ...StyleSheet.absoluteFill, width: '100%', height: '100%' },
  header: { backgroundColor: ink.pine, width: '100%', alignItems: 'center', justifyContent: 'center',
    borderBottomWidth: 2, borderBottomColor: ink.honey },
  identity: { flexDirection: 'row', alignItems: 'center' },
  status: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  button: { width: '100%', height: 62, backgroundColor: ink.gold, borderRadius: 16, borderBottomWidth: 4,
    borderColor: ink.orange, justifyContent: 'center', alignItems: 'center' },
  secondary: { backgroundColor: ink.pine, borderBottomWidth: 0 },
});
