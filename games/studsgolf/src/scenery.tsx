import { memo, useContext } from 'react';
import { Image, View } from 'react-native';

import { actorAt, courses, crossingAt, deckY, width } from './course';
import type { Hit } from './physics';
import { Art, flags, gates, holes, ink, Reduced } from './theme';

const actors = {
  penguin: require('../assets/penguin.png'), float: require('../assets/float.png'),
  weed: require('../assets/weed.png'), iceball: require('../assets/iceball.png'),
};

export const Backdrop = memo(function Backdrop({ hole, onReady }: { hole: number; onReady?: () => void }) {
  return <Image source={holes[hole]} onLoadEnd={onReady} resizeMode="stretch" fadeDuration={0} accessible={false}
    style={{ position: 'absolute', top: -420, left: 0, width, height: 1650 }} />;
});

function Weather({ hole, t }: { hole: number; t: number }) {
  const { world } = courses[hole]!;
  if (world === 2) {
    const x = 445 + (t * 56) % 1530;
    return <>
      {[12, 13, 15].includes(hole) && <Art x={x} y={82 - (x - 1100) ** 2 * 0.000154}
        w={104} h={106} angle={0.05 * Math.sin(t)} source={require('../assets/car.png')} />}
      {hole === 14 && [0, 1, 2, 3, 4].map(i => <Art key={i} source={actors.penguin}
        x={836 + i * 84} y={414} w={162} angle={0.14 * Math.sin(t * 5 + i)} />)}
      {Array.from({ length: 38 }, (_, i) => {
        const y = (i * 101 + t * 19) % 754 - 27;
        return (y < 179 || y > 585) && <Art key={i} source={require('../assets/spark.png')}
          x={(i * 193 + t * 13) % width} y={y} w={8 + i % 5} opacity={0.75} />;
      })}
    </>;
  }
  if (world === 1) return <>{Array.from({ length: 14 }, (_, i) => <View key={i} style={{
    position: 'absolute', left: (t * 42 + i * 246) % width, top: 595 + 62 * Math.cos(i * 8),
    width: 16 + 12 * Math.cos(t + i), height: 4, backgroundColor: ink.honey, borderRadius: 2, opacity: 0.31,
  }} />)}</>;
  const lights = hole === 0 ? [[698, 80, 0]] as const : hole === 5 ? [[803, 67, 0], [1866, 98, Math.PI]] as const : [];
  return <>
    {[54, 2632].map((x, i) => <Art key={x} source={require('../assets/buoy.png')} x={x}
      y={(i ? 440 : 490) + 4 * Math.sin(t * 2 + i)} w={58} h={62} angle={0.15 * Math.sin(t * 1.7 + i)} />)}
    {hole !== 2 && [0, 1, 2].map(i => <Art key={i} source={require('../assets/gull.png')}
      x={820 + Math.sin(0.4 * t + i * 0.3) * 40 + i * 42} y={42 + Math.sin(0.6 * t + i * 8) * 9 + i * 16}
      w={37 + i * 3} h={23 + i * 2} angle={0.26 * Math.sin(t * 1.5 + i)} />)}
    {lights.map(([x, y, a]) => {
      const angle = a + Math.sin(t * 0.72) * 0.42;
      return <Art key={x} source={require('../assets/beam.png')} x={x + 112 * Math.cos(angle)}
        y={y + 112 * Math.sin(angle)} w={224} h={70} angle={angle} />;
    })}
    {!!lights.length && <Art source={require('../assets/boat.png')} x={(hole ? 825 : 1312) + Math.sin(t * 0.54) * 33}
      y={(hole ? 755 : 746) + 3 * Math.sin(t * 2)} w={130} h={154} angle={0.06 * Math.cos(t * 2)} />}
    {hole === 5 && Array.from({ length: 42 }, (_, i) => {
      const y = (i * 131 + t * 427) % 800;
      return (y < 155 || y > 600) && <View key={i} style={{ position: 'absolute', width: 3, height: 20,
        left: (i * 751 + t * 272) % width, top: y, transform: [{ rotate: '-35deg' }], backgroundColor: ink.foam, opacity: 0.48 }} />;
    })}
  </>;
}

