import type { PhoneGameScreenProps } from '@huddle/domain';
import { useContext, useEffect, useRef, useState } from 'react';
import { Animated, Image, Platform, Pressable, StyleSheet, View, type GestureResponderEvent } from 'react-native';

import { bearing, clamp, courses, holeIndex } from './course';
import { starAim } from './physics';
import { stamp, type Event, type State } from './state';
import { Art, balls, ink, Label, Reduced, regions } from './theme';
import { useTurnReminder } from './use-turn-reminder';

type Props = PhoneGameScreenProps<State, Event>;
type Aim = { angle: number; power: number; snap: boolean; tap?: boolean };
const angleOf = (a: number) => Math.round(360 - a * 180 / Math.PI) % 360;

function Chevron({ i, scale }: { i: number; scale: number }) {
  const reduced = useContext(Reduced);
  const [v] = useState(() => new Animated.Value(1));
  useEffect(() => {
    if (reduced) return;
    const a = Animated.loop(Animated.sequence([
      Animated.timing(v, { toValue: 0.4, duration: 785, useNativeDriver: true }),
      Animated.timing(v, { toValue: 1, duration: 785, useNativeDriver: true }),
    ]));
    const timer = setTimeout(() => a.start(), i * 255);
    return () => { clearTimeout(timer); a.stop(); };
  }, [reduced, i, v]);
  return <Animated.Image source={require('../assets/chevron.png')} style={{ position: 'absolute',
    left: scale * (209 - i * 35), top: 350 * scale, width: 32 * scale, height: 50 * scale, opacity: v }} />;
}

function ChargeArc({ unit, power }: { unit: number; power: number }) {
  const r = 267 * unit;
  return <>{[0, 1].map(side => {
    const sweep = clamp(2 * power - side, 0, 1);
    if (!sweep) return null;
    return <View key={side} style={{ position: 'absolute', top: 108 * unit, left: (side ? 108 : 375) * unit,
      height: 2 * r, width: r, overflow: 'hidden' }}>
      <View style={{ width: 2 * r, height: 2 * r, left: side ? 0 : -r,
        transform: [{ rotate: (sweep - side) * 180 + 'deg' }] }}>
        <View style={{ width: r, height: 2 * r, overflow: 'hidden' }}>
          <View style={{ width: 2 * r, height: 2 * r, borderRadius: r, borderWidth: unit * 14,
            borderColor: power > 0.94 ? ink.orange : ink.gold }} />
        </View>
      </View>
    </View>;
  })}</>;
}

function Face({ aim, width, index, world }: { aim: Aim; width: number; index: number; world: 0 | 1 | 2 }) {
  const { power, angle } = aim;
  const u = width / 750;
  const pull = power * 188;
  const diameter = power ? (105 - power * 9) * 8 / 3 : 312;
  return <View style={StyleSheet.absoluteFill} pointerEvents="none">
    <Art source={regions[world].dial} x={width / 2} y={width / 2} w={width} />
    <ChargeArc unit={u} power={power} />
    {power > 0 && <View style={{ position: 'absolute', left: 333 * u, top: 333 * u, width: 84 * u, height: 84 * u,
      borderRadius: 42 * u, backgroundColor: ink.pine, borderWidth: 8 * u, borderColor: ink.gold }} />}
    <View style={[StyleSheet.absoluteFill, { transform: [{ rotate: angle + 'rad' }] }]}>
      {power ? [-1, 1].map(side => <View key={side} style={{ position: 'absolute', width: u * Math.hypot(pull, 32),
        height: 21 * u, borderRadius: 12 * u, borderColor: ink.clay, borderWidth: 4 * u, backgroundColor: ink.honey,
        left: (375 - (pull + Math.hypot(pull, 32)) / 2) * u, top: (365 + side * 16) * u,
        transform: [{ rotate: side * Math.atan2(32, pull) + 'rad' }] }} />)
        : [0, 1, 2].map(i => <Chevron key={i} i={i} scale={u} />)}
      {pull > 65 && <View style={{ position: 'absolute', left: 361 * u, top: 361 * u, width: 28 * u,
        height: 28 * u, borderRadius: 14 * u, backgroundColor: ink.cream }} />}
      <Art source={require('../assets/needle.png')} x={565 * u} y={375 * u} w={380 * u} h={80 * u} />
    </View>
    <Art source={balls[index]} x={(375 - pull * Math.cos(angle)) * u} y={(375 - pull * Math.sin(angle)) * u} w={diameter * u} />
  </View>;
}

