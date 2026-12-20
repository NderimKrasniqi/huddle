import { roomJoinLink, ROOM_PLAYER_CAP, type LanJoin } from '@huddle/domain';
import { playroomColors, playroomPhone } from '@huddle/design-tokens';
import { PLAYROOM_ARTWORK, PlayroomButton, PlayroomPressable, PlayroomText } from '@huddle/ui/native';
import { create } from 'qrcode';
import { useMemo } from 'react';
import { Image, StyleSheet, useWindowDimensions, View } from 'react-native';
import { PhoneFrame, PhoneNotice, PhoneTopBar, type PhoneTopBarProps } from './phone-frame';

export function InviteAction({ onPress }: { readonly onPress?: () => void }) {
  if (!onPress) return null;
  return (
    <PlayroomPressable onPress={onPress} accessibilityRole="button" testID="expand-tv-code" style={styles.action}>
      <Image source={PLAYROOM_ARTWORK.props.scan} style={styles.icon} resizeMode="contain" accessible={false} />
      <PlayroomText color="accent" style={styles.enlarge} numberOfLines={1} adjustsFontSizeToFit>Enlarge QR on TV</PlayroomText>
    </PlayroomPressable>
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
  const left = ROOM_PLAYER_CAP - count;
  return (
    <PhoneFrame testID="host-invite" footer={<PlayroomButton prominent label="Show players" onPress={onClose} testID="show-players" />}>
      <PhoneTopBar you={you} />
      <View style={styles.content}>
        <PlayroomText style={playroomPhone.type.heading}>Scan to join</PlayroomText>
        <View style={styles.ticket}><JoinMatrix link={roomJoinLink(code, address)} /></View>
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
  enlarge: { ...playroomPhone.type.title, fontSize: 23, flexShrink: 1 },
  action: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', minHeight: 64, gap: 12,
    borderTopWidth: 1, borderBottomWidth: 1, borderColor: playroomColors.border },
  icon: { width: 25, height: 25, tintColor: playroomColors.accent },
  content: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', gap: 24 },
  ticket: { backgroundColor: playroomColors.white, borderRadius: 22, padding: 5, alignItems: 'center' },
  spots: { ...playroomPhone.type.label, textAlign: 'center' },
  run: { position: 'absolute', backgroundColor: playroomColors.black },
});
