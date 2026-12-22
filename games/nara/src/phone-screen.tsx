import type { PhoneGameScreenProps } from '@huddle/domain';
import { practiceStatus, AvatarPortrait, useCountdownSeconds, useGameSounds, useOncePerKey } from '@huddle/ui/game-kit';
import { useState } from 'react';
import { Animated, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';

import { Action, Pad } from './controls';
import { phoneSounds } from './sounds';
import { checkpoint, durations, points, ranking, signed, type Event, type State } from './state';
import { Arrive, ink, Label, Motion, Sky, SymbolArt, useTravel } from './theme';

type Props = PhoneGameScreenProps<State, Event>;

function Controller({ props, width }: { props: Props; width: number }) {
  const { player, feedback, isHost, sendEvent, state, onReturnToRoom, onReplay, onLeaveRoom, onOpenMenu } = props;
  const { phase, match, round, seats, paused } = state;
  const fields = { playerId: player.playerId, round, match };
  const me = seats.find(s => s.playerId === player.playerId);
  const practice = phase === 'practice';
  const [digits, setDigits] = useState('');
  const [trial, setTrial] = useState<number>();
  const [limit, setLimit] = useState(false);
  const play = useGameSounds(props.createSound, phoneSounds, state.sound === 'all', match);
  const timed = !paused && (phase === 'guess' || phase === 'answer');
  const seconds = useCountdownSeconds(timed ? props.clockRemainingMs : undefined,
    timed ? phase === 'guess' ? state.seconds : durations.answer / 1000 : 0, [round, match, phase].join(':'));
  const send = (kind: 'ready' | 'next' | 'pause' | 'resume' | 'start') => {
    feedback?.('select');
    sendEvent({ ...fields, phase, kind });
  };
  const action = (id: string, label: string, press?: () => void, dark = false) =>
    <Action id={id} width={width} dark={dark} label={label} onPress={press} />;
  const face = (size: number) => <AvatarPortrait avatarId={player.avatar} size={size} displayName={player.nickname} />;
  const final = phase === 'finished';
  const board = final || phase === 'break';
  const answer = phase === 'answer' || phase === 'next';
  const next = round + 1 === state.rounds ? 'Finalen' : answer && checkpoint(state) ? 'Ställning' : 'Nästa fråga';
  const countdown = phase === 'answer' ? next + ' om ' + seconds + ' s' : next;
  const advance = isHost ? action('next', countdown, () => send('next')) :
    <View style={styles.note}><Label numberOfLines={2} size={width * 0.055}>
      {answer ? paused ? 'Paus' : countdown : (props.hostNickname ?? 'Värden') + ' startar nästa fråga.'}
    </Label></View>;
  const canPause = practice || phase === 'answer' || phase === 'guess' || phase === 'break';
  const fade = useTravel(phase === 'next' ? 0 : 1, 170);
  useOncePerKey(answer && me?.delta === -10 ? match + ':' + round : undefined, () => feedback?.('success'));
  const finish = <View style={styles.actions}>
    {onReplay && isHost && action('again', 'Spela igen', onReplay)}
    {props.onChangeGame && action('change', 'Byt spel', props.onChangeGame, true)}
    {onReturnToRoom ? action('room', 'Till Huddle', props.onEndGame ?? onReturnToRoom, !!onReplay) :
      onLeaveRoom && action('leave', 'Lämna rummet', onLeaveRoom, true)}
  </View>;
  const title = (text: string) => <Label display size={width * 0.109} style={styles.title}>{text}</Label>;
  if (paused && !answer) return <>
    <View style={styles.center}>{title('Paus')}{!isHost && <Label size={width * 0.06} numberOfLines={2}>
      {props.hostNickname ?? 'Värden'} fortsätter strax.</Label>}</View>
    <View style={styles.actions}>
      {isHost && action('resume', 'Fortsätt', () => send('resume'))}
      {isHost && practice && action('start', 'Starta direkt', () => send('start'))}
      {action('exit', isHost ? 'Till Huddle' : 'Lämna rummet', isHost && practice ? props.onCancelStart : onOpenMenu, true)}
    </View>
  </>;
  if (!me) return <>
    <View style={styles.center}>{title('Titta på tv:n')}<Label size={22}>Du är med i nästa spel.</Label></View>
    {final ? finish : answer || board ? advance : action('menu', 'Lämna rummet', onOpenMenu, true)}
  </>;
  const guess = practice ? trial : me.guess;
  const score = points(me.score) + ' p';
  const portrait = (crown: boolean) => <View>
    {crown ? <View style={styles.crown}><SymbolArt name="crown" size={width * 0.123} /></View> : null}
    {face(width * 0.35)}
  </View>;
  if (board) {
    const rank = ranking(seats).find(s => s.playerId === me.playerId)!.rank;
    const tied = seats.some(s => s !== me && s.score === me.score);
    return <>
      <Arrive style={styles.center}>
        {portrait(rank === 1)}
        {title(rank === 1 && final ? tied ? 'Delad seger!' : 'Du vann!' : 'Plats ' + rank + ' av ' + seats.length)}
        <Label display size={width * 0.22}>{score}</Label>
        <View style={styles.note}><Label size={width * 0.057}>Lägst poäng vinner</Label></View>
      </Arrive>
      {final ? finish : advance}
    </>;
  }
  function change(key: string) {
    const next = key === 'erase' ? digits.slice(0, -1) : key === '100' ? key : String(Number(digits + key));
    const invalid = Number(next) > 100;
    setLimit(invalid);
    if (!invalid) setDigits(next);
    feedback?.(invalid ? 'error' : 'select');
    play(invalid ? 'invalid' : 'key' + (key.length === 1 ? key : '0'));
  }
  function lock() {
    feedback?.('select');
    if (practice) { setTrial(Number(digits)); play('seal'); }
    else sendEvent({ ...fields, kind: 'guess', guess: Number(digits) });
  }
  const editing = guess === undefined && (practice ? !me.ready : phase === 'guess');
  const personal = answer || (practice && trial !== undefined && !me.ready);
  const correct = practice ? 60 : state.answer;
  const delta = practice ? trial === 60 ? -10 : Math.abs((trial ?? 0) - 60) : me.delta;
  const ready = () => send('ready');
  return (
    <>
      <View style={styles.identity}>
        <AvatarPortrait onOpenMenu={onOpenMenu} avatarId={player.avatar} size={width * 0.15} displayName={player.nickname} />
        <Label size={width * 0.07} align="left" style={styles.name} minimumFontScale={0.45}>{player.nickname}</Label>
        <Label size={width * 0.067}>{practice ? 'Övning' : score}</Label>
        {isHost && canPause && !paused ? <Pressable accessibilityLabel="Pausa spelet" accessibilityRole="button" onPress={() => send('pause')}
          testID="nara-pause" style={styles.pause}><View style={styles.bar} /><View style={styles.bar} /></Pressable> : null}
      </View>
      {editing ? <>
        <Arrive style={styles.readout}>
          <Label size={width * 0.06}>{limit ? 'Radera för att ändra' : practice ? 'Prova med 57' : 'Gissa 0–100'}</Label>
          <Label display size={width * (practice ? 0.21 : 0.31)} maxFontSizeMultiplier={1.04}
            testID="nara-value" accessibilityLiveRegion="polite">{digits || '–'}</Label>
          {!practice && <Label size={width * 0.058}>{state.unit}{seconds <= 5 ? ' · ' + seconds + ' s' : ''}</Label>}
        </Arrive>
        <Pad width={width} change={change} />
        <View style={[styles.actions, { marginTop: width * 0.045 }]}>
          {action('lock', practice ? 'Prova svaret' : 'Lås svar', digits && (practice || seconds > 0) ? lock : undefined)}
          {practice && action('ready', 'Hoppa över övningen', ready, true)}
        </View>
      </> : personal ? <Animated.View style={[styles.flex, { opacity: fade }]} testID={practice ? 'nara-trial' : 'nara-answer'}>
        <Arrive style={styles.center}>
          {portrait(!!me.best || delta === -10)}
          {!practice && title(guess === undefined ? 'Tiden är ute' : delta === -10 ? 'Mitt i prick!' :
            delta + (guess < correct! ? ' för lågt' : ' för högt'))}
          <View style={styles.ticket}>
            <View style={styles.duo}>
              {['Du gissade', 'Rätt svar'].map((label, i) => <View style={[styles.half, i === 1 && styles.divider]} key={label}>
                <Label color={ink.cream} size={width * 0.055}>{label}</Label>
                <Label color={ink.cream} display size={width * 0.158} testID={i ? 'nara-correct' : 'nara-value'}>
                  {i ? correct : guess ?? '–'}
                </Label>
              </View>)}
            </View>
            <Label color={delta === -10 ? ink.sealed : ink.cream} display size={width * (delta === -10 ? 0.116 : 0.07)}>
              {delta === -10 ? 'Bonus  −10 p' : signed(delta!) + ' p'}
            </Label>
            {practice && <Label size={width * 0.052} color={ink.cream}>{delta === -10 ? 'Mitt i prick ger −10 p.' :
              delta + ' steg från rätt svar.'}</Label>}
          </View>
          <View style={styles.note}><Label size={width * 0.056}>{practice ? 'Övningen räknas inte.' : 'Lägst poäng vinner.'}</Label></View>
        </Arrive>
        {practice ? <View style={styles.actions}>
          {action('ready', 'Jag är redo', ready)}
          {action('retry', 'Prova igen', () => { setTrial(undefined); setDigits(''); }, true)}
        </View> : paused && isHost ? action('resume', 'Fortsätt', () => send('resume')) : advance}
      </Animated.View> : <View style={styles.center} testID="nara-locked">
        {portrait(false)}
        <Arrive style={styles.ticket}>
          <Label size={width * 0.06} color={ink.cream}>{practice ? 'Du är redo' : guess === undefined ? 'Tiden är ute' : 'Svar låst'}</Label>
          {!practice && <Label color={ink.cream} display size={width * 0.22}>{guess ?? '–'}</Label>}
          {!practice && state.unit && <Label size={width * 0.06} color={ink.cream}>{state.unit}</Label>}
          {practice && <Label color={ink.cream} size={width * 0.075}>{practiceStatus(seats, props.players)}</Label>}
        </Arrive>
        {title('Titta på tv:n')}
        {practice && isHost && action('start', 'Starta direkt', () => send('start'))}
      </View>}
    </>
  );
}

export function PhoneScreen(props: Props) {
  return <Motion><PhoneRound {...props} /></Motion>;
}

function PhoneRound(props: Props) {
  const screen = useWindowDimensions();
  const { safeAreaInsets: i, state } = props;
  const top = (i?.top ?? 0) + (props.hostChromeInsetTop ?? 0) + 10;
  const bottom = (i?.bottom ?? 0) + (props.hostChromeInsetBottom ?? 0) + 16;
  const height = screen.height - top - bottom;
  const width = Math.min(442, screen.width - 36 - (i?.left ?? 0) - (i?.right ?? 0), Math.max(252, height / 1.98));
  return <View style={styles.screen} testID="nara-phone">
    <Sky />
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ alignItems: 'center', paddingTop: top, paddingBottom: bottom }}>
      <View style={{ width, minHeight: Math.max(height, 502), height: Math.max(height, width * 1.98, 502) }}>
        <Controller key={[state.match, state.round, state.phase === 'practice'].join(':')} props={props} width={width} />
      </View>
    </ScrollView>
  </View>;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: ink.sky },
  flex: { flex: 1 },
  identity: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  name: { flex: 1 },
  pause: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', minWidth: 44, height: 44,
    backgroundColor: 'rgba(255,250,238,0.5)', borderRadius: 13, gap: 5 },
  bar: { height: 19, width: 5, borderRadius: 2, backgroundColor: ink.navy },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 14 },
  title: { width: '100%' },
  readout: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 3 },
  ticket: { backgroundColor: ink.navy, borderRadius: 18, padding: 15, width: '100%', gap: 9 },
  duo: { flexDirection: 'row' },
  half: { flex: 1, alignItems: 'center' },
  divider: { borderLeftWidth: 1, borderColor: ink.muted },
  note: { paddingVertical: 9, paddingHorizontal: 14, backgroundColor: ink.cream, borderRadius: 11 },
  actions: { gap: 9 },
  crown: { position: 'absolute', top: '-33%', alignSelf: 'center' },
});
