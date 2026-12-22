import type { PhoneGameScreenProps } from '@huddle/domain';
import { practiceStatus, AvatarPortrait } from '@huddle/ui/game-kit';
import { useContext, useEffect, useRef, useState } from 'react';
import { Animated, Easing, Image, Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';

import { usePhoneClock } from './clock';
import { useSounds } from './sounds';
import { callout, countdown, heightAt, practice, rank, results, roundMs, timer, totals, type Event, type State } from './state';
import { Art, hues, ink, Label, Motion, Reduced, Reveal } from './theme';

type Props = PhoneGameScreenProps<State, Event>;

function Plunger({ width: w, falling, disabled, label, press, testID }: {
  width: number; falling: boolean; disabled: boolean; label: string; press: () => void; testID: string;
}) {
  const reduced = useContext(Reduced);
  const [v] = useState(() => new Animated.Value(0));
  const [held, setHeld] = useState(false);
  const active = falling || (held && !disabled);
  const tapped = useRef(false);
  useEffect(() => {
    const toValue = active ? 1 : 0;
    if (reduced) { v.setValue(0); return; }
    const a = Animated.timing(v, { toValue, duration: 120,
      easing: Easing.bezier(0.23, 1, 0.32, 1), useNativeDriver: true });
    a.start();
    return () => a.stop();
  }, [active, reduced, v]);
  return <View style={{ width: w * 0.78, height: w * 0.78, alignItems: 'center', justifyContent: 'center' }}>
    <Art source={require('../assets/socket.png')} w={w * 0.78} x={w * 0.39} y={w * 0.39} />
    <Pressable testID={testID} accessibilityRole="button" accessibilityState={{ disabled }}
      accessibilityLabel={disabled ? label : 'Släpp våningen'} disabled={disabled}
      onPressIn={() => { tapped.current = true; setHeld(true); press(); }}
      onPressOut={() => setHeld(false)}
      onPress={() => {
        if (!tapped.current) press();
        tapped.current = false;
      }}
      style={{ width: w * 0.67, height: w * 0.67, borderRadius: w, alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View pointerEvents="none" style={{ width: w * 0.64, height: w * 0.64, alignItems: 'center',
        justifyContent: 'center', gap: w * 0.02, opacity: disabled && !active ? 0.82 : 1,
        transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [-0.029 * w, 0.003 * w] }) },
          { scale: v.interpolate({ inputRange: [0, 1], outputRange: [1, 0.978] }) }] }}>
        <Art source={require('../assets/knob.png')} x={w * 0.32} y={w * 0.32} w={w * 0.64} />
        <Image source={require('../assets/down.png')} style={{ width: w * 0.16, height: w * 0.11 }} />
        <Label display size={w * 0.129} style={{ maxWidth: w * 0.6, textShadowColor: '#BA211C',
          textShadowOffset: { width: 0, height: w * 0.009 }, textShadowRadius: 0 }}>{label}</Label>
      </Animated.View>
    </Pressable>
  </View>;
}

function Action({ label, press, id, w, primary, ready }: {
  label: string; press?: () => void; id: string; w: number; primary?: boolean; ready?: boolean;
}) {
  return <Pressable accessibilityRole="button" testID={'tornkampen-' + id} disabled={!press}
    onPress={press} style={({ pressed }) => [styles.action, { borderRadius: w * 0.04, width: w * (ready ? 0.74 : 0.86),
      height: Math.max(44, w * 0.21), backgroundColor: primary ? ink.gold : ready ? ink.shell : ink.button,
      opacity: pressed ? 0.78 : 1, borderBottomWidth: ready ? 4 : 0, borderColor: ink.steel }]}>
    {ready && <View style={[styles.check, { width: w * 0.051, height: w * 0.027 }]} />}
    <Label color={primary ? ink.shell : ink.cream} size={w * 0.068}>{label}</Label>
  </Pressable>;
}

