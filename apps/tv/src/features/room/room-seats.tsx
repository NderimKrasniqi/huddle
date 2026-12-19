import type { AvatarId } from '@huddle/domain';
import { playroomColors, playroomFonts, playroomEasing, playroomMotion } from '@huddle/design-tokens';
import { PLAYROOM_ARTWORK, PlayroomAvatar, PlayroomText } from '@huddle/ui/native';
import { Image, StyleSheet, View } from 'react-native';
import Animated, { Easing, Keyframe, ReduceMotion } from 'react-native-reanimated';

const JOIN = new Keyframe({
  0: { opacity: 0, transform: [{ translateY: 22 }, { scale: 0.94 }] },
  100: { opacity: 1, transform: [{ translateY: 0 }, { scale: 1 }], easing: Easing.bezier(...playroomEasing.out) },
}).duration(playroomMotion.entrance).reduceMotion(ReduceMotion.System);

export type RoomInvitationPlayer = {
  readonly id: string;
  readonly name: string;
  readonly avatarId: AvatarId;
  readonly host?: boolean;
  readonly away?: boolean;
  readonly ready?: boolean;
};

export function Seat({ player, arriving }: {
  readonly player?: RoomInvitationPlayer;
  readonly arriving?: boolean;
}) {
  if (!player) return (
    <View style={styles.seat}>
      <View style={styles.slot}>
        <PlayroomText maxFontSizeMultiplier={1} style={styles.plus}>+</PlayroomText>
      </View>
      <PlayroomText style={styles.open}>Open</PlayroomText>
    </View>
  );
  return (
    <View style={[styles.seat, arriving && styles.preview]}>
      <Animated.View entering={JOIN} style={styles.portrait}>
        <View>
          <PlayroomAvatar avatarId={player.avatarId} size={194} away={player.away} ready={!player.away && player.ready} />
          {player.away || arriving ? (
            <PlayroomText maxFontSizeMultiplier={1.1} style={styles.tag}>{arriving ? 'Joining' : 'Away'}</PlayroomText>
          ) : null}
        </View>
        <View style={styles.label}>
          {player.host ? <Image source={PLAYROOM_ARTWORK.props.crown} style={styles.crown} resizeMode="contain" /> : null}
          <PlayroomText numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.55} style={styles.name}>
            {player.name || 'Player'}
          </PlayroomText>
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  seat: { width: '20%', height: 276, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 10 },
  portrait: { width: '100%', alignItems: 'center' },
  label: { height: 60, maxWidth: '100%', flexDirection: 'row', alignItems: 'center', gap: 10 },
  name: { fontFamily: playroomFonts.heading, fontSize: 44, flexShrink: 1 },
  crown: { width: 44, height: 38 },
  slot: { width: 144, height: 144, borderRadius: 72, borderWidth: 5, borderColor: playroomColors.white,
    borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center', opacity: 0.6, marginVertical: 25 },
  plus: { fontSize: 88, lineHeight: 96 },
  open: { fontSize: 38, lineHeight: 60, opacity: 0.76 },
  preview: { opacity: 0.72 },
  tag: { position: 'absolute', bottom: 8, alignSelf: 'center', fontSize: 25, paddingHorizontal: 18,
    paddingVertical: 4, backgroundColor: playroomColors.black, borderRadius: 14, overflow: 'hidden' },
});
