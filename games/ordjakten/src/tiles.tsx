import { StyleSheet, View } from 'react-native';

import { ink, Label } from './theme';

function Link({ from, to, side, unit }: { from: number; to: number; side: number; unit: number }) {
  const dx = (to % side - from % side) * unit;
  const dy = (Math.floor(to / side) - Math.floor(from / side)) * unit;
  const length = Math.hypot(dx, dy);
  return (
    <View pointerEvents="none" style={{
      position: 'absolute', backgroundColor: ink.gold, width: length + unit * 0.23, height: unit * 0.23, borderRadius: unit * 0.115,
      left: (from % side + 0.5) * unit + (dx - length) / 2 - unit * 0.115,
      top: (Math.floor(from / side) + 0.355) * unit + dy / 2,
      transform: [{ rotate: Math.atan2(dy, dx) + 'rad' }],
    }} />
  );
}

export function Tiles({ width, side, grid, path }: {
  width: number; side: number; grid: string; path: number[];
}) {
  const unit = width / side;
  return (
    <View pointerEvents="none" style={{ width, height: width }}>
      <View style={[styles.bezel, { borderRadius: unit * 0.26 }]} />
      {[...grid].map((_, i) => {
        const used = path.includes(i);
        const box = { width: unit, height: unit, left: i % side * unit, top: Math.floor(i / side) * unit };
        return <View key={i} style={[styles.cell, box]}>
          <View style={{ width: unit * 0.92, height: unit * 0.93, borderRadius: unit * 0.14,
            borderBottomWidth: unit * 0.06, borderBottomColor: used ? ink.orange : ink.bevel,
            backgroundColor: used ? ink.sun : ink.pale }} />
        </View>;
      })}
      {path.slice(1).map((to, i) => <Link key={to} to={to} from={path[i]!} unit={unit} side={side} />)}
      <View style={StyleSheet.absoluteFill} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {[...grid].map((letter, i) => (
          <View key={i} style={[styles.cell, { width: unit, height: unit * 0.93, left: i % side * unit, top: Math.floor(i / side) * unit }]}>
            <Label color={ink.navy} size={unit * 0.57} maxFontSizeMultiplier={1.12}>{letter}</Label>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bezel: { ...StyleSheet.absoluteFill, margin: -7, backgroundColor: ink.dark, borderColor: ink.edge, borderBottomWidth: 3 },
  cell: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
});
