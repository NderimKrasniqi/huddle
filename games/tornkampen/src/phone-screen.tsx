import type { PhoneGameScreenProps } from '@huddle/domain';
import { AvatarPortrait } from '@huddle/ui/game-kit';
import { useContext, useEffect, useRef, useState } from 'react';
import { Animated, Easing, Image, Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';

import { usePhoneClock } from './clock';
import { useSounds } from './sounds';
import { callout, heightAt, origin, rank, results, roundMs, totals, type Event, type State } from './state';
import { Art, hues, ink, Label, Motion, Reduced } from './theme';

type Props = PhoneGameScreenProps<State, Event>;
const colors = ['Gult', 'Rosa', 'Turkost', 'Lila', 'Orange', 'Blått'];

function Plunger({ width: w, falling, disabled, label, press, id }: {
  width: number; falling: boolean; disabled: boolean; label: string; press: () => void; id: string;
}) {
  const reduced = useContext(Reduced);
  const [v] = useState(() => new Animated.Value(0));
  const [held, setHeld] = useState(false);
  const active = held || falling;
  const tapped = useRef(false);
  useEffect(() => {
    const toValue = active ? 1 : 0;
    if (reduced) { v.setValue(toValue); return; }
    const a = Animated.timing(v, { toValue, duration: active ? 100 : 120,
      easing: Easing.bezier(0.23, 1, 0.32, 1), useNativeDriver: true });
    a.start();
    return () => a.stop();
  }, [active, reduced, v]);
  const dropping = id === 'drop';
  return <View style={{ width: w * 0.87, height: w * 0.91, alignItems: 'center', justifyContent: 'center' }}>
    <Art source={require('../assets/socket.png')} w={w * 0.87} h={w * 0.91} x={w * 0.435} y={w * 0.455} />
    <Pressable testID={'tornkampen-' + id} accessibilityRole="button"
      accessibilityLabel={dropping ? 'Släpp våningen' : label} disabled={disabled}
      onPressIn={() => {
        tapped.current = dropping;
        setHeld(true);
        if (dropping) press();
      }}
      onPressOut={() => setHeld(false)}
      onPress={() => {
        if (!tapped.current) press();
        tapped.current = false;
      }}
      style={{ width: w * 0.75, height: w * 0.75, borderRadius: w, alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View pointerEvents="none" style={{ width: w * 0.73, height: w * 0.73, alignItems: 'center',
        justifyContent: 'center', gap: w * 0.02, opacity: disabled && !dropping ? 0.74 : 1,
        transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [-0.052 * w, -0.015 * w] }) },
          { scale: v.interpolate({ inputRange: [0, 1], outputRange: [1, 0.97] }) }] }}>
        <Art source={require('../assets/knob.png')} x={w * 0.365} y={w * 0.365} w={w * 0.73} />
        <Image source={require('../assets/down.png')} style={{ width: w * 0.228, height: w * 0.163 }} />
        <Label display size={w * 0.12} style={{ maxWidth: w * 0.62, textShadowColor: '#BA211C',
          textShadowOffset: { width: 0, height: w * 0.009 }, textShadowRadius: 0 }}>{label}</Label>
      </Animated.View>
    </Pressable>
  </View>;
}

