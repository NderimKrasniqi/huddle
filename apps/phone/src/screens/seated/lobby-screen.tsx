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
import Animated, { Easing, Keyframe, ReduceMotion } from 'react-native-reanimated';

import { rosterRowControls, type lobbyStanding, type RosterSeat } from '../../features/room';
import type { SetupView } from '../../platform/room-client';
import { PickerScreen } from './picker-screen';
import { GameSettingsScreen } from './setup-screen';
import type { PlayerSession } from '../../platform/session';
import type { BusyAction } from '../use-room-action';
import { InviteAction } from './invite';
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
  readonly onStart: () => void;
  readonly onManage: (seat: RosterSeat) => void;
  readonly onLeave: () => void;
};

type Page = 'home' | 'games' | 'players' | { game: GameModule; from: 'games' | 'home' };

export function LobbyScreen(props: LobbyScreenProps) {
  const { session, roster, standing, busy, failure, success, onLeave, game, setup } = props;
  const [page, setPage] = useState<Page>('home');
  const { height, width } = useWindowDimensions();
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
  const away = roster.filter(seat => seat.away).map(seat => seat.nickname);
  const full = roster.length === ROOM_PLAYER_CAP;
  const tall = height >= 780;
  if (page === 'games') {
    return <PickerScreen you={you} host={host} hostName={standing.hostNickname} roster={roster} busy={busy} failure={failure}
      selected={me?.suggestion} onPlayers={players} onClose={home} onSuggest={props.onSuggest}
      onChoose={choice => setPage({ game: choice, from: 'games' })} />;
  }
  if (typeof page === 'object') {
    const current = page.game.metadata.id === game.metadata.id;
    return <GameSettingsScreen module={page.game} current={current} fromGames={page.from === 'games'}
      setup={current ? setup : undefined} busy={busy} failure={failure} onBack={() => setPage(page.from)}
      onApply={async (mode, draft) => {
        if (await props.onConfigure(page.game.metadata.id, mode, draft)) home();
      }} />;
  }
  if (page === 'home') {
    return (
      <PhoneFrame testID="phone-lobby" footer={
        host ? (
          <>
            <PlayroomButton prominent={tall} variant="raised" label="Change game" onPress={() => setPage('games')}
              disabled={busy !== null} testID="open-game-picker" />
            <PlayroomButton prominent={tall} variant="raised" icon="tune" label="Settings" testID="game-settings"
              onPress={() => setPage({ game, from: 'home' })} disabled={busy !== null} />
            <PlayroomButton prominent={tall} icon="play" label={'Start ' + game.metadata.title} onPress={props.onStart}
              busy={busy === 'start'} disabled={busy !== null || needed > 0 || roster.length > max || away.length > 0} testID="standard-round" />
          </>
        ) : <PlayroomButton prominent={tall} label="Suggest a game" onPress={() => setPage('games')} testID="suggest-game" />
      }>
        <PhoneTopBar you={you} onPlayers={players} />
        {host && (full ? <PlayroomText style={styles.full} color="accent">Room full</PlayroomText> : <InviteAction onPress={props.onInvite} />)}
        <View style={styles.focus}>
          <PlayroomGameCover gameId={game.metadata.id} height={Math.min(width * 0.34, height * 0.17, 162)} style={styles.poster} />
          <PlayroomText numberOfLines={1} adjustsFontSizeToFit style={playroomPhone.type.hero}>{game.metadata.title}</PlayroomText>
          <PlayroomText style={styles.summary} numberOfLines={1} adjustsFontSizeToFit>{details.main}</PlayroomText>
          <PlayroomText style={styles.detail} color="muted">{details.extra || game.metadata.tagline}</PlayroomText>
          {away.length > 0 ? (
            <PlayroomText style={styles.detail} color="accent" accessibilityLiveRegion="polite">
              {'Reconnecting: ' + nameList(away) + '.'}
            </PlayroomText>
          ) : needed > 0 ? <PlayroomText style={styles.detail} color="accent">
            {'Waiting for ' + needed + ' more ' + (needed === 1 ? 'player' : 'players')}
          </PlayroomText> : null}
          {!host ? (
            <View style={styles.guestInfo}>
              <PlayroomText color="muted" style={styles.center} testID="guest-lobby-host">
                {(standing.hostNickname ?? 'The host') + ' is hosting.'}
              </PlayroomText>
              <PlayroomText style={styles.code}>{session.code}</PlayroomText>
            </View>
          ) : null}
        </View>
        {failure ? <PhoneNotice testID="phone-lifecycle-error">{failure}</PhoneNotice> : null}
        {success ? <PlayroomPill tone="success" testID="phone-lifecycle-success">{success}</PlayroomPill> : null}
      </PhoneFrame>
    );
  }
  return (
    <PhoneFrame testID="phone-room-options" footer={
      <PlayroomButton label="Leave room" variant="link" onPress={onLeave} busy={busy === 'leave'} testID="leave-room" />
    }>
      <PhoneTopBar you={you} back={{ label: 'Room', onPress: home }} />
      <View style={styles.roomHeader} testID="phone-room-code-tiles">
        <PlayroomText style={playroomPhone.type.label} color="muted">{roster.length === ROOM_PLAYER_CAP ? 'Room full' : 'Room code'}</PlayroomText>
        <PlayroomText style={styles.code}>{session.code}</PlayroomText>
      </View>
      <View style={styles.players}>
        <PlayroomText style={playroomPhone.type.title}>Players</PlayroomText>
        <PlayroomText color="muted" style={playroomPhone.type.label}>{`${roster.length} / ${ROOM_PLAYER_CAP}`}</PlayroomText>
      </View>
      <View testID="room-faces">
        {roster.map((seat) => {
          const manage = standing.youAreHost && rosterRowControls(seat).length > 0;
          const tile = <PlayerTile seat={seat} me={seat.playerId === session.playerId} manage={manage} />;
          return manage ? (
            <PlayroomPressable
              key={seat.playerId}
              onPress={() => props.onManage(seat)}
              accessibilityRole="button"
              accessibilityLabel={`Manage ${seat.nickname}${seat.away ? ', away' : ''}`}
              testID={`manage-player-${seat.playerId}`}
            >
              {tile}
            </PlayroomPressable>
          ) : <View key={seat.playerId} testID={`lobby-player-${seat.playerId}`}>{tile}</View>;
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

const TILE_ARRIVAL = new Keyframe({
  0: { opacity: 0, transform: [{ scale: 0.9 }] },
  100: { opacity: 1, transform: [{ scale: 1 }], easing: Easing.bezier(...playroomEasing.out) },
})
  .duration(playroomMotion.entrance)
  .reduceMotion(ReduceMotion.System);

function PlayerTile({ seat, me, manage }: { readonly seat: RosterSeat; readonly me: boolean; readonly manage: boolean }) {
  return (
    <Animated.View entering={TILE_ARRIVAL} style={styles.tile}>
      <PlayroomAvatar avatarId={seat.avatar} size={playroomPhone.avatar.tile} host={seat.host} away={seat.away} />
      <View style={styles.tileText}>
        <PlayroomText numberOfLines={2} style={styles.tileName}>{seat.nickname}</PlayroomText>
        {seat.host || me || seat.away ? (
          <PlayroomText color="muted" style={playroomPhone.type.caption}>
            {[me && 'You', seat.host && 'Host', seat.away && 'Away'].filter(Boolean).join(' · ')}
          </PlayroomText>
        ) : null}
      </View>
      {manage ? <PlayroomText color="muted" style={playroomPhone.type.caption}>Manage</PlayroomText> : null}
    </Animated.View>
  );
}

type ManagePlayerScreenProps = {
  readonly player: RosterSeat;
  readonly you: { readonly nickname: string; readonly avatarId: RosterSeat['avatar'] };
  readonly busy: BusyAction;
  readonly onBack: () => void;
  readonly onTransfer: (seat: RosterSeat) => void;
  readonly onRemove: (seat: RosterSeat) => void;
};

export function ManagePlayerScreen({ player, you, busy, onBack, onTransfer, onRemove }: ManagePlayerScreenProps) {
  const controls = rosterRowControls(player);
  return (
    <PhoneFrame
      avatarId={you.avatarId}
      testID="player-management-modal"
      footer={<PlayroomButton label="Back to room" variant="link" onPress={onBack} disabled={busy !== null} accessibilityLabel="Cancel" testID="manage-cancel" />}
    >
      <PhoneTopBar back={{ label: 'Manage player', onPress: onBack }} you={you} />
      <View style={styles.managed} testID="managed-player">
        <PlayroomAvatar avatarId={player.avatar} size={176} away={player.away} />
        <PlayroomText numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6} style={playroomPhone.type.hero}>{player.nickname}</PlayroomText>
        <View style={styles.presence}>
          <View style={[styles.dot, { backgroundColor: player.away ? playroomColors.border : playroomColors.success }]} />
          <PlayroomText style={playroomPhone.type.label}>{player.away ? 'Away' : 'Connected'}</PlayroomText>
        </View>
      </View>
      <View style={styles.actions}>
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
      </View>
    </PhoneFrame>
  );
}

const styles = StyleSheet.create({
  focus: { justifyContent: 'center', alignItems: 'center', gap: 8, minHeight: 225, flexGrow: 1 },
  detail: { ...playroomPhone.type.label, fontSize: 20, lineHeight: 27, textAlign: 'center' },
  summary: { ...playroomPhone.type.title, textAlign: 'center' },
  full: { ...playroomPhone.type.title, textAlign: 'center', paddingVertical: 15, borderColor: playroomColors.border, borderTopWidth: 1, borderBottomWidth: 1 },
  guestInfo: { alignItems: 'center', gap: 7, marginTop: 16 },
  roomHeader: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  code: { ...playroomPhone.type.title, letterSpacing: 3 },
  poster: { width: '100%' },
  players: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 6 },
  tile: {
    flexDirection: 'row', alignItems: 'center', gap: 16, paddingVertical: 12,
    borderTopColor: playroomColors.border, borderTopWidth: StyleSheet.hairlineWidth,
  },
  tileText: { flex: 1 },
  tileName: { ...playroomPhone.type.label, fontFamily: playroomPhone.type.title.fontFamily },
  managed: {
    alignItems: 'center',
    gap: 8,
    marginTop: 36,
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
  actions: {
    gap: 12,
    marginTop: 24,
  },
  action: {
    gap: 6,
  },
  center: {
    textAlign: 'center',
  },
});
