import type { PhoneGameScreenProps } from '@huddle/domain';
import { AvatarPortrait, useCountdownSeconds, useOncePerKey } from '@huddle/ui/game-kit';
import { useState } from 'react';
import { Animated, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';

import { Balloon } from './balloon';
import { Action, Drag, Stepper } from './controls';
import { useSounds } from './sounds';
import { checkpoint, points, ranking, signed, type Event, type Seat, type State } from './state';
import { Arrive, ink, Label, Layer, Motion, Sky, SymbolArt, useReduced, useTravel } from './theme';

type Props = PhoneGameScreenProps<State, Event>;

function Personal({ me, state, width, place }: { me: Seat; state: State; width: number; place?: number }) {
  const board = place !== undefined;
  const line = board ? 'Plats ' + place + ' av ' + state.seats.length
    : me.guess === undefined ? 'Tiden är ute' : me.delta === -10 ? 'Mitt i prick!'
      : me.delta + (me.guess < state.answer! ? ' för lågt' : ' för högt');
  return (
    <View style={styles.center} testID={'nara-' + state.phase}>
      <Label display size={width * 0.08}>{line}</Label>
      <Label display size={width * 0.17} style={styles.change}>{board ? points(me.score) : signed(me.delta!)} p</Label>
      <View style={styles.summary}>
        {board ? <Label size={width * 0.062}>{state.round + 1} frågor</Label> : (
          <>
            <Label size={width * 0.059}>{state.round === 0 ? 'Lägst poäng vinner · Rätt svar' : 'Rätt svar'}</Label>
            <Label size={width * 0.079}>{state.answer}</Label>
          </>
        )}
      </View>
    </View>
  );
}

function Controller({ props, width, height, me, seconds }: {
  props: Props; width: number; height: number; me?: Seat; seconds: number;
}) {
  const { player, feedback, isHost, sendEvent, onReturnToRoom, onLeaveRoom, state } = props;
  const { phase, match, round, seats } = state;
  const fields = { playerId: player.playerId, round, match };
  const [value, setValue] = useState(50);
  const change = (n: number) => setValue(Math.max(0, Math.min(100, Math.round(n))));
  const send = (event: Event) => {
    feedback?.('select');
    sendEvent(event);
  };
  const final = phase === 'finished';
  const board = phase === 'break' || final;
  const result = phase === 'answer' || board;
  const playing = phase === 'guess' && !!me && me.guess === undefined;
  const expired = playing && seconds === 0;
  const place = board ? ranking(seats).find(s => s.playerId === player.playerId)?.rank : undefined;
  const next = round + 1 === state.rounds ? 'Se finalen' : phase === 'answer' && checkpoint(state) ? 'Ställning' : 'Nästa fråga';
  const repeat = props.onReplay;
  const leave = onReturnToRoom ? <Action width={width} id="room" label="Till Huddle" dark={!!repeat} onPress={onReturnToRoom} />
    : onLeaveRoom ? <Action width={width} id="leave" label="Lämna rummet" dark onPress={onLeaveRoom} /> : null;
  const advance = isHost ? <Action width={width} id="next" label={next} onPress={() => send({ ...fields, kind: 'next', phase })} />
    : <View style={styles.guest}><Label numberOfLines={2} size={width * 0.053} color={ink.cream}>
        {props.hostNickname ?? 'Värden'} går vidare när ni är redo.
      </Label></View>;
  const size = Math.min(width * 0.65, height * 0.36);
  const reduced = useReduced();
  const progress = useTravel(result ? 1 : 0, 620);
  const translateY = progress.interpolate({ inputRange: [0, 1], outputRange: [0, -size * 0.3] });
  const scale = progress.interpolate({ inputRange: [0, 1], outputRange: [1, 0.63] });
  const selection = playing ? value : me?.guess;
  const drag = playing && !reduced ? (50 - value) * size * 0.00118 : 0;
  const index = seats.findIndex(s => s.playerId === player.playerId);

  if (!me) {
    return (
      <>
        <View style={styles.spectator}>
          <Label display size={40}>Kolla på tv:n!</Label>
          <Label numberOfLines={2} size={26}>Du är med i nästa spel.</Label>
        </View>
        {isHost && result && !final ? advance : null}
        {leave}
      </>
    );
  }
  return (
    <>
      <View style={[styles.balloon, { top: height * 0.026 }]}>
        <Drag active={playing && !expired} width={width} value={value} onChange={change}>
          <Animated.View style={{ transform: [{ translateY }, { scale }] }}>
            <View style={{ transform: [{ translateY: drag }] }}>
              <Balloon player={player} index={index} size={size}>
                {place === 1 ? <SymbolArt name="crown" size={size * 0.39} />
                  : <Label testID="nara-value" display size={size * (selection === 100 ? 0.286 : 0.355)}>
                      {place ?? (phase === 'intro' ? '?' : selection ?? '–')}
                    </Label>}
              </Balloon>
            </View>
          </Animated.View>
        </Drag>
      </View>
      {playing ? (
        <View style={styles.guess}>
          <Label size={width * 0.073} style={styles.unit}>{state.unit}</Label>
          <Stepper width={width} value={value} onChange={change} disabled={expired} onStep={() => feedback?.('select')} />
          <View style={{ height: height * 0.076 }} />
          <Action width={width} id="lock" label={expired ? 'Tiden är ute' : 'Lås svar'}
            onPress={expired ? undefined : () => send({ ...fields, kind: 'guess', guess: value })} />
        </View>
      ) : result ? (
        <>
          <Arrive key={phase} style={[styles.personal, { top: height * (board ? 0.395 : 0.415) }]}>
            <Personal me={me} state={state} width={width} place={place} />
          </Arrive>
          <View style={styles.actions}>
            {final ? <>
              {isHost && repeat ? <Action width={width} id="again" label="Spela igen" onPress={repeat} /> : null}
              {leave}
            </> : advance}
          </View>
        </>
      ) : phase === 'intro' ? (
        <View style={styles.intro}>
          <Label size={width * 0.065} numberOfLines={2}>Dra ballongen eller reglaget och lås ditt svar.</Label>
          <Action width={width} id="intro" dark label="Titta på tv:n" />
        </View>
      ) : (
        <View style={styles.waiting} testID="nara-locked">
          <Label display size={width * 0.08}>Titta på tv:n</Label>
          <Action width={width} dark id={selection === undefined ? 'miss' : 'locked'}
            label={selection === undefined ? 'Tiden är ute' : 'Svar låst'} />
        </View>
      )}
    </>
  );
}

function PhoneRound(props: Props) {
  const { player, state, safeAreaInsets: insets, clockRemainingMs, feedback } = props;
  const { phase, seats, round, match } = state;
  const screen = useWindowDimensions();
  const top = (insets?.top ?? 0) + (props.hostChromeInsetTop ?? 0) + 10;
  const bottom = (insets?.bottom ?? 0) + (props.hostChromeInsetBottom ?? 0) + 14;
  const available = screen.height - top - bottom;
  const width = Math.min(490, screen.width - (insets?.left ?? 0) - (insets?.right ?? 0), Math.max(280, available / 1.91));
  const height = Math.max(490, available - width * 0.15);
  const me = seats.find(seat => seat.playerId === player.playerId);
  const playing = phase === 'guess' && me && me.guess === undefined;
  const key = match + ':' + round;
  const seconds = useCountdownSeconds(playing ? clockRemainingMs : undefined, playing ? state.seconds : 0, key + phase);
  useOncePerKey(phase === 'answer' && me?.delta === -10 ? key : undefined, () => feedback?.('success'));
  useSounds(state, props.createSound, player.playerId);
  return (
    <View style={styles.screen} testID="nara-phone">
      <Sky />
      <Layer source={require('../assets/haze.png')} />
      <ScrollView scrollEnabled={!playing || height + width * 0.15 > available + 1} showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.scroll, { paddingTop: top, paddingBottom: bottom }]}>
        <View style={{ width: width * 0.87 }}>
          <View style={[styles.identity, { height: width * 0.15 }]}>
            <AvatarPortrait onOpenMenu={props.onOpenMenu} avatarId={player.avatar} size={width * 0.125} displayName={player.nickname} />
            <Label size={width * 0.071} align="left" style={styles.name} minimumFontScale={0.42}>{player.nickname}</Label>
            {playing && seconds <= 10 ? <Label size={width * 0.056}>{seconds} s</Label> : null}
            {me ? <Label size={width * 0.069}>{points(me.score)} p</Label> : null}
          </View>
          <View style={{ height }}>
            <Controller key={key} props={props} width={width} height={height} me={me} seconds={seconds} />
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

export function PhoneScreen(props: Props) {
  return <Motion><PhoneRound {...props} /></Motion>;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: ink.sky },
  scroll: { flexGrow: 1, alignItems: 'center' },
  identity: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  name: { flex: 1 },
  center: { alignItems: 'center', gap: 9 },
  change: { letterSpacing: -2 },
  summary: { backgroundColor: ink.cream, paddingHorizontal: 18, borderRadius: 16, flexDirection: 'row',
    alignItems: 'center', gap: 13, paddingVertical: 8 },
  guest: { padding: 14, minHeight: 65, justifyContent: 'center', backgroundColor: ink.deep, borderRadius: 18 },
  balloon: { position: 'absolute', alignSelf: 'center' },
  personal: { position: 'absolute', width: '100%' },
  guess: { marginTop: 'auto', width: '100%' },
  unit: { marginBottom: 15 },
  intro: { marginTop: 'auto', gap: 34 },
  waiting: { marginTop: 'auto', gap: 48 },
  actions: { marginTop: 'auto', gap: 11 },
  spectator: { flex: 1, justifyContent: 'center', gap: 14 },
});
