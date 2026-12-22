import { roundDetails } from '@huddle/game-registry';
import { nameList, ROOM_PLAYER_CAP, type GameModule, type GameSettings, type GameSettingsMode } from '@huddle/domain';
import { playroomColors, playroomEasing, playroomMotion, playroomPhone } from '@huddle/design-tokens';
import {
  PlayroomAvatar,
  PlayroomButton,
  PlayroomPill,
  PlayroomGameCover,
  PlayroomText,
  PlayroomPressable,
} from '@huddle/ui/native';
import { useState } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import Animated, { cubicBezier, useReducedMotion } from 'react-native-reanimated';

import { rosterRowControls, type lobbyStanding, type RosterSeat } from '../../features/room';
import type { SetupView } from '../../platform/room-client';
import { PickerScreen } from './picker-screen';
import { GameSettingsScreen } from './setup-screen';
import type { PlayerSession } from '../../platform/session';
import type { BusyAction } from '../use-room-action';
import { RoomActions } from './invite';
import { PhoneFrame, PhoneNotice, PhoneTopBar } from './phone-frame';

type LobbyScreenProps = {
  readonly session: PlayerSession;
  readonly game: GameModule;
  readonly setup?: SetupView | null;
  readonly onConfigure: (gameId: string, mode: GameSettingsMode, settings: GameSettings) => Promise<boolean>;
  readonly onSuggest: (gameId: string | null) => void;
  readonly roster: readonly RosterSeat[];
  readonly standing: ReturnType<typeof lobbyStanding>;
  readonly busy: BusyAction;
  readonly failure?: string;
  readonly success?: string;
  readonly onInvite?: () => void;
  readonly initialPicker: boolean;
  readonly onStart: () => void;
  readonly onTransfer: (seat: RosterSeat) => void;
  readonly onRemove: (seat: RosterSeat) => void;
  readonly onLeave: () => void;
};

type Page = 'home' | 'games' | 'players' | { playerId: RosterSeat['playerId'] } | { game: GameModule; from: 'games' | 'home' };

