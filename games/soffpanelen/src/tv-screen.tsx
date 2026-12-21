import type { TvGameScreenProps } from '@huddle/domain';
import { useCountdownSeconds, useStageScale } from '@huddle/ui/game-kit';
import { useEffect, useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';

import { art } from './art';
import { Arrive, Motion } from './motion';
import { revealDuration, revealInterval, tally, type Option, type State } from './state';
import { ink, Label, Prop, tones } from './theme';
import { Board, Sofa } from './tv-sofa';

export function TvScreen(props: TvGameScreenProps<State>) {
  const scale = useStageScale();
  const { match, round, phase } = props.state;
  return (
    <View style={styles.viewport} pointerEvents="none" focusable={false} testID="soffpanelen-tv">
      <View style={[styles.stage, { transform: [{ scale }] }]}>
        <Image source={art.studio} resizeMode="stretch" style={styles.background} fadeDuration={0} accessible={false} />
        <Motion>
          <Stage {...props} key={[match, round, phase].join(':')} />
        </Motion>
      </View>
    </View>
  );
}

function useShownCount(state: State, remaining?: number) {
  const count = state.seats.length;
  const [offset] = useState(() => Math.max(0, revealDuration(count) - (remaining ?? revealDuration(count))));
  const [shown, setShown] = useState(0);
  useEffect(() => {
    if (state.phase !== 'reveal') return;
    const timers = Array.from({ length: count }, (_, i) =>
      setTimeout(() => setShown(i + 1), Math.max(0, 210 + revealInterval(count) * i - offset)));
    return () => timers.forEach(clearTimeout);
  }, [count, offset, state.phase]);
  return state.phase === 'result' ? count : shown;
}

function Stage({ state, players, clockRemainingMs }: TvGameScreenProps<State>) {
  const { phase, seats, round, question } = state;
  const count = useShownCount(state, clockRemainingMs);
  const order = seats.map((seat, i) => ({ seat, order: (i * 3 + round) % seats.length }))
    .sort((a, b) => a.order - b.order);
  const shown = order.slice(0, count).map(entry => entry.seat);
  const options = question?.slice(1) as Option[] | undefined;
  const board = phase === 'scores' || phase === 'finished';
  const voting = phase === 'voting';
  const totals = tally(shown);
  const winners = totals.flatMap((v, i) => v && v === state.best ? [i] : []);
  const winner = winners.length === 1 ? options?.[winners[0]!]?.[1] : undefined;
  const heading = voting ? (state.allPicked ? 'Hur många röster får det populäraste svaret?' : question?.[0]) : phase === 'guesses' ? 'Era gissningar'
    : phase === 'reveal' ? 'Vem valde vad?' : !state.best ? 'Ingen röstade den här gången'
      : (winner ? '”' + winner + '” fick ' : 'Delad favorit med ') + state.best + (state.best === 1 ? ' röst!' : ' röster!');
  return (
    <>
      {phase === 'intro' ? (
        <Arrive style={styles.intro}>
          <Logo size={151} />
          <Label size={63}>Rösta i hemlighet. Gissa högsta antalet röster.</Label>
          <Label size={50} color={ink.brand}>Exakt rätt ger 2 poäng. En ifrån ger 1 poäng.</Label>
        </Arrive>
      ) : (
        <>
          <Header state={state} remaining={clockRemainingMs} />
          {board ? <Board state={state} players={players} /> : (
            <>
              <Arrive key={heading} style={[styles.heading, !voting && styles.short]}>
                <Label size={voting ? 98 : 100} face="title" numberOfLines={voting && (heading?.length ?? 0) > 36 ? 2 : 1}
                  style={voting ? styles.prompt : styles.verdict} textBreakStrategy="balanced" testID="soffpanelen-prompt">
                  {heading}
                </Label>
              </Arrive>
              <View style={[styles.options, !voting && styles.raised]}>
                {options?.map(([item, label], i) => (
                  <Placard key={item} item={item} label={label} index={i} voting={voting}
                    total={phase === 'guesses' ? '–' : totals[i]!} winner={winners.includes(i)} />
                ))}
              </View>
            </>
          )}
        </>
      )}
      <Sofa state={state} players={players} shown={shown} options={options ?? []} />
    </>
  );
}

function Logo({ size }: { size: number }) {
  return (
    <View style={styles.logo}>
      <Prop name="rays" size={size * 0.7} />
      <Label size={size} face="logo" color={ink.brand}>Soffpanelen</Label>
      <Prop name="rays" size={size * 0.7} style={styles.flip} />
    </View>
  );
}

function Header({ state, remaining }: { state: State; remaining?: number }) {
  const { phase, seats } = state;
  const ready = seats.filter(seat => seat.ready).length;
  const exact = seats.filter(seat => seat.gain === 2).length;
  const seconds = useCountdownSeconds(phase === 'voting' ? remaining : undefined, phase === 'voting' ? state.seconds : 0, phase);
  const status = phase === 'voting' ? (seconds <= 10 ? seconds + ' s kvar' : ready + ' av ' + seats.length + ' klara')
    : phase === 'result' ? (exact ? exact + ' gissade rätt' : 'Ingen gissade rätt')
      : phase === 'guesses' || phase === 'reveal' ? 'Röstningen är klar' : seats.length + ' spelare';
  return (
    <View style={styles.header}>
      <Label size={46} align="left" style={styles.side}>
        {phase === 'finished' ? 'Final' : 'Fråga ' + (state.round + 1) + ' av ' + state.rounds}
      </Label>
      <Logo size={76} />
      <View style={[styles.side, styles.right]}>
        <Prop name={phase === 'voting' ? 'padlock' : phase === 'guesses' || phase === 'reveal' ? 'check' : 'star'} size={46} />
        <Label size={46}>{status}</Label>
      </View>
    </View>
  );
}

function Placard({ item, label, index, voting, winner, total }: {
  item: Option[0]; label: string; index: number; voting: boolean; winner: boolean; total: number | string;
}) {
  const tone = tones[index]!;
  return (
    <View style={styles.option}>
      <View style={[styles.figure, { height: voting ? 212 : 156 }]}>
        <Prop name={item} size={voting ? 244 : 161} />
        {!voting ? (
          <Arrive key={total} lift={23}>
            <Label face="title" size={136} color={winner ? ink.brand : ink.plum}>{total}</Label>
            {winner ? <Prop name="crown" size={68} style={styles.crown} /> : null}
          </Arrive>
        ) : null}
      </View>
      <View style={[styles.tag, { backgroundColor: winner ? ink.plum : tone.face, borderBottomColor: winner ? ink.dark : tone.edge }]}>
        <Label size={47} color={winner ? ink.chalk : tone.text}>{label}</Label>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  viewport: { flex: 1, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', backgroundColor: ink.plum },
  stage: { width: 1920, height: 1080 },
  background: { position: 'absolute', width: '100%', height: '100%' },
  intro: { height: 678, alignItems: 'center', justifyContent: 'center', gap: 18 },
  logo: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  flip: { transform: [{ scaleX: -1 }] },
  header: { position: 'absolute', top: 30, left: 79, right: 79, height: 98, flexDirection: 'row', alignItems: 'center' },
  side: { flex: 1 },
  right: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 13 },
  heading: { position: 'absolute', top: 134, height: 230, left: 144, right: 144, justifyContent: 'center' },
  short: { top: 146, height: 139 },
  prompt: { lineHeight: 119, maxHeight: 238 },
  verdict: { lineHeight: 130 },
  options: { position: 'absolute', top: 369, left: 211, right: 211, flexDirection: 'row', gap: 20 },
  raised: { top: 287 },
  option: { flex: 1, alignItems: 'center' },
  figure: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9, zIndex: 1 },
  crown: { position: 'absolute', right: -44, top: -13, transform: [{ rotate: '22deg' }] },
  tag: { width: '100%', height: 88, justifyContent: 'center', paddingHorizontal: 10, borderRadius: 30, borderBottomWidth: 8,
    boxShadow: '0px 8px 11px rgba(95,37,51,0.23)' },
});
