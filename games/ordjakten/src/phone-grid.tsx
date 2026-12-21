import type { PhoneGameScreenProps } from '@huddle/domain';
import { useEffect, useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, View, type GestureResponderEvent } from 'react-native';

import { adjacent, points, type Event, type Seat, type State } from './state';
import { ink, Label } from './theme';

type Props = PhoneGameScreenProps<State, Event>;
type Point = { x: number; y: number };

function extend(path: number[], cell: number, side: number) {
  const last = path[path.length - 1];
  if (path.length > 1 && path[path.length - 2] === cell) return path.slice(0, -1);
  if (path.length === 16 || path.includes(cell) || (last !== undefined && !adjacent(last, cell, side))) return path;
  return [...path, cell];
}

function Link({ from, to, side, unit }: { from: number; to: number; side: number; unit: number }) {
  const dx = (to % side - from % side) * unit;
  const dy = (Math.floor(to / side) - Math.floor(from / side)) * unit;
  const length = Math.hypot(dx, dy);
  return (
    <View pointerEvents="none" style={{
      position: 'absolute', backgroundColor: ink.gold, width: length + 2, height: unit * 0.29,
      left: (from % side + 0.5) * unit + (dx - length) / 2 - 1,
      top: (Math.floor(from / side) + 0.33) * unit + dy / 2,
      transform: [{ rotate: Math.atan2(dy, dx) + 'rad' }],
    }} />
  );
}

function Board({ width, side, grid, path, active, select, send, error }: {
  width: number; side: number; grid: string; path: number[]; active: boolean;
  select: (next: number[]) => void; send: (next: number[]) => void; error: (message: string) => void;
}) {
  const unit = width / side;
  const drag = useRef<{ origin: Point; last: Point; cells: number[] } | null>(null);
  const cell = ({ x, y }: Point) => Math.floor(y / unit) * side + Math.floor(x / unit);
  function accessibilityPick(i: number) {
    if (!active) return;
    if (path[path.length - 1] === i) { send(path); return; }
    const next = extend(path, i, side);
    if (next === path) error('Välj en ledig granne');
    else select(next);
  }
  function begin({ nativeEvent: e }: GestureResponderEvent) {
    if (!active || drag.current) return;
    const last = { x: e.locationX, y: e.locationY };
    const initial = cell(last);
    if (initial < 0 || initial >= grid.length) return;
    const cells = [initial];
    drag.current = { origin: { x: e.pageX - last.x, y: e.pageY - last.y }, last, cells };
    select(cells);
  }
  function move({ nativeEvent: e }: GestureResponderEvent) {
    const d = drag.current;
    if (!d || !active) return;
    const end = { x: e.pageX - d.origin.x, y: e.pageY - d.origin.y };
    const dx = end.x - d.last.x;
    const dy = end.y - d.last.y;
    const steps = Math.min(120, Math.ceil(Math.hypot(dx, dy) * 7 / unit));
    const previous = d.cells;
    for (let k = 1; k <= steps; k++) {
      const x = d.last.x + k * dx / steps;
      const y = d.last.y + k * dy / steps;
      if (x < 0 || x >= width || y < 0 || y >= width) continue;
      if (Math.hypot(x % unit - unit / 2, y % unit - unit / 2) > unit * 0.43) continue;
      d.cells = extend(d.cells, cell({ x, y }), side);
    }
    d.last = end;
    if (d.cells !== previous) select(d.cells);
  }
  function end(e: GestureResponderEvent) {
    const d = drag.current;
    if (!d) return;
    move(e);
    drag.current = null;
    if (!active || d.cells.length < 3) select([]);
    else send(d.cells);
  }
  return (
    <View style={[styles.board, { width, height: width }]}>
      <View style={[styles.bezel, { borderRadius: unit * 0.26 }]} />
      {[...grid].map((letter, i) => {
        const used = path.includes(i);
        const box = { width: unit, height: unit, left: i % side * unit, top: Math.floor(i / side) * unit };
        return <Pressable key={i} style={[styles.cell, box]} onPress={() => accessibilityPick(i)} disabled={!active}
          accessibilityHint="Aktivera sista bokstaven igen för att skicka ordet."
          accessibilityLabel={letter + ', rad ' + (Math.floor(i / side) + 1) + ', kolumn ' + (i % side + 1)}
          accessibilityRole="button" accessibilityState={{ selected: used }} testID={'ordjakten-cell-' + i}>
          <View style={{ width: unit * 0.92, height: unit * 0.93, borderRadius: unit * 0.14,
            borderBottomWidth: unit * 0.06, borderBottomColor: used ? ink.orange : ink.bevel,
            backgroundColor: used ? ink.sun : ink.pale }} />
        </Pressable>;
      })}
      {path.slice(1).map((to, i) => <Link key={to} to={to} from={path[i]!} unit={unit} side={side} />)}
      <View style={StyleSheet.absoluteFill} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {[...grid].map((letter, i) => (
          <View key={i} style={[styles.cell, { width: unit, height: unit * 0.93, left: i % side * unit, top: Math.floor(i / side) * unit }]}>
            <Label color={ink.navy} size={unit * 0.57} maxFontSizeMultiplier={1.12}>{letter}</Label>
          </View>
        ))}
      </View>
      <View style={styles.overlay} accessible={false} testID="ordjakten-swipe"
        onStartShouldSetResponder={() => active} onResponderGrant={begin} onResponderMove={move}
        onResponderRelease={end} onResponderTerminationRequest={() => false}
        onResponderTerminate={() => { drag.current = null; select([]); }} />
    </View>
  );
}