export function LobbyScreen(props: LobbyScreenProps) {
  const { session, roster, standing, busy, failure, success, onLeave, game, setup } = props;
  const [page, setPage] = useState<Page>(props.initialPicker ? 'games' : 'home');
  const { height, width, fontScale } = useWindowDimensions();
  const me = roster.find(seat => seat.playerId === session.playerId);
  const host = standing.youAreHost;
  const nickname = me?.nickname ?? session.nickname;
  const you = { nickname: host ? nickname + ' · Host' : nickname, avatarId: me?.avatar ?? session.avatar };
  const home = () => setPage('home');
  const players = () => setPage('players');
  const settings = setup?.gameId === game.metadata.id ? setup.settings : undefined;
  const details = roundDetails(game, settings);
  const { min, max } = game.metadata.playerRange;
  const needed = min - roster.length;
  const over = roster.length > max;
  const votes = roster.filter(p => !p.host && p.suggestion).length;
  const change = votes ? 'Change game · ' + votes + (votes === 1 ? ' pick' : ' picks') : 'Change game';
  const away = roster.filter(seat => seat.away).map(seat => seat.nickname);
  const tall = height >= 780;
  const compact = height < 660;
  const seatStyle = fontScale > 1.3 ? styles.largeTextSeat : styles.seat;
  if (page === 'games') {
    return <PickerScreen you={you} host={host} hostName={standing.hostNickname} roster={roster} busy={busy} failure={failure}
      selected={me?.suggestion} onClose={home} onSuggest={props.onSuggest}
      onChoose={choice => setPage({ game: choice, from: 'games' })} />;
  }
  if (typeof page === 'object' && 'game' in page) {
    const current = page.game.metadata.id === game.metadata.id;
    return <GameSettingsScreen count={roster.length} module={page.game} current={current} fromGames={page.from === 'games'}
      setup={current ? setup : undefined} busy={busy} failure={failure} onBack={() => setPage(page.from)}
      onApply={async (mode, draft) => {
        if (await props.onConfigure(page.game.metadata.id, mode, draft)) home();
      }} />;
  }
  if (page === 'home') {
    return (
      <PhoneFrame testID="phone-lobby" contentStyle={compact && styles.compact} footer={
        host && over ? (
          <PlayroomButton prominent={tall} label={'Choose a game for ' + roster.length} onPress={() => setPage('games')}
            disabled={busy !== null} testID="open-game-picker" />
        ) : host ? (
          <>
            <PlayroomButton prominent={tall} variant="raised" label={change} onPress={() => setPage('games')}
              disabled={busy !== null} testID="open-game-picker" />
            <PlayroomButton prominent={tall} variant="raised" icon="tune" label="Settings" testID="game-settings"
              onPress={() => setPage({ game, from: 'home' })} disabled={busy !== null} />
            <PlayroomButton prominent={tall} icon="play" label={'Start ' + game.metadata.title} onPress={props.onStart}
              busy={busy === 'start'} disabled={busy !== null || needed > 0 || away.length > 0} testID="standard-round" />
          </>
        ) : <PlayroomButton prominent={tall} label="Suggest a game" onPress={() => setPage('games')} testID="suggest-game" />
      }>
        <PhoneTopBar you={you} />
        <RoomActions code={session.code} count={roster.length} onPlayers={players} onInvite={props.onInvite} />
        <View style={[styles.focus, compact && styles.compactFocus]}>
          <PlayroomGameCover gameId={game.metadata.id} height={Math.min(width * 0.34, height * (compact ? 0.13 : 0.17), 162)} style={styles.poster} />
          <PlayroomText numberOfLines={1} adjustsFontSizeToFit style={compact ? playroomPhone.type.heading : playroomPhone.type.hero}>
            {game.metadata.title}
          </PlayroomText>
          <PlayroomText style={[styles.summary, compact && styles.compactSummary]} numberOfLines={1} adjustsFontSizeToFit>{details.main}</PlayroomText>
          <PlayroomText style={[styles.detail, compact && playroomPhone.type.label]} color="muted">{details.extra || game.metadata.tagline}</PlayroomText>
          {over ? (
            <PlayroomText style={styles.detail} color="accent" accessibilityLiveRegion="polite" testID="game-over-capacity">
              {roster.length + ' in room · Max ' + max + ' for this game'}
            </PlayroomText>
          ) : away.length > 0 ? (
            <PlayroomText style={styles.detail} color="accent" accessibilityLiveRegion="polite">
              {'Reconnecting: ' + nameList(away) + '.'}
            </PlayroomText>
          ) : needed > 0 ? <PlayroomText style={styles.detail} color="accent">
            {'Waiting for ' + needed + ' more ' + (needed === 1 ? 'player' : 'players')}
          </PlayroomText> : null}
          {!host ? (
            <PlayroomText color="muted" style={styles.guestInfo} testID="guest-lobby-host">
              {(standing.hostNickname ?? 'The host') + ' is hosting.'}
            </PlayroomText>
          ) : null}
        </View>
        {failure ? <PhoneNotice testID="phone-lifecycle-error">{failure}</PhoneNotice> : null}
        {success ? <PlayroomPill tone="success" testID="phone-lifecycle-success">{success}</PlayroomPill> : null}
      </PhoneFrame>
    );
  }
  if (typeof page === 'object' && host) {
    const player = roster.find(seat => seat.playerId === page.playerId && !seat.host);
    if (player) {
      return <ManagePlayerScreen player={player} busy={busy} onBack={players}
        onTransfer={seat => { players(); props.onTransfer(seat); }}
        onRemove={seat => { players(); props.onRemove(seat); }} />;
    }
  }
  return (
    <PhoneFrame key={fontScale} testID="phone-room-options" footer={
      <PlayroomButton label="Leave room" variant="link" onPress={onLeave} busy={busy === 'leave'} testID="leave-room" />
    }>
      <PhoneTopBar you={you} back={{ label: 'Room', onPress: home }} />
      <View style={styles.roomHeader} testID="phone-room-code-tiles">
        <PlayroomText style={playroomPhone.type.title}>{`Players ${roster.length}/${ROOM_PLAYER_CAP}`}</PlayroomText>
        <PlayroomText color="muted" style={playroomPhone.type.label}>{`Room ${session.code}`}</PlayroomText>
      </View>
      <View testID="room-faces" style={styles.faces}>
        {roster.map((seat) => {
          const manage = standing.youAreHost && rosterRowControls(seat).length > 0;
          const tile = <PlayerTile seat={seat} me={seat.playerId === session.playerId} manage={manage} compact={compact} />;
          return manage ? (
            <PlayroomPressable
              key={seat.playerId}
              style={seatStyle}
              onPress={() => setPage({ playerId: seat.playerId })}
              accessibilityRole="button"
              accessibilityLabel={`Manage ${seat.nickname}${seat.away ? ', away' : ''}`}
              testID={`manage-player-${seat.playerId}`}
            >
              {tile}
            </PlayroomPressable>
          ) : <View key={seat.playerId} style={seatStyle} testID={`lobby-player-${seat.playerId}`}>{tile}</View>;
        })}
      </View>
      {failure ? <PhoneNotice testID="phone-lifecycle-error">{failure}</PhoneNotice> : null}
      {success ? (
        <PlayroomPill tone="success" textStyle={playroomPhone.type.caption} testID="phone-lifecycle-success">
          {success}
        </PlayroomPill>
      ) : null}
    </PhoneFrame>
  );
}

const TILE_ARRIVAL = {
  animationName: {
    '0%': { opacity: 0, transform: [{ scale: 0.9 }] },
    '100%': { opacity: 1, transform: [{ scale: 1 }] },
  },
  animationDuration: playroomMotion.entrance,
  animationTimingFunction: cubicBezier(...playroomEasing.out),
};