function Sheet({ props, i, w, resume }: { props: Props; i: number; w: number; resume: () => void }) {
  const { state: s, isHost, player, onOpenMenu, onReplay, onEndGame, onLeaveRoom } = props;
  const p = s.seats[i]!;
  const paused = s.pausedAt !== undefined;
  const final = s.phase === 'finished';
  const scores = totals(s);
  const place = rank(scores, i);
  const tied = scores.filter(v => v === scores[i]).length > 1;
  const title = place === 1 ? tied ? 'Delad etta!' : final ? 'Du vann!' : 'Du leder!'
    : (tied ? 'Delad plats ' : 'Plats ') + place;
  const next = () => props.sendEvent({ kind: 'next', playerId: player.playerId, round: s.round, match: s.match });
  const primary = paused ? resume : final ? onReplay : next;
  const waiting = isHost ? 'En spelare är offline' : 'Väntar på värden';
  return <View style={[styles.root, { width: w, paddingVertical: w * 0.05, gap: w * 0.04 }]} testID={'tornkampen-' + (paused ? 'paused' : s.phase)}>
    <Label size={w * 0.064}>{paused ? 'Tornkampen' : final ? 'Slutresultat' : 'Efter runda ' + (s.round + 1)}</Label>
    <View style={styles.center}>
      <Reveal>
        <View style={{ alignItems: 'center', gap: w * 0.038, width: w * 0.92 }}>
          <View>
            <AvatarPortrait avatarId={player.avatar} size={w * 0.36} displayName={player.nickname} />
            {!paused && place === 1 && <Art source={require('../assets/crown.png')} x={w * 0.18} y={0} w={w * 0.15} h={w * 0.12} />}
          </View>
          <Label display color={ink.gold} size={w * 0.13}>{paused ? 'Paus' : title}</Label>
          {paused ? <>
            <Label size={w * 0.053}>Släpp strax före mitten.</Label>
            <Label size={w * 0.053}>En miss kan kosta tre våningar.</Label>
          </> : <>
            <Label display size={w * 0.22}>{scores[i]} m</Label>
            <Label color={ink.muted} size={w * 0.055}>{s.rounds > 1 ? 'Rundan gav ' + p.stack.length * 3 + ' m'
              : p.perfects + (p.perfects === 1 ? ' perfekt släpp' : ' perfekta släpp')}</Label>
          </>}
        </View>
      </Reveal>
    </View>
    {isHost && primary ? <Action id={paused ? 'resume' : final ? 'again' : 'next'} w={w} primary press={primary}
      label={paused ? 'Fortsätt' : final ? 'Spela igen' : 'Nästa runda'} /> : <Label size={w * 0.055}>{waiting}</Label>}
    {final && props.onChangeGame && <Action id="change" w={w} press={props.onChangeGame} label="Byt spel" />}
    <Action id="exit" w={w} press={isHost ? onEndGame : onLeaveRoom ?? onOpenMenu}
      label={isHost ? 'Till Huddle' : 'Lämna rummet'} />
  </View>;
}