export function Scenery({ hole, time, hits = [], at = 0, pocket = false }: {
  hole: number; time: number; hits?: Hit[]; at?: number; pocket?: boolean;
}) {
  const reduced = useContext(Reduced);
  const course = courses[hole]!;
  const { cup, boost, pads, world, crab, sky } = course;
  const t = reduced ? 0 : time;
  return <>
    {!pocket && <Weather hole={hole} t={t} />}
    {course.mill && <Art source={require('../assets/mill.png')} x={681} y={48} w={400} angle={time * 0.95} />}
    {crab && <Art source={require('../assets/crab.png')} x={crab[0]} y={crab[1] + Math.sin(time * 1.48) * crab[2]}
      w={240} h={150} angle={0.08 * Math.sin(t * 3)} />}
    {course.spans?.map(s => s.kind === 'ferry'
      ? <Art key={s.left} source={world === 2 ? require('../assets/floe.png') : require('../assets/ferry.png')}
        x={(s.left + s.right) / 2} y={deckY(s, time)} w={(s.right - s.left) * (world === 2 ? 1.1 : 1.03)}
        h={world === 2 ? 236 : 192} />
      : s.kind === 'whale' && <Art key={s.left} source={require('../assets/whale.png')}
        x={s.left + 44} y={(s.jump ?? s.y) + 23 + Math.sin(t * 2) * 4} w={414} h={245} />)}
    {course.actors?.map(spec => {
      const { x, y, kind, vy } = actorAt(spec, time);
      if (kind !== 'train') return <Art key={x} source={actors[kind]} x={x} y={y} w={162}
        angle={kind === 'weed' ? t * 2.9 : kind === 'iceball' ? t * 1.6 : Math.sin(t * 6) * 0.11} />;
      const track = crossingAt(course, x)?.y ?? 365;
      return <View key={x} style={{ position: 'absolute', width, height: 810 }}>
        <Art x={x - 82} y={track - 151} w={74} h={120} source={Math.abs(y - track) > 116
          ? require('../assets/green.png') : require('../assets/red.png')} />
        <Art x={x} y={y} w={146} h={175} source={require('../assets/train.png')} angle={vy > 0 ? 0 : Math.PI} />
      </View>;
    })}
    {course.gates?.map(([x, y, r, rate]) =>
      <Art key={x} source={gates[world]} x={x} y={y} w={216 * r / 98} h={76} angle={time * rate} />)}
    {course.thin?.map(([x, y, rx, ry]) => hits.some(h => h.kind === 'crack' && h.x === x)
      ? <Art key={x} source={require('../assets/broken.png')} x={x} y={y} w={2.12 * rx} h={2.22 * ry} />
      : <Art key={x} source={require('../assets/spark.png')} x={x + rx * 0.48} y={y - ry * 0.5} w={14 + 8 * Math.cos(t * 4)} />)}
    {course.tnt?.map(([x, y]) => <Art key={x} source={require('../assets/spark.png')}
      x={x + 20} y={y - 58} w={20 + 10 * Math.cos(t * 13)} angle={t} />)}
    {course.flow?.map(([x, y, rx, , a]) => <Art key={x} source={require('../assets/spark.png')}
      x={x + rx * Math.sin(t * 2) * 0.68 * Math.cos(a)} y={y - 34 + Math.sin(t * 2) * 25 * Math.sin(a)}
      w={13 + 5 * Math.sin(t * 4)} />)}
    {sky && <Art source={require('../assets/spark.png')} x={sky[0] - 33} y={sky[1] - 72}
      w={23 + Math.sin(t * 4) * 11} angle={t} />}
    {boost && [-1, 0, 1].map(k => <Art key={k} source={require('../assets/jet.png')}
      x={boost[0] + k * 40} y={boost[1] - k} w={40} h={70} opacity={0.73 + 0.27 * Math.cos(t * 5 - k)} />)}
    <Art source={flags[hole]} x={cup[0] + 30} y={cup[1] - 51} w={140} h={170} angle={Math.sin(t * 3) * 0.026} />
    {pads.map(([x, y, radius], i) => {
      const hit = hits.find(h => h.pad === i && at - h.at < 295);
      const pulse = hit && !reduced ? 1 + 0.11 * Math.sin((at - hit.at) / 295 * Math.PI) : 1;
      return <Art key={i} source={require('../assets/pad.png')} x={x} y={y} w={152 * radius / 56 * pulse}
        angle={i === 0 ? 0 : Math.PI} />;
    })}
  </>;
}
