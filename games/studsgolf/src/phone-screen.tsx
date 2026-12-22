import type { PhoneGameScreenProps } from '@huddle/domain';
import { practiceStatus, AvatarPortrait, useCountdownSeconds, useOncePerKey } from '@huddle/ui/game-kit';
import { useEffect, useRef, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';

import { courses, holeIndex, shotName } from './course';
import { Button, Dial } from './dial';
import { useSounds } from './sounds';
import { beat, loweredLimit, nextPlayer, place, results, stamp, total, type Cue, type Event, type State } from './state';
import { Enter, HoleTransition, ink, Label, Motion, regions } from './theme';

type Props = PhoneGameScreenProps<State, Event>;
type Command = Exclude<Event['kind'], 'aim' | 'strike' | 'tick'>;
function send({ sendEvent, player, feedback, state }: Props, kind: Command) {
  feedback?.('select');
  sendEvent({ ...stamp(state), kind, playerId: player.playerId });
}

const reactions: Record<Cue['kind'], [string, string]> = {
  gate: ['Öppet!', 'Följ bollen på TV:n'],
  bank: ['Vallslag!', 'Guldräcket ger extra fart'],
  glass1: ['Isen sprack!', 'Följ bollen på TV:n'],
  glass2: ['Dubbelkross!', 'Båda väggarna är borta'],
  weak: ['Mer kraft!', 'Slå hårdare för att krossa isen'],
  bang: ['Dynamit!', 'En extra knuff framåt'],
  sky: ['Stjärnhopp!', 'Följ landningen på TV:n'],
  river: ['Med strömmen', 'Vattnet ger bollen fart'],
  crack: ['Isen brast!', 'Tillbaka till förra läget'],
  ice: ['Halka!', 'Bollen glider längre på isen'],
  sand: ['Sand!', 'Bollen tappar fart'],
  jump: ['Hopp!', 'Följ landningen på TV:n'],
  pipe: ['Genväg!', 'Titta på tunnelns utgång'],
  boost: ['Fartpil!', 'Bollen får extra fart'],
};

function useReaction({ state, clockRemainingMs, feedback }: Props, index: number) {
  const [cue, setCue] = useState<Cue['kind']>();
  const elapsed = state.flightMs - (clockRemainingMs ?? state.flightMs);
  const cues = state.seats[index]?.cues;
  const key = beat(state);
  useEffect(() => {
    if (!cues?.length) return;
    const timers = cues.map(({ at, kind }) => setTimeout(() => {
      setCue(kind);
      if (at >= elapsed - 100) feedback?.(kind === 'crack' ? 'error' : 'select');
    }, Math.max(0, at - elapsed)));
    return () => timers.forEach(t => clearTimeout(t));
  }, [key, cues, elapsed, feedback]);
  return cue && reactions[cue];
}

function Status({ props, index, width }: { props: Props; index: number; width: number }) {
  const { state: s, players, player } = props;
  const { active, practice, phase, seats } = s;
  const course = courses[holeIndex(s)]!;
  const reaction = useReaction(props, index);
  const lastCheer = useRef(0);
  function react(kind: 'cheer' | 'applaud') {
    if (Date.now() - lastCheer.current < 450) return;
    lastCheer.current = Date.now();
    send(props, kind);
  }
  const me = seats[index]!;
  const ball = seats[active]!;
  const person = (i: number) => players?.find(p => p.playerId === seats[i]?.playerId);
  const focus = person(active) ?? player;
  const next = nextPlayer(s);
  const name = person(next)?.nickname ?? '';
  const mine = active === index;
  const up = next === index;
  let title = mine ? reaction?.[0] ?? 'Bollen rullar' : focus.nickname + (phase === 'aim' ? ' siktar' : ' slår');
  let caption = mine ? reaction?.[1] ?? 'Följ bollen på TV:n' : 'Slag ' + s.turn + ' av ' + s.limit;
  let main = mine ? 'Slag ' + s.turn : me.sunk ? 'Du är i mål' : up ? 'Du står på tur'
    : next < 0 ? 'Sista slaget' : name + ' står på tur';
  let detail = mine ? course.name : me.sunk ? me.shots + ' slag' : up ? 'Gör dig redo' : 'Titta på TV:n';
  if (phase === 'stop') {
    title = ball.sunk ? shotName(course, ball.sunk) : s.timedOut ? 'Tiden ute' : ball.broke ? 'Isen brast!'
      : ball.wet ? course.world === 1 ? 'I ravinen!' : 'Plums!' : 'Bollen stannade';
    caption = loweredLimit(s) ? 'Första i mål! Nu max ' + s.limit + ' slag' : next < 0 ? 'Hålet är klart' : up ? 'Din tur nu' : name + ' står på tur';
  }
  if (practice) {
    title = me.ready ? 'Du är redo!' : phase === 'stop' ? title : 'Prova fritt';
    caption = me.ready ? 'Minst antal slag vinner' : 'Övningsslaget räknas inte';
    main = phase === 'aim' ? 'Övning' : 'Övningsslag';
    detail = practiceStatus(seats, players);
  }
  return <View style={styles.status} testID={'studsgolf-' + (phase === 'aim' ? 'waiting' : phase)}>
    <View style={{ width: width * 0.89, alignItems: 'center', paddingTop: width * 0.033 }}>
      <Label size={width * 0.083} color={ink.gold}>{title}</Label>
      <Label size={width * 0.054}>{caption}</Label>
    </View>
    <View style={styles.hero}>
      <Enter>
        <View style={{ alignItems: 'center', width: width * 0.9, gap: width * 0.024 }}>
          <AvatarPortrait avatarId={focus.avatar} displayName={focus.nickname} size={width * 0.38} />
          <Label size={width * 0.076} color={ink.gold}>{main}</Label>
          <Label size={width * 0.054}>{detail}</Label>
        </View>
      </Enter>
    </View>
    <View style={[styles.row, { width: width * 0.87, height: Math.max(48, width * 0.18) }]}>
      {practice ? me.ready ? props.isHost && phase === 'aim' &&
        <Button id="start" label="Starta direkt" width={width} press={() => send(props, 'skip')} /> : <Button id="ready" label="✓  Jag är redo" width={width} press={() => send(props, 'ready')} />
        : !mine && <>
          <Button id="cheer" label="♡ Heja!" width={width} press={() => react('cheer')} />
          <Button id="applaud" label="Snyggt!" width={width} dark={ink.pine} press={() => react('applaud')} />
        </>}
    </View>
  </View>;
}

function Summary({ props, index, width }: { props: Props; index: number; width: number }) {
  const { state: s, isHost, player, onEndGame, onCancelStart, onReplay, onReturnToRoom, onLeaveRoom, onOpenMenu } = props;
  const me = s.seats[index]!;
  const rank = place(s.seats, me);
  const tied = s.seats.some(p => p !== me && total(p) === total(me));
  const paused = s.pausedAt !== undefined;
  const final = s.phase === 'finished';
  const course = courses[holeIndex(s)]!;
  const away = props.players?.find(p => p.playerId === s.seats[s.active]?.playerId)?.away;
  const exit = isHost ? (s.practice ? onCancelStart : undefined) ?? onEndGame ?? onReturnToRoom
    : onLeaveRoom ?? onOpenMenu;
  const size = Math.max(48, width * 0.18);
  const action = (id: string, label: string, press?: () => void, primary = false) => press &&
    <View style={[styles.row, { width: width * 0.87, height: size }]}>
      <Button width={width} id={id} label={label} press={press} dark={primary ? undefined : ink.pine} />
    </View>;
  return <View style={[styles.status, { gap: width * 0.03 }]} testID={paused ? 'studsgolf-paused' : 'studsgolf-results'}>
    <View style={styles.hero}>
      <Enter>
        <View style={{ alignItems: 'center', width: width * 0.9, gap: width * 0.026 }}>
          <AvatarPortrait avatarId={player.avatar} displayName={player.nickname} size={width * 0.36} />
          {!paused && <Label size={width * 0.069}>{final && rank === 1 ? tied ? 'Delad seger!' : 'Du vann!' : 'Plats ' + rank}</Label>}
          <Label size={width * 0.11} color={ink.gold}>{paused ? 'Paus' : total(me) + ' slag'}</Label>
          <Label size={width * 0.055}>{course.name} · Par {course.par}</Label>
          {!paused && !me.sunk && <Label size={width * 0.05}>+1 straffslag ingår</Label>}
        </View>
      </Enter>
    </View>
    {isHost ? paused ? <>
      {action('resume', 'Fortsätt', () => send(props, 'resume'), true)}
      {s.phase === 'aim' && (s.practice || away)
        ? action('skip', s.practice ? 'Starta direkt' : 'Hoppa över slaget', () => send(props, 'skip'))
        : action('clock', s.seconds ? 'Stäng av tiden' : '20 s per slag', () => send(props, 'clock'))}
    </> : final ? action('again', 'Spela igen', onReplay, true)
      : action('next', 'Nästa bana  ›', () => send(props, 'next'), true)
      : <Label style={{ width: width * 0.9 }} size={width * 0.054}>{props.hostNickname ?? 'Värden'} styr spelet</Label>}
    {final && action('change', 'Byt spel', props.onChangeGame)}
    {action('room', isHost ? 'Till Huddle' : 'Lämna rummet', exit)}
  </View>;
}

function Controller(props: Props) {
  const { state: s, player, safeAreaInsets: insets, feedback } = props;
  const { phase, seats, turn, limit, practice } = s;
  const theme = regions[courses[holeIndex(s)]!.world];
  const screen = useWindowDimensions();
  const top = (insets?.top ?? 0) + (props.hostChromeInsetTop ?? 0);
  const bottom = (insets?.bottom ?? 0) + (props.hostChromeInsetBottom ?? 0) + 15;
  const height = Math.max(454, screen.height - top - bottom);
  const width = Math.min(458, screen.width - (insets?.left ?? 0) - (insets?.right ?? 0), height / 1.86);
  const index = seats.findIndex(p => p.playerId === player.playerId);
  const seat = seats[index];
  const mine = s.active === index;
  const active = phase === 'aim' && seat && !seat.ready && (practice || mine);
  const summary = results(s) || s.pausedAt !== undefined;
  const seconds = useCountdownSeconds(active ? props.clockRemainingMs : undefined, active ? s.seconds : 0, beat(s));
  const play = useSounds(s, props.createSound, index);
  const head = width * 0.235;
  useOncePerKey(seat?.sunk && mine && phase === 'stop' ? beat(s) : undefined, () => feedback?.('success'));
  useOncePerKey(!practice && active && !summary ? beat(s) : undefined, () => feedback?.('select'));
  useOncePerKey(mine && phase === 'stop' && seat?.wet ? beat(s) : undefined, () => feedback?.('error'));
  if (!seat) return <View style={styles.hero}><Label size={25}>Du är med i nästa spel</Label></View>;
  return <View style={[styles.root, { backgroundColor: theme.base }]} testID="studsgolf-phone">
    {!summary && <Image source={theme.felt} resizeMode="stretch" style={styles.felt} />}
    <ScrollView showsVerticalScrollIndicator={false} scrollEnabled={screen.height < 454 + top + bottom}
      contentContainerStyle={{ alignItems: 'center', paddingBottom: bottom }}>
      {summary ? <View style={{ width, height, marginTop: top }}>
        <Summary props={props} width={width} index={index} />
      </View> : <>
        <View style={[styles.header, { backgroundColor: theme.base, borderBottomColor: theme.trim, paddingTop: top, height: top + head }]}>
          <View style={[styles.row, { width: width * 0.87, gap: width * 0.033 }]}>
            <AvatarPortrait avatarId={player.avatar} displayName={player.nickname} size={width * 0.14} />
            <View style={{ flex: 1 }}>
              <Label align="left" size={width * 0.071}>{player.nickname}</Label>
              <Label align="left" color={ink.gold} size={width * 0.049}>
                {practice ? 'Övning' : seat.sunk ? 'I mål' : mine ? 'Slag ' + turn + ' av ' + limit : seat.shots + ' slag'}
              </Label>
            </View>
            <Pressable testID="studsgolf-pause" accessibilityLabel={props.isHost ? 'Pausa' : 'Lämna rummet'}
              accessibilityRole="button" onPress={props.isHost ? () => send(props, 'pause') : props.onOpenMenu}
              style={({ pressed }) => [styles.menu, { opacity: pressed ? 0.6 : 1, width: Math.max(46, width * 0.16),
                height: Math.max(46, width * 0.16) }]}>
              {props.isHost ? <><View style={styles.pause} /><View style={styles.pause} /></> : <Label size={24}>•••</Label>}
            </Pressable>
          </View>
        </View>
        <View style={{ width, height: height - head }}>
          {active ? <Dial props={props} width={width} index={index} key={beat(s)} seconds={seconds} play={play} />
            : <Status key={beat(s)} props={props} index={index} width={width} />}
        </View>
      </>}
    </ScrollView>
  </View>;
}

export function PhoneScreen(props: Props) {
  return <Motion><HoleTransition scene={props.state.match + ':' + props.state.round}>
    <Controller {...props} />
  </HoleTransition></Motion>;
}

const styles = StyleSheet.create({
  root: { flex: 1, overflow: 'hidden' },
  felt: { ...StyleSheet.absoluteFill, width: '100%', height: '100%' },
  header: { width: '100%', alignItems: 'center', justifyContent: 'center', borderBottomWidth: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  status: { flex: 1, alignItems: 'center' },
  hero: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  menu: { backgroundColor: '#FFFFFF1A', flexDirection: 'row', gap: 5, justifyContent: 'center', alignItems: 'center', borderRadius: 60 },
  pause: { backgroundColor: ink.cream, height: '32%', width: 5, borderRadius: 3 },
});