export function WordGrid({ props, me, width, active }: { props: Props; me: Seat; width: number; active: boolean }) {
  const { state, player, feedback, sendEvent } = props;
  const { grid = '', side, round, match, phase } = state;
  const [path, setPath] = useState<number[]>([]);
  const [notice, setNotice] = useState<{ message: string; valid?: boolean }>();
  const sequence = useRef(me.response?.sequence);
  const word = path.map(i => grid[i]).join('');
  const words = me.words ?? [];
  function select(next: number[]) {
    setNotice(undefined);
    setPath(next);
  }
  function error(message: string) {
    setNotice({ message });
    feedback?.('error');
  }
  function submit(cells: number[]) {
    select([]);
    if (cells.length < 3) return;
    sendEvent({ kind: 'word', playerId: player.playerId, round, match, path: cells });
  }
  useEffect(() => {
    const answer = me.response;
    if (!answer || sequence.current === answer.sequence) return;
    sequence.current = answer.sequence;
    const valid = answer.status === 'valid';
    feedback?.(valid ? 'success' : 'error');
    setNotice({ valid, message: valid ? answer.word : answer.status === 'duplicate' ? 'Redan hittat!' : 'Finns inte i ordlistan' });
  }, [feedback, me.response]);
  useEffect(() => {
    if (!notice) return;
    const timeout = setTimeout(() => setNotice(undefined), 1250);
    return () => clearTimeout(timeout);
  }, [notice]);
  const hint = phase === 'ready' ? 'Gör dig redo!' : !active ? 'Tiden är ute' : 'Dra för att bilda ord';
  const display = word || notice?.message || hint;
  const selected = word || (notice?.valid ? notice.message : '');
  const color = word ? ink.sun : notice?.valid ? ink.mint : notice ? ink.red : ink.pale;
  const recent = words.slice(-3).reverse();
  return (
    <View style={styles.content} testID={'ordjakten-' + phase}>
      <View style={styles.readout} accessibilityLiveRegion="polite">
        <Label color={color} size={width * (selected ? 0.11 : 0.063)} style={{ maxWidth: selected ? '75%' : '100%' }}
          minimumFontScale={0.45} testID="ordjakten-word">{display}</Label>
        {!word && notice?.valid && selected.length >= 3 ? <View style={[styles.add, { backgroundColor: color }]}>
          <Label color={ink.navy} size={width * 0.066}>+{points(selected)}</Label>
        </View> : null}
      </View>
      <Board {...{ width, grid, side, active, path, select, error }} send={submit} />
      <View style={[styles.history, { height: Math.max(100, width * 0.35) }]}>
        <View style={styles.stats}>
          <Label size={width * 0.068}>{words.length} ord</Label>
          <Label size={width * 0.068} color={ink.mint} testID="ordjakten-score">{me.score} poäng</Label>
        </View>
        {recent.length ? <View style={styles.row}>
          {recent.map(w => <Label key={w} size={width * 0.05} style={styles.recent}>{w}</Label>)}
        </View> : <Label numberOfLines={2} align="left" color={ink.muted} size={width * 0.05}>
          {path.length >= 3 ? 'Släpp för att skicka ordet.' : 'Minst tre bokstäver. Unika ord ger dubbla poäng.'}
        </Label>}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { flex: 1, justifyContent: 'space-between' },
  readout: { height: '16%', flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 9 },
  add: { paddingHorizontal: 9, paddingVertical: 3, borderRadius: 9 },
  board: { flexShrink: 0 },
  bezel: { ...StyleSheet.absoluteFill, margin: -7, backgroundColor: ink.dark, borderColor: ink.edge, borderBottomWidth: 3 },
  cell: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
  overlay: { ...StyleSheet.absoluteFill, ...Platform.select({ web: { touchAction: 'none' } }) },
  history: { paddingTop: 12, gap: 8 },
  row: { flexDirection: 'row', gap: 6 },
  stats: { flexDirection: 'row', justifyContent: 'space-between' },
  recent: { backgroundColor: ink.blue, borderRadius: 7, padding: 6, overflow: 'hidden', flexShrink: 1 },
});