function Controller(props: Props) {
  const { state: s, player, feedback, isHost, safeAreaInsets: insets, onReturnToRoom, onLeaveRoom } = props;
  const screen = useWindowDimensions();
  const top = (insets?.top ?? 0) + (props.hostChromeInsetTop ?? 0);
  const bottom = (insets?.bottom ?? 0) + (props.hostChromeInsetBottom ?? 0);
  const final = s.phase === 'finished';
  const end = results(s);
  const exit = final ? onReturnToRoom ?? onLeaveRoom : undefined;
  const width = screen.width - (insets?.left ?? 0) - (insets?.right ?? 0);
  const height = screen.height - top - bottom - (exit ? 52 : 0);
  const w = Math.min(458, width, height / 1.78);
  const i = s.seats.findIndex(seat => seat.playerId === player.playerId);
  const p = s.seats[i];
  const at = usePhoneClock(s, props.clockRemainingMs);
  const play = useSounds(s, at, props.createSound, i, feedback);
  if (!p) return <View style={[styles.root, { justifyContent: 'center', gap: 18 }]}>
    <AvatarPortrait avatarId={player.avatar} onOpenMenu={props.onOpenMenu} />
    <Label size={25}>Du är med i nästa spel.</Label>
    {exit && <Pressable onPress={exit} accessibilityRole="button"><Label size={22}>{isHost ? 'Till Huddle' : 'Lämna rummet'}</Label></Pressable>}
  </View>;
  const d = p.last;
  const measuring = !end && at >= roundMs;
  const hidden = measuring && (s.phase !== 'measure' || at - origin(s) < 2920);
  const scores = end ? totals(s) : s.seats.map(seat => heightAt(seat, at) * 3);
  const place = rank(scores, i);
  const tie = scores.filter(v => v === scores[i]).length > 1;
  const floors = heightAt(p, at);
  const falling = !!d && at < d.hit;
  const note = d ? callout(d, at) : '';
  const chain = measuring || end ? 0 : d && at < d.hit ? d.previousChain : d?.bonus && note ? 3 : p.chain;
  const away = final && props.players?.some(seat => seat.away);
  const wait = end && (!isHost || (final && !props.onReplay));
  const disabled = end ? !!wait : measuring || at < (d?.ready ?? 0);
  const label = wait ? 'VÄNTA' : final ? 'IGEN' : end ? 'NÄSTA' : measuring ? 'MÄTER' : 'SLÄPP';
  const id = end ? final ? 'again' : 'next' : measuring ? 'measure' : 'drop';
  const hint = end ? !final ? 'Rundan klar' : place !== 1 ? 'Bra kämpat!' : tie ? 'Delad seger!' : 'Du vann!'
    : measuring ? 'Höjdmätning' : note || (falling ? 'På väg ner…' : at >= 35000 ? 'Slutspurt!' : 'Titta på TV:n');
  const rankText = place === 1 ? tie ? 'Delad etta' : final ? 'Vinnare' : 'Leder' : 'Plats ' + place + ' av ' + scores.length;
  const lane = 'Torn ' + (i + 1) + ' · ' + (hidden || !p.drops ? colors[i] : place + '/' + scores.length);
  const streak = wait ? away ? 'En spelare är offline' : isHost ? 'Byt spel i Huddle' : 'Väntar på värden' : final ? 'Slutresultat'
    : end ? 'Runda ' + (s.round + 1) + ' av ' + s.rounds : measuring ? 'Se resultatet på TV:n'
      : chain === 2 ? 'En till ger bonus' : '3 perfekta ger bonus';
  const press = () => {
    if (disabled) return;
    feedback?.('select');
    const fields = { playerId: player.playerId, match: s.match, round: s.round };
    if (final) props.onReplay?.();
    else if (end) props.sendEvent({ ...fields, kind: 'next' });
    else {
      play('release');
      props.sendEvent({ ...fields, kind: 'drop', turn: p.drops });
    }
  };
  return <View style={[styles.root, { paddingTop: top, paddingBottom: bottom }]} testID="tornkampen-phone">
    <View style={{ width: w, flex: 1 }}>
      <View style={[styles.row, { height: w * 0.29, paddingHorizontal: w * 0.05, gap: w * 0.033 }]}>
        <AvatarPortrait onOpenMenu={props.onOpenMenu} avatarId={player.avatar} size={w * 0.16} displayName={player.nickname} />
        <View style={{ flex: 1 }}>
          <Label display size={w * 0.086} align="left">{player.nickname}</Label>
          <Label size={w * 0.048} align="left" color={ink.muted}>{end ? rankText : lane}</Label>
        </View>
        <View>
          <Label display color={hues[i]} size={w * 0.086} align="right">{hidden ? '–' : scores[i]} m</Label>
          <Label size={w * 0.048} color={ink.muted} align="right">
            {hidden ? 'Runda ' + (s.round + 1) : end && s.rounds > 1 ? 'Totalt' : floors + (floors === 1 ? ' våning' : ' våningar')}
          </Label>
        </View>
      </View>
      <Image source={require('../assets/slats.png')} style={{ width: w, height: w * 0.047 }} resizeMode="stretch" />
      <View style={[styles.panel, { borderTopWidth: w * 0.013, borderBottomWidth: w * 0.013 }]}>
        <Image source={require('../assets/panel.jpg')} style={styles.back} resizeMode="stretch" />
        {[0, 1, 2, 3].map(j => <Image key={j} source={require('../assets/bolt.png')} style={{ position: 'absolute',
          width: w * 0.049, height: w * 0.049, [j < 2 ? 'top' : 'bottom']: w * 0.035, [j % 2 ? 'right' : 'left']: w * 0.035 }} />)}
        <View style={[styles.guide, { height: w * 0.17, borderRadius: w * 0.04, borderWidth: w * 0.011 }]}
          testID={p.drops ? 'tornkampen-played' : 'tornkampen-ready'}>
          <Label display size={w * 0.067} color={!end && !measuring && note ? d?.missed ? ink.salmon : d?.perfect ? ink.mint : ink.cream : ink.cream}
            accessibilityLiveRegion="polite">{hint}</Label>
        </View>
        <Plunger key={id} width={w} falling={falling} press={press} id={id} label={label} disabled={disabled} />
        <View style={{ alignItems: 'center', gap: w * 0.02 }}>
          <View style={[styles.row, { backgroundColor: ink.navy, borderRadius: w, paddingVertical: w * 0.019,
            paddingHorizontal: w * 0.028, gap: w * 0.02 }]}>
            {[0, 1, 2].map(j => <View key={j} style={{ width: w * 0.057, height: w * 0.057, borderRadius: w,
              backgroundColor: chain > j ? ink.mint : ink.steel, borderTopColor: chain > j ? '#CCF687' : ink.dark, borderTopWidth: w * 0.007 }} />)}
          </View>
          <Label color={ink.navy} size={w * 0.053}>{streak}</Label>
        </View>
      </View>
      <Image source={require('../assets/slats.png')} style={{ width: w, height: w * 0.047 }} resizeMode="stretch" />
    </View>
    {exit && <Pressable testID="tornkampen-exit" accessibilityRole="button" onPress={exit}
      style={({ pressed }) => ({ height: 52, justifyContent: 'center', width: w, opacity: pressed ? 0.65 : 1 })}>
      <Label size={20}>{onReturnToRoom ? 'Till Huddle' : 'Lämna rummet'}</Label>
    </Pressable>}
  </View>;
}

export function PhoneScreen(props: Props) {
  return <Motion><Controller {...props} /></Motion>;
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: ink.navy, alignItems: 'center' },
  row: { flexDirection: 'row', alignItems: 'center' },
  panel: { flex: 1, alignItems: 'center', justifyContent: 'space-evenly', backgroundColor: ink.gold,
    borderTopColor: '#FFF094', borderBottomColor: '#CA671F' },
  back: { ...StyleSheet.absoluteFill, width: '100%', height: '100%' },
  guide: { width: '76%', alignItems: 'center', justifyContent: 'center', backgroundColor: '#142339', borderColor: '#47556A' },
});