function PlayerTile({ seat, me, manage, compact }: {
  readonly seat: RosterSeat;
  readonly me: boolean;
  readonly manage: boolean;
  readonly compact: boolean;
}) {
  const reduced = useReducedMotion();
  const status = [me && 'You', seat.host && 'Host', seat.away && 'Away'].filter(Boolean).join(' · ');
  return (
    <Animated.View style={[styles.tile, manage && styles.selectable, !reduced && TILE_ARRIVAL]}>
      <PlayroomAvatar outlined avatarId={seat.avatar} size={compact ? 40 : playroomPhone.avatar.tile} away={seat.away} />
      {manage ? <View style={styles.chevron} /> : null}
      <View style={styles.tileText}>
        <PlayroomText numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.78} style={styles.tileName}>{seat.nickname}</PlayroomText>
        {status ? <PlayroomText color={seat.host ? 'accent' : 'muted'} style={playroomPhone.type.caption}>{status}</PlayroomText> : null}
      </View>
    </Animated.View>
  );
}

type ManagePlayerScreenProps = {
  readonly player: RosterSeat;
  readonly busy: BusyAction;
  readonly onBack: () => void;
  readonly onTransfer: (seat: RosterSeat) => void;
  readonly onRemove: (seat: RosterSeat) => void;
};

function ManagePlayerScreen({ player, busy, onBack, onTransfer, onRemove }: ManagePlayerScreenProps) {
  const controls = rosterRowControls(player);
  const { height } = useWindowDimensions();
  return (
    <PhoneFrame
      testID="player-management-modal"
      footer={
        <>
          {controls.map((control) => (
            <View key={control.action} style={styles.action}>
              <PlayroomButton
                label={control.action === 'remove' ? 'Remove player' : control.label}
                variant={control.action === 'remove' ? 'destructive' : 'raised'}
                disabled={!control.enabled}
                busy={busy === control.action}
                onPress={() => (control.action === 'transfer' ? onTransfer(player) : onRemove(player))}
                accessibilityLabel={`${control.label} ${player.nickname}`}
                testID={`manage-${control.action}-${player.playerId}`}
              />
              {control.disabledBecause ? (
                <PlayroomText color="muted" style={[playroomPhone.type.caption, styles.center]}>
                  {control.disabledBecause}
                </PlayroomText>
              ) : null}
            </View>
          ))}
          <PlayroomButton label="Back to players" variant="link" onPress={onBack} disabled={busy !== null}
            accessibilityLabel="Cancel" testID="manage-cancel" />
        </>
      }
    >
      <PhoneTopBar back={{ label: 'Players', onPress: onBack, testID: 'manage-back' }} />
      <View style={styles.managed} testID="managed-player">
        <PlayroomAvatar outlined avatarId={player.avatar} size={Math.min(176, height * 0.235)} away={player.away} />
        <PlayroomText numberOfLines={2} adjustsFontSizeToFit style={[playroomPhone.type.hero, styles.center]}>
          {player.nickname}
        </PlayroomText>
        <View style={styles.presence}>
          <View style={[styles.dot, { backgroundColor: player.away ? playroomColors.border : playroomColors.success }]} />
          <PlayroomText style={playroomPhone.type.label}>{player.away ? 'Away' : 'Connected'}</PlayroomText>
        </View>
      </View>
    </PhoneFrame>
  );
}

const styles = StyleSheet.create({
  focus: { justifyContent: 'center', alignItems: 'center', gap: 8, minHeight: 225, flexGrow: 1 },
  compact: { gap: 8 },
  compactFocus: { gap: 4, minHeight: 0 },
  compactSummary: { fontSize: 20, lineHeight: 24 },
  detail: { ...playroomPhone.type.label, fontSize: 20, lineHeight: 27, textAlign: 'center' },
  summary: { ...playroomPhone.type.title, textAlign: 'center' },
  guestInfo: { textAlign: 'center', marginTop: 16 },
  roomHeader: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  poster: { width: '100%' },
  faces: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 8, marginHorizontal: -4 },
  seat: { width: '50%', paddingHorizontal: 4 },
  largeTextSeat: { width: '100%', paddingHorizontal: 4 },
  tile: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 5, paddingHorizontal: 8, borderRadius: 16, gap: 2 },
  selectable: { backgroundColor: playroomColors.surface },
  chevron: { position: 'absolute', top: 16, right: 16, width: 8, height: 8, borderTopWidth: 2, borderRightWidth: 2,
    borderColor: playroomColors.muted, transform: [{ rotate: '45deg' }] },
  tileText: { width: '100%', minHeight: 40, justifyContent: 'center', alignItems: 'center' },
  tileName: { ...playroomPhone.type.label, lineHeight: 20, textAlign: 'center', fontFamily: playroomPhone.type.title.fontFamily },
  managed: {
    alignItems: 'center',
    gap: 8,
    flexGrow: 1,
    justifyContent: 'center',
  },
  presence: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  action: {
    gap: 6,
  },
  center: {
    textAlign: 'center',
  },
});
