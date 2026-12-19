import { singleGame, roundSummary } from '@huddle/game-registry';
import { ROOM_PLAYER_CAP } from '@huddle/domain';
import { playroomColors, playroomEasing, playroomMotion, playroomPhone } from '@huddle/design-tokens';
import {
  PlayroomAvatar,
  PlayroomButton,
  PlayroomPill,
  PlayroomGameCover,
  PlayroomText,
  PlayroomPressable,
} from '@huddle/ui/native';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, Keyframe, ReduceMotion } from 'react-native-reanimated';

import { rosterRowControls, type lobbyStanding, type RosterSeat } from '../../features/room';
import type { PlayerSession } from '../../platform/session';
import type { BusyAction } from '../use-room-action';
import { InviteAction } from './invite';
import { PhoneFrame, PhoneNotice, PhoneTopBar } from './phone-frame';

type LobbyScreenProps = {
  readonly session: PlayerSession;
  readonly returned?: boolean;
  readonly welcoming?: boolean;
  readonly roster: readonly RosterSeat[];
  readonly standing: ReturnType<typeof lobbyStanding>;
  readonly busy: BusyAction;
  readonly failure?: string;
  readonly success?: string;
  readonly onInvite?: () => void;
  readonly onStandard?: () => void;
  readonly onSetup: () => void;
  readonly onManage: (seat: RosterSeat) => void;
  readonly onLeave: () => void;
};

export function LobbyScreen(props: LobbyScreenProps) {
  const { session, roster, standing, busy, failure, success, onSetup, onLeave, returned, welcoming } = props;
  const me = roster.find((seat) => seat.playerId === session.playerId);
  const avatarId = me?.avatar ?? session.avatar;
  const you = { nickname: me?.nickname ?? session.nickname, avatarId };

  const game = singleGame?.metadata;
  const host = standing.hostNickname ?? 'The host';
  return (
    <PhoneFrame
      testID="phone-lobby"
      footer={
        <>
          {standing.youAreHost ? (
            <>
              {game ? <PlayroomButton variant="raised" icon="tune" label="Settings" onPress={onSetup}
                disabled={busy !== null} busy={busy === 'select'} testID="open-game-picker" /> : null}
              <PlayroomButton
                icon={game ? 'play' : undefined}
                label={game ? (returned ? 'Play ' + game.title + ' again' : 'Start ' + game.title) : 'Choose a game'}
                onPress={props.onStandard ?? onSetup}
                busy={busy === 'browse' || busy === 'finalize'}
                disabled={busy !== null}
                testID={game ? 'standard-round' : 'open-game-picker'}
              />
            </>
          ) : null}
          <PlayroomButton label="Leave room" variant="link" onPress={onLeave} busy={busy === 'leave'} testID="leave-room" />
        </>
      }
    >
      <PhoneTopBar you={{ ...you, nickname: standing.youAreHost ? you.nickname + ' · Host' : you.nickname }} />
      <InviteAction onPress={props.onInvite} />
      <View style={styles.focus}>
        {standing.youAreHost && singleGame ? (
          <>
            <PlayroomGameCover gameId={singleGame.metadata.id} height={108} style={styles.poster} />
            <PlayroomText style={playroomPhone.type.hero}>{singleGame.metadata.title}</PlayroomText>
            <PlayroomText style={styles.detail} color="muted">{roundSummary(singleGame)}</PlayroomText>
          </>
        ) : (
          <>
            <View style={styles.guest}><PlayroomAvatar avatarId={avatarId} size={146} /></View>
            <PlayroomText style={playroomPhone.type.heading}>{welcoming ? 'You’re in!' : you.nickname}</PlayroomText>
            <PlayroomText style={styles.detail} color="muted" testID="guest-lobby-host">
              {standing.youAreHost ? 'Choose a game for the room.' : host + ' is hosting. You can tap ready once the game is set.'}
            </PlayroomText>
          </>
        )}
      </View>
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
  detail: { ...playroomPhone.type.body, textAlign: 'center' },
  guest: { backgroundColor: playroomColors.blue, borderRadius: 20, alignItems: 'center', width: '100%', paddingVertical: 10 },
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