export function Button({ label, press, id, width, dark, compact, children }: {
  label: string; press: () => void; id: string; width: number; dark?: string; compact?: boolean;
  children?: React.ReactNode;
}) {
  const size = Math.max(48, width * 0.18);
  return <Pressable testID={'studsgolf-' + id} accessibilityRole="button" onPress={press} accessibilityLabel={label}
    style={({ pressed }) => [styles.row, { width: compact ? size : undefined, flex: compact ? undefined : 1,
      height: size, borderRadius: width * 0.044, justifyContent: 'center', gap: 7,
      backgroundColor: dark ?? ink.gold, borderBottomWidth: dark ? 0 : 4, borderColor: ink.orange,
      transform: [{ scale: pressed ? 0.96 : 1 }] }]}>
    {children}
    {!compact && <Label size={width * 0.061} color={dark ? ink.cream : ink.deep}>{label}</Label>}
  </Pressable>;
}

export function Dial({ props, index, width, play, seconds }: {
  props: Props; index: number; width: number; play: (key: string) => void; seconds: number;
}) {
  const { state, player, feedback, sendEvent } = props;
  const { wide, practice } = state;
  const seat = state.seats[index]!;
  const course = courses[holeIndex(state)]!;
  const home = bearing(course, seat.x, seat.y);
  const dx = course.cup[0] - seat.x, dy = course.cup[1] - seat.y;
  const reduced = useContext(Reduced);
  const distance = Math.hypot(dx, dy);
  const reset = { angle: home, power: 0, snap: false };
  const [aim, setAim] = useState<Aim>(reset);
  const [demo, setDemo] = useState(false);
  const [sample, setSample] = useState(0);
  useEffect(() => {
    if (!demo) return;
    let frame = 0;
    const start = Date.now();
    function show() {
      const t = (Date.now() - start) / 1700;
      if (t >= 1) { setDemo(false); setSample(0); return; }
      setSample(reduced ? 0.76 : clamp(Math.min(t * 1.5, (1 - t) * 7), 0, 0.83));
      frame = requestAnimationFrame(show);
    }
    show();
    return () => cancelAnimationFrame(frame);
  }, [demo, reduced]);
  const gesture = useRef<{ x: number; y: number; last: Aim; sent: number; moved: boolean } | null>(null);
  const pending = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(pending.current), []);
  const who = { playerId: player.playerId, ...stamp(state) };
  const size = width * 0.94;
  function preview({ angle, power }: Aim) {
    sendEvent({ ...who, kind: 'aim', angle, power }, 'preview');
  }
  function cancel() {
    clearTimeout(pending.current);
    gesture.current = null;
    setAim(reset);
    preview(reset);
  }
  function commit({ angle, power }: Aim) {
    clearTimeout(pending.current);
    gesture.current = null;
    if (power < 0.055) { cancel(); return; }
    sendEvent({ ...who, kind: 'strike', angle, power });
    feedback?.('select');
    play('lock');
  }
  function move({ nativeEvent: e }: GestureResponderEvent, release = false) {
    const d = gesture.current;
    if (!d) return;
    const x = d.x - e.pageX, y = d.y - e.pageY;
    const len = Math.hypot(x, y);
    if (len > 4) d.moved = true;
    if (release && !d.moved && len < 5) {
      gesture.current = null;
      clearTimeout(pending.current);
      const tx = size / 2 - e.locationX, ty = size / 2 - e.locationY;
      const radius = Math.hypot(tx, ty) / size;
      if (radius < 0.092) {
        if (d.last.tap) commit(d.last);
        else cancel();
        return;
      }
      const next = { angle: Math.atan2(ty, tx), power: clamp((radius - 0.075) / 0.329, 0.07, 1), snap: false, tap: true };
      setAim(next);
      preview(next);
      play('tap');
      feedback?.('select');
      return;
    }
    if (!d.moved) return;
    const raw = len > 3 ? Math.atan2(y, x) : home;
    const diff = raw - home;
    const tolerance = distance > 950 ? 0.029 : clamp(12 / Math.max(distance, 1), 0.027, 0.1);
    const snap = len > 8 && Math.abs(Math.atan2(Math.sin(diff), Math.cos(diff))) < tolerance * (d.last.snap ? 1.5 : 1);
    const angle = snap ? home : raw;
    const power = clamp((len - 3) / (size * 0.316), 0, 1);
    const next = { angle, power, snap };
    const step = Math.floor(power * 4);
    if (snap && !d.last.snap || step !== Math.floor(d.last.power * 4)) {
      feedback?.('select');
      play(snap && !d.last.snap ? 'snap' : 'power' + step);
    }
    d.last = next;
    setAim(next);
    if (release) { commit(next); return; }
    const now = Date.now();
    clearTimeout(pending.current);
    const wait = d.sent + 90 - now;
    if (wait <= 0) {
      preview(next);
      d.sent = now;
    } else {
      pending.current = setTimeout(() => {
        if (gesture.current !== d) return;
        preview(d.last);
        d.sent = Date.now();
      }, wait);
    }
  }
  const star = starAim(course, seat, aim.angle, aim.power);
  const shown = demo ? { ...reset, power: sample } : aim;
  const remind = useTurnReminder(state);
  const heading = demo ? 'Så slår du' : star ? 'Stjärnsikte' : aim.power ? aim.snap ? 'Mitt i sikte' : 'Sikta'
    : practice ? 'Prova fritt' : remind ? 'Din tur, ' + player.nickname + '!' : 'Din tur';
  const hint = demo ? 'Dra bakåt och släpp' : aim.tap ? 'Tryck i mitten för att slå'
    : aim.power ? 'Släpp för att slå' : remind ? 'Dra bakåt eller tryck för att sikta' : 'Dra bakåt och släpp';
  const theme = regions[course.world];
  return <View style={{ flex: 1, alignItems: 'center', justifyContent: 'space-between', width }} testID="studsgolf-aim">
    <View style={{ alignItems: 'center', paddingTop: width * 0.026 }}>
      <Label size={width * 0.094} color={ink.gold}>{heading}</Label>
      <Label size={width * 0.054} testID="studsgolf-shot-time">
        {!practice && state.seconds ? seconds + ' s · ' : ''}{hint}
      </Label>
    </View>
    <View style={{ width: size, height: size }}>
      <Face world={course.world} aim={shown} width={size} index={index} />
        <View style={styles.touch} testID="studsgolf-dial" accessible accessibilityRole="adjustable"
          accessibilityLabel="Sikta och slå" accessibilityHint="Justera kraft och riktning. Aktivera för att slå."
          accessibilityValue={{ text: angleOf(aim.angle) + ' grader, ' + Math.round(aim.power * 100) + ' procent' }}
          accessibilityActions={[{ name: 'increment', label: 'Mer kraft' }, { name: 'decrement', label: 'Mindre kraft' },
            { name: 'left', label: 'Vrid vänster' }, { name: 'right', label: 'Vrid höger' }, { name: 'activate', label: 'Slå' }]}
          onAccessibilityAction={({ nativeEvent: { actionName: a } }) => {
            if (a === 'activate') { commit(aim); return; }
            const angle = aim.angle + (a === 'left' ? -1 : a === 'right' ? 1 : 0) * Math.PI / 36;
            const next = { angle: Math.atan2(Math.sin(angle), Math.cos(angle)), snap: false,
              power: clamp(aim.power + (a === 'increment' ? 0.1 : a === 'decrement' ? -0.1 : 0), 0, 1) };
            preview(next);
            setAim(next);
          }}
          onStartShouldSetResponder={() => true}
          onResponderGrant={({ nativeEvent: e }) => {
            setDemo(false);
            gesture.current = { x: e.pageX, y: e.pageY, last: aim, sent: 0, moved: false };
          }}
          onResponderMove={e => move(e)} onResponderRelease={e => move(e, true)}
          onResponderTerminationRequest={() => false} onResponderTerminate={cancel} />
    </View>
    <View style={{ width: width * 0.84, gap: width * 0.016 }}>
      <View style={[styles.row, { justifyContent: 'space-between' }]}>
        <Label size={width * 0.061}>Kraft</Label>
        <Label size={width * 0.072}>{Math.round(shown.power * 100)} %</Label>
      </View>
      <View style={{ height: width * 0.035, backgroundColor: theme.base, borderRadius: 9, overflow: 'hidden' }}>
        <View style={{ flex: 1, width: (100 * shown.power + '%') as `${number}%`,
          backgroundColor: shown.power > 0.94 ? ink.orange : ink.gold }} />
      </View>
    </View>
    <View style={[styles.row, { width: width * 0.87, marginTop: width * 0.037, gap: width * 0.03 }]}>
      {practice ? <Button id="ready" label="✓  Jag är redo" width={width}
        press={() => { feedback?.('select'); sendEvent({ ...who, kind: 'ready' }); }} /> : <>
        <Button id="overview" width={width} dark={theme.base} label={wide ? 'Min boll' : 'Hela banan'}
          press={() => { feedback?.('select'); sendEvent({ ...who, kind: 'overview' }, 'preview'); }}>
          <Image source={require('../assets/map.png')} style={{ width: width * 0.067, height: width * 0.067 }} />
        </Button>
        <Button id="demo" label="Visa ett övningsslag" width={width} dark={theme.base} compact
          press={() => { feedback?.('select'); setDemo(!demo); }}>
          <View style={{ borderLeftWidth: 17, borderLeftColor: ink.cream, borderTopWidth: 11,
            borderBottomWidth: 11, borderColor: 'transparent', marginLeft: 4 }} />
        </Button>
      </>}
    </View>
  </View>;
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  touch: { ...StyleSheet.absoluteFill, ...Platform.select({ web: { touchAction: 'none' } }) },
});