function Controller(props: Props) {
  const { state: s, player, feedback, isHost, safeAreaInsets: insets } = props;
  const screen = useWindowDimensions();
  const top = (insets?.top ?? 0) + (props.hostChromeInsetTop ?? 0);
  const bottom = (insets?.bottom ?? 0) + (props.hostChromeInsetBottom ?? 0);
  const width = screen.width - (insets?.left ?? 0) - (insets?.right ?? 0);
  const w = Math.min(458, width, (screen.height - top - bottom) / 1.77);
  const i = s.seats.findIndex(seat => seat.playerId === player.playerId);
  const p = s.seats[i];
  const at = usePhoneClock(s, i, props.clockRemainingMs);
  const play = useSounds(s, at, props.createSound, i, feedback);
  const target = { playerId: player.playerId, match: s.match, round: s.round };
  const page = [styles.root, { paddingTop: top, paddingBottom: bottom }];
  if (!p) return <View style={page}>
    <AvatarPortrait avatarId={player.avatar} onOpenMenu={props.onOpenMenu} />
    <Label size={25}>Du är med i nästa spel.</Label>
  </View>;
  if (results(s) || s.pausedAt !== undefined) return <View style={page}>
    <Reveal fill key="summary">
      <Sheet props={props} w={w} i={i} resume={() => props.sendEvent({ ...target, kind: 'resume', phase: s.phase })} />
    </Reveal>
  </View>;

  const d = p.last;
  const training = practice(s);
  const counting = s.phase === 'countdown';
  const measuring = !training && !counting && at >= roundMs;
  const metres = heightAt(p, at) * 3 + ' m';
  const falling = !!d && at < d.hit;
  const note = d && !measuring && !p.ready ? callout(d, at) : '';
  const chain = falling ? d.previousChain : d?.bonus && note ? 3 : p.chain;
  const disabled = measuring || counting || p.ready || at < (d?.ready ?? 0);
  const label = counting ? String(countdown(at)) : measuring ? 'STOPP' : p.ready ? 'REDO' : 'SLÄPP';
  const main = p.ready ? 'Du är redo' : counting ? 'Gör dig redo' : note ||
    (training ? p.drops ? 'Öva igen' : 'Öva fritt' : metres);
  const hint = p.ready ? practiceStatus(s.seats, props.players)
    : measuring ? 'Tornen mäts' : training && note ? d?.missed ? 'Följ den streckade linjen' : 'Släpp igen eller välj redo'
      : training && p.drops ? '45 s för att bygga högst' : counting || training ? 'Titta på torn ' + (i + 1) + ' på tv'
        : note ? metres + ' · ' + timer(at) : timer(at) + ' kvar';
  const press = () => {
    if (disabled) return;
    feedback?.('select');
    play('release');
    props.sendEvent({ ...target, kind: 'drop', phase: s.phase, turn: p.drops });
  };
  const ready = () => {
    feedback?.('select');
    play('ready');
    props.sendEvent({ ...target, kind: 'ready' });
  };
  const canPause = isHost && !measuring && s.phase !== 'ready';
  const menu = canPause
    ? () => props.sendEvent({ ...target, kind: 'pause', phase: s.phase }) : props.onOpenMenu;
  return <View style={page} testID="tornkampen-phone">
    <Reveal fill key="controls"><View style={{ width: w, flex: 1 }}>
      <View style={[styles.row, { height: w * 0.25, paddingHorizontal: w * 0.06, gap: w * 0.03 }]}>
        <AvatarPortrait avatarId={player.avatar} size={w * 0.18} displayName={player.nickname} />
        <View style={{ flex: 1 }}>
          <Label size={w * 0.076} align="left">{player.nickname}</Label>
          <Label size={w * 0.052} align="left" color={hues[i]}>Torn {i + 1}</Label>
        </View>
        <Pressable accessibilityRole="button" testID="tornkampen-menu" accessibilityLabel={canPause ? 'Pausa' : isHost ? 'Avsluta spelet' : 'Lämna rummet'}
          onPress={menu} style={({ pressed }) => [styles.menu, { width: w * 0.18, height: w * 0.18, opacity: pressed ? 0.7 : 1 }]}>
          {canPause
            ? [0, 1].map(j => <View key={j} style={styles.pause} />)
            : [0, 1, 2].map(j => <View key={j} style={styles.dot} />)}
        </Pressable>
      </View>
      <View style={[styles.panel, { borderTopLeftRadius: w * 0.08, borderTopRightRadius: w * 0.08, borderTopWidth: w * 0.015 }]}>
        <Image source={require('../assets/panel.jpg')} style={styles.back} resizeMode="stretch" />
        {[0, 1, 2, 3].map(j => <Image key={j} source={require('../assets/bolt.png')} style={{ position: 'absolute',
          width: w * 0.047, height: w * 0.047, [j < 2 ? 'top' : 'bottom']: w * (j < 2 ? 0.046 : 0.11),
          [j % 2 ? 'right' : 'left']: w * 0.05 }} />)}
        <View style={[styles.guide, { height: w * 0.29, borderRadius: w * 0.04, borderTopWidth: w * 0.012 }]}
          testID={training ? 'tornkampen-practice' : counting ? 'tornkampen-countdown' : p.drops ? 'tornkampen-played' : 'tornkampen-ready'}>
          <Reveal key={main}><Label display size={w * 0.093} color={!note ? ink.gold : d?.missed ? ink.salmon : d?.perfect ? ink.mint : ink.gold}
            accessibilityLiveRegion="polite">{main}</Label></Reveal>
          <Label size={w * 0.053} color={ink.paper}>{hint}</Label>
        </View>
        <Plunger width={w} falling={falling} press={press} label={label} disabled={disabled}
          testID={training ? 'tornkampen-try' : measuring ? 'tornkampen-measure' : counting ? 'tornkampen-count' : 'tornkampen-drop'} />
        <View style={{ alignItems: 'center', justifyContent: 'center', height: w * 0.235, gap: w * 0.016 }}>
          {training ? p.ready && isHost && s.phase === 'practice'
            ? <Action w={w} press={() => props.sendEvent({ ...target, kind: 'start' })} id="start" label="Starta direkt" />
            : <Action w={w} ready press={p.ready ? undefined : ready} id="confirm-ready"
              label={p.ready ? 'Redo!' : 'Jag är redo'} /> : <>
            <View style={[styles.row, { backgroundColor: ink.navy, borderRadius: w, paddingVertical: w * 0.02,
              paddingHorizontal: w * 0.032, gap: w * 0.025 }]}>
              {[0, 1, 2].map(j => <View key={j} style={{ width: w * 0.064, height: w * 0.064, borderRadius: w,
                backgroundColor: chain > j ? ink.mint : ink.steel, borderTopColor: chain > j ? '#CCF687' : ink.dark, borderTopWidth: w * 0.009 }} />)}
            </View>
            <Label color={ink.shell} size={w * 0.055}>{chain === 3 ? 'En extra våning!' : chain === 2 ? 'En perfekt till!' : 'Tre perfekta ger bonus'}</Label>
          </>}
        </View>
      </View>
      <Image source={require('../assets/slats.png')} style={{ width: w, height: w * 0.06 }} resizeMode="stretch" />
    </View></Reveal>
  </View>;
}

export function PhoneScreen(props: Props) {
  return <Motion><Controller {...props} /></Motion>;
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: ink.shell, alignItems: 'center' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center' },
  panel: { flex: 1, overflow: 'hidden', alignItems: 'center', justifyContent: 'space-evenly', backgroundColor: ink.gold, borderTopColor: '#FFF094' },
  back: { ...StyleSheet.absoluteFill, width: '100%', height: '100%' },
  guide: { width: '76%', alignItems: 'center', justifyContent: 'center', backgroundColor: ink.shell, borderColor: ink.dark },
  action: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12 },
  check: { borderLeftWidth: 3, borderBottomWidth: 3, borderColor: ink.mint, transform: [{ rotate: '-45deg' }] },
  menu: { minHeight: 44, minWidth: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    borderRadius: 88, backgroundColor: ink.button, gap: 5 },
  pause: { width: 5, height: '32%', borderRadius: 2, backgroundColor: ink.cream },
  dot: { width: 5, height: 5, borderRadius: 3, backgroundColor: ink.cream },
});
