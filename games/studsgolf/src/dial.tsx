import type { PhoneGameScreenProps } from '@huddle/domain';
import { useContext, useEffect, useRef, useState } from 'react';
import { Animated, Image, Platform, Pressable, StyleSheet, View, type GestureResponderEvent } from 'react-native';

import { bearing, clamp, courses, holeIndex, width as courseWidth, worlds } from './course';
import { riding, starAim } from './physics';
import { Backdrop, Scenery } from './scenery';
import type { Event, State } from './state';
import { Art, balls, ink, Label, Reduced, regions } from './theme';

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

function Gauge({ width, aim, world }: { width: number; aim: Aim; world: 0 | 1 | 2 }) {
  return <View style={{ width: width * 0.87 }}>
    <View style={styles.row}>
      {['Riktning', 'Kraft'].map((name, i) => <View key={name} style={{ flex: 1, borderLeftWidth: i, borderColor: ink.rail }}>
        <Label color={ink.cream} size={width * 0.052}>{name}</Label>
        <Label size={width * 0.089} color={i ? ink.gold : ink.cream}>
          {i ? Math.round(aim.power * 100) + ' %' : angleOf(aim.angle) + '°'}
        </Label>
      </View>)}
    </View>
    <View style={[styles.meter, { height: width * 0.05, marginTop: width * 0.024 }]}>
      {Array.from({ length: 20 }, (_, i) => <View key={i} style={{ flex: 1, backgroundColor: regions[world].base }}>
        <View style={{ height: '100%', width: clamp(20 * aim.power - i, 0, 1) * 100 + '%' as `${number}%`,
          backgroundColor: i >= 17 ? ink.orange : ink.gold }} />
      </View>)}
    </View>
  </View>;
}

function PocketMap({ state, index, size, seconds }: { state: State; index: number; size: number; seconds: number }) {
  const scale = size / courseWidth;
  const seat = state.seats[index]!;
  const hole = holeIndex(state);
  const course = courses[hole]!;
  const theme = regions[course.world];
  const time = state.time + state.seconds - seconds;
  const y = riding(hole, seat, state.time, time);
  return <View style={{ width: size, height: size, justifyContent: 'center', alignItems: 'center', gap: size * 0.04 }}
    testID="studsgolf-private-map" accessible accessibilityLabel={'Din boll och flaggan på banan. ' + course.hint}>
    <View style={{ width: size, height: size * 0.18, overflow: 'hidden', borderRadius: 13, justifyContent: 'center' }}>
      <Image source={theme.title} style={{ position: 'absolute', width: size, height: size * 0.286 }} />
      <Label script align="left" size={size * 0.073} style={{ paddingLeft: size * 0.04 }}>{worlds[course.world]}</Label>
    </View>
    <View style={{ width: size, height: size * 0.45, overflow: 'hidden', borderRadius: 16 }}>
      <View style={{ width: courseWidth, height: 810, position: 'absolute', left: (size - courseWidth) / 2,
        top: size * 0.225 - 405, transform: [{ scale }] }}>
        <Backdrop hole={hole} />
        <Scenery hole={hole} time={time} pocket />
      </View>
      <Art source={balls[index]} x={seat.x * scale} y={size * 0.225 + (y - 405) * scale} w={24} />
    </View>
    <Label numberOfLines={3} size={size * 0.051} style={{ width: size * 0.92 }}>{course.hint}</Label>
  </View>;
}

export function Dial({ props, index, width, play, seconds }: {
  props: Props; index: number; width: number; play: (key: string) => void; seconds: number;
}) {
  const { state, player, feedback, sendEvent } = props;
  const { turn, round, match, wide } = state;
  const seat = state.seats[index]!;
  const course = courses[holeIndex(state)]!;
  const home = bearing(course, seat.x, seat.y);
  const dx = course.cup[0] - seat.x, dy = course.cup[1] - seat.y;
  const flag = Math.atan2(dy, dx);
  const distance = Math.hypot(dx, dy);
  const reset = { angle: home, power: 0, snap: false };
  const [aim, setAim] = useState<Aim>(reset);
  const [localMap, setLocalMap] = useState(false);
  const gesture = useRef<{ x: number; y: number; last: Aim; sent: number; moved: boolean } | null>(null);
  const pending = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(pending.current), []);
  const who = { playerId: player.playerId, round, match, turn };
  const size = width * 0.97;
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
    const diff = raw - flag;
    const tolerance = distance > 950 ? 0.009 : clamp(12 / Math.max(distance, 1), 0.027, 0.1);
    const snap = len > 8 && Math.abs(Math.atan2(Math.sin(diff), Math.cos(diff))) < tolerance * (d.last.snap ? 1.5 : 1);
    const angle = snap ? flag : raw;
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
  const heading = localMap ? course.name : star ? 'Stjärnsikte' : aim.power ? aim.snap ? 'Mot flaggan' : 'Sikta' : 'Dra bakåt';
  const hint = localMap ? 'Översikt på mobilen' : aim.tap ? 'Tryck i mitten för att slå' : 'Släpp för att låsa slaget';
  return <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', width }} testID="studsgolf-aim">
    <Label size={width * 0.1} script>{heading}</Label>
    <Label size={width * 0.053} color={seconds <= 5 ? ink.gold : ink.cream} testID="studsgolf-shot-time">
      {seconds} s kvar · {hint}
    </Label>
    <View style={{ width: size, height: size, marginVertical: width * 0.013 }}>
      {localMap ? <PocketMap seconds={seconds} state={state} index={index} size={size} /> : <>
        <Face world={course.world} aim={aim} width={size} index={index} />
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
            gesture.current = { x: e.pageX, y: e.pageY, last: aim, sent: 0, moved: false };
          }}
          onResponderMove={e => move(e)} onResponderRelease={e => move(e, true)}
          onResponderTerminationRequest={() => false} onResponderTerminate={cancel} />
      </>}
    </View>
    <Gauge world={course.world} width={width} aim={aim} />
    <Pressable testID="studsgolf-overview" accessibilityRole="button" accessibilityState={{ selected: localMap || wide }}
      onPress={() => {
        feedback?.('select');
        if (localMap || state.cameraBusy) setLocalMap(!localMap);
        else sendEvent({ ...who, kind: 'overview' }, 'preview');
      }}
      style={({ pressed }) => [styles.row, { height: Math.max(44, width * 0.17), gap: 8, opacity: pressed ? 0.6 : 1 }]}>
      <Image source={require('../assets/map.png')} style={{ width: width * 0.059, height: width * 0.059 }} />
      <Label size={width * 0.052} color={localMap || wide ? ink.gold : ink.cream}>
        {localMap ? 'Tillbaka till siktet' : state.cameraBusy ? 'Visa bana på mobilen' : wide ? 'Zooma in på bollen' : 'Visa hela banan'}
      </Label>
    </Pressable>
  </View>;
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  meter: { flexDirection: 'row', gap: 2, borderRadius: 4, overflow: 'hidden', transform: [{ skewX: '-11deg' }] },
  touch: { ...StyleSheet.absoluteFill, ...Platform.select({ web: { touchAction: 'none' } }) },
});
