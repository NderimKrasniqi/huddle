import { roomJoinLink, ROOM_PLAYER_CAP, type LanJoin } from '@huddle/domain';
import { playroomColors, playroomPhone } from '@huddle/design-tokens';
import { PLAYROOM_ARTWORK, PlayroomButton, PlayroomPressable, PlayroomText } from '@huddle/ui/native';
import { create } from 'qrcode';
import { useMemo } from 'react';
import { Image, Platform, StyleSheet, useWindowDimensions, View } from 'react-native';
import { PhoneFrame, PhoneNotice, PhoneTopBar, type PhoneTopBarProps } from './phone-frame';

export function RoomActions({ count, code, onPlayers, onInvite }: {
  readonly count: number;
  readonly code: string;
  readonly onPlayers: () => void;
  readonly onInvite?: () => void;
}) {
  return (
    <View style={styles.actions}>
      <PlayroomPressable onPress={onPlayers} accessibilityRole="button" testID="room-options" style={styles.action}
        accessibilityLabel={`Players, ${count} of ${ROOM_PLAYER_CAP}, room options`}>
        <Image source={PLAYROOM_ARTWORK.props.players} style={styles.icon} resizeMode="contain" accessible={false} />
        <PlayroomText style={styles.label} numberOfLines={1} adjustsFontSizeToFit>{`Players ${count}/${ROOM_PLAYER_CAP}`}</PlayroomText>
        <View style={styles.arrow} />
      </PlayroomPressable>
      {onInvite ? (
        <PlayroomPressable onPress={onInvite} accessibilityRole="button" accessibilityLabel="Enlarge QR on TV"
          testID="expand-tv-code" style={[styles.action, styles.end]}>
          <Image source={PLAYROOM_ARTWORK.props.scan} style={[styles.icon, styles.scan]} resizeMode="contain" accessible={false} />
          <PlayroomText color="accent" style={styles.label} numberOfLines={1} adjustsFontSizeToFit>Enlarge QR</PlayroomText>
        </PlayroomPressable>
      ) : (
        <PlayroomText color="muted" style={styles.label} numberOfLines={1} adjustsFontSizeToFit>
          {count === ROOM_PLAYER_CAP ? 'Room full' : `Room ${code}`}
        </PlayroomText>
      )}
    </View>
  );
}

function JoinMatrix({ link }: { readonly link: string }) {
  const { width } = useWindowDimensions();
  const matrix = useMemo(() => create(link).modules, [link]);
  const unit = Math.max(1, Math.floor(Math.min(304, width - 72) / (matrix.size + 8)));
  const side = unit * (matrix.size + 8);
  const runs = useMemo(() => {
    const bars = [];
    for (let y = 0; y < matrix.size; y++) {
      let x = 0;
      while (x < matrix.size) {
        const start = x;
        while (x < matrix.size && matrix.data[y * matrix.size + x]) x++;
        if (x > start) bars.push(
          <View key={y * matrix.size + start} style={[styles.run, {
            left: (start + 4) * unit, top: (y + 4) * unit, height: unit, width: (x - start) * unit,
          }]} />,
        );
        x++;
      }
    }
    return bars;
  }, [matrix, unit]);
  return <View style={{ width: side, height: side }} accessible={false}>{runs}</View>;
}

export function InviteScreen({ code, address, count, onClose, failure, you }: {
  readonly you: NonNullable<PhoneTopBarProps['you']>;
  readonly code: string;
  readonly address?: LanJoin;
  readonly count: number;
  readonly onClose: () => void;
  readonly failure?: string;
}) {
  const controllerOrigin = Platform.OS === 'web' ? window.location.origin : undefined;
  const left = ROOM_PLAYER_CAP - count;
  return (
    <PhoneFrame testID="host-invite" footer={<PlayroomButton prominent label="Show players" onPress={onClose} testID="show-players" />}>
      <PhoneTopBar you={you} />
      <View style={styles.content}>
        <PlayroomText style={playroomPhone.type.heading}>Scan to join</PlayroomText>
        <View style={styles.ticket}><JoinMatrix link={roomJoinLink(code, address, controllerOrigin)} /></View>
        <PlayroomText color="accent" style={playroomPhone.type.display}>{code}</PlayroomText>
        <PlayroomText color="muted" style={styles.spots}>
          {(left === 1 ? '1 spot left' : left + ' spots left') + ' · Code enlarged on TV'}
        </PlayroomText>
        {failure ? <PhoneNotice>{failure}</PhoneNotice> : null}
      </View>
    </PhoneFrame>
  );
}

const styles = StyleSheet.create({
  actions: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12,
    borderTopWidth: 1, borderBottomWidth: 1, borderColor: playroomColors.border },
  action: { flexDirection: 'row', alignItems: 'center', minHeight: 56, flexShrink: 1, gap: 8 },
  end: { justifyContent: 'flex-end' },
  label: { ...playroomPhone.type.label, flexShrink: 1 },
  icon: { width: 22, height: 22 },
  scan: { tintColor: playroomColors.accent },
  arrow: { width: 8, height: 8, borderTopWidth: 2, borderRightWidth: 2, borderColor: playroomColors.muted, transform: [{ rotate: '45deg' }] },
  content: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', gap: 24 },
  ticket: { backgroundColor: playroomColors.white, borderRadius: 22, padding: 5, alignItems: 'center' },
  spots: { ...playroomPhone.type.label, textAlign: 'center' },
  run: { position: 'absolute', backgroundColor: playroomColors.black },
});
