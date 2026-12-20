import type { PhoneGameScreenProps } from '@huddle/domain';
import { AvatarPortrait, useCountdownSeconds, useOncePerKey } from '@huddle/ui/game-kit';
import { ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';

import { Arrive, Motion } from './motion';
import { Button, Choices, Keypad } from './phone-controls';
import { ranking, type Event, type Option, type Seat, type State } from './state';
import { ink, Label, Prop } from './theme';

type Props = PhoneGameScreenProps<State, Event>;

export function PhoneScreen(props: Props) {
  const { player, state, safeAreaInsets: insets, clockRemainingMs, feedback } = props;
  const { phase, seats, round, match } = state;
  const { width, height } = useWindowDimensions();
  const top = (insets?.top ?? 0) + (props.hostChromeInsetTop ?? 0) + 8;
  const bottom = (insets?.bottom ?? 0) + (props.hostChromeInsetBottom ?? 0) + 8;
  const unit = Math.max(2.65, Math.min(4.5, width / 100, (height - top - bottom) / 186));
  const me = seats.find(seat => seat.playerId === player.playerId);
  const playing = phase === 'voting' && me !== undefined && me.guess === undefined;
  const seconds = useCountdownSeconds(playing ? clockRemainingMs : undefined, playing ? state.seconds : 0, match + ':' + round + phase);
  const page = [match, round, phase === 'voting' ? (me?.guess !== undefined ? 'sent' : me?.choice !== undefined ? 'guess' : 'pick')
    : phase === 'reveal' ? 'guesses' : phase].join(':');
  useOncePerKey(phase === 'result' && me?.gain === 2 ? page : undefined, () => feedback?.('success'));
  return (
    <View style={styles.screen} testID="soffpanelen-phone">
      <View pointerEvents="none" style={styles.stripes}>
        {Array.from({ length: 6 }, (_, index) => <View key={index} style={styles.stripe} />)}
      </View>
      <Motion>
        <ScrollView key={page} showsVerticalScrollIndicator={false} contentContainerStyle={[styles.scroll, {
          paddingTop: top, paddingBottom: bottom, paddingLeft: (insets?.left ?? 0) + 6 * unit,
          paddingRight: (insets?.right ?? 0) + 6 * unit,
        }]}>
          <View style={styles.identity}>
            <AvatarPortrait avatarId={player.avatar} size={15.5 * unit} displayName={player.nickname} />
            <Label size={7.4 * unit} align="left" style={styles.nickname}>{player.nickname}</Label>
            {playing && seconds <= 10 ? <Label color={ink.berry} size={6 * unit}>{seconds} s</Label> : null}
            {me ? <><Prop name="star" size={8 * unit} /><Label size={6.8 * unit}>{me.score} p</Label></> : null}
          </View>
          <Arrive style={styles.body} lift={23}>
            <Controller {...props} me={me} unit={unit} />
          </Arrive>
        </ScrollView>
      </Motion>
    </View>
  );
}

function Controller({ me, unit, state, player, feedback, sendEvent, isHost, hostNickname, onLeaveRoom, onReturnToRoom, players }: Props & {
  me?: Seat; unit: number;
}) {
  const { match, round, phase, seats, question } = state;
  const count = seats.length;
  const fields = { playerId: player.playerId, round, match };
  const submit = (event: Event) => {
    feedback?.('select');
    sendEvent(event);
  };
  const host = (kind: 'scores' | 'next' | 'replay' | 'again') => submit({ ...fields, kind, phase });
  const next = round + 1 === state.rounds ? 'Se finalen' : 'Nästa fråga';
  if (!me) {
    return (
      <View style={styles.center}>
        <Prop name="watch" size={29 * unit} />
        <Label face="title" size={12 * unit}>Kolla på tv:n!</Label>
        <Label size={6 * unit}>Du är med i nästa spel.</Label>
        {isHost && (phase === 'result' || phase === 'scores') ? (
          <Button primary id="next" label={next} icon="next" onPress={() => host('next')} />
        ) : null}
        {onReturnToRoom ? <Button id="room" label="Till Huddle" onPress={onReturnToRoom} />
          : onLeaveRoom ? <Button id="leave" label="Lämna rummet" onPress={onLeaveRoom} /> : null}
      </View>
    );
  }
  if (phase === 'intro') {
    return (
      <View style={styles.center}>
        <Prop name="watch" size={29 * unit} />
        <Label face="logo" color={ink.brand} size={11.5 * unit}>Soffpanelen</Label>
        <Label numberOfLines={3} size={7 * unit}>Välj din favorit. Gissa hur många röster det populäraste svaret får.</Label>
      </View>
    );
  }
  if (phase === 'voting' && me.guess === undefined && question) {
    const options = question.slice(1) as Option[];
    return me.choice === undefined ? (
      <Choices options={options} unit={unit} onPick={choice => submit({ ...fields, kind: 'pick', choice })} />
    ) : (
      <Keypad option={options[me.choice]!} choice={me.choice} count={count} unit={unit}
        onGuess={guess => submit({ ...fields, kind: 'guess', guess })} onChange={() => submit({ ...fields, kind: 'change' })} />
    );
  }
  if (phase === 'voting' || phase === 'guesses' || phase === 'reveal') {
    return (
      <View style={styles.center} testID="soffpanelen-watch">
        <Prop name="watch" size={29 * unit} />
        <Label face="title" size={12 * unit}>Kolla på tv:n!</Label>
        <Label size={7 * unit}>{me.guess !== undefined ? 'Du gissade ' + me.guess + ' av ' + count : 'Tiden är ute'}</Label>
      </View>
    );
  }

  const final = phase === 'finished';
  const rank = ranking(seats).find(seat => seat.playerId === player.playerId)!.rank;
  const verdict = me.guess === undefined ? 'Tiden är ute' : me.gain === 2 ? 'Helt rätt!' : me.gain === 1 ? 'Så nära!' : 'Oj då!';
  const placement = final && rank === 1 ? 'Du vann!' : 'Plats ' + rank;
  const canRepeat = players?.length === count && seats.every(seat => players.some(p => p.playerId === seat.playerId && !p.away));
  return (
    <>
      <View style={styles.center} testID={'soffpanelen-' + phase}>
        <AvatarPortrait avatarId={player.avatar} size={44 * unit} displayName={player.nickname} />
        <Label size={12 * unit} face="title">{phase === 'result' ? verdict : placement}</Label>
        <View style={styles.gain}>
          <Prop name="star" size={11 * unit} />
          <Label size={11 * unit} face="title" color={ink.berry}>{phase === 'result' ? '+' + me.gain : me.score} poäng</Label>
        </View>
        {phase === 'result' ? (
          <View>
            {me.guess !== undefined ? <Label size={6.8 * unit}>Du gissade på {me.guess}</Label> : null}
            <Label size={6.8 * unit}>{state.best ? 'Rätt svar var ' + state.best : 'Ingen röstade'}</Label>
          </View>
        ) : <Label size={6.8 * unit}>{final ? 'Efter ' + state.rounds + ' frågor' : '+' + me.gain + ' poäng den här rundan'}</Label>}
      </View>
      {final ? (
        <>
          {isHost && canRepeat ? <Button primary id="again" icon="again" label="Spela igen" onPress={() => host('again')} /> : null}
          {onReturnToRoom ? <Button primary={!canRepeat} id="room" icon="back" label="Till Huddle" onPress={onReturnToRoom} />
            : onLeaveRoom ? <Button id="leave" label="Lämna rummet" onPress={onLeaveRoom} /> : null}
        </>
      ) : isHost ? (
        <>
          <Button primary id="next" label={next} icon="next" onPress={() => host('next')} />
          {phase === 'scores' ? <Button id="replay" icon="again" label="Se svaren igen" onPress={() => host('replay')} />
            : <Button id="scores" icon="chart" label="Visa poäng" onPress={() => host('scores')} />}
        </>
      ) : <Label size={5.8 * unit} numberOfLines={2}>{hostNickname ?? 'Värden'} går vidare när ni är redo.</Label>}
    </>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: ink.wall },
  stripes: { ...StyleSheet.absoluteFill, flexDirection: 'row', justifyContent: 'space-evenly', opacity: 0.79 },
  stripe: { width: '8%', height: '100%', backgroundColor: ink.stripe },
  scroll: { flexGrow: 1, width: '100%', maxWidth: 520, alignSelf: 'center' },
  identity: { flexDirection: 'row', alignItems: 'center', gap: 7, marginBottom: 10 },
  nickname: { flex: 1 },
  body: { flexGrow: 1 },
  center: { alignItems: 'center', justifyContent: 'center', flex: 1, gap: 14, paddingVertical: 20 },
  gain: { flexDirection: 'row', gap: 9, alignItems: 'center' },
});
