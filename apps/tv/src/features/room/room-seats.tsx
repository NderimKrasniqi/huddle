import type { AvatarId } from '@huddle/domain';
import { playroomColors, playroomFonts } from '@huddle/design-tokens';
import { PLAYROOM_ARTWORK, PlayroomAvatar, PlayroomText } from '@huddle/ui/native';
import { Image, StyleSheet, View } from 'react-native';
import { StageEntrance } from '../../ui/native';

export type RoomInvitationPlayer = {
  readonly id: string;
  readonly name: string;
  readonly avatarId: AvatarId;
  readonly host?: boolean;
  readonly away?: boolean;
};

function crownPosition(avatar: AvatarId) {
  switch (avatar) {
    case 'fox':
    case 'sun':
    case 'drop':
    case 'star': return { left: 69, top: -32, transform: [{ rotate: '8deg' }] };
    case 'green-alien':
    case 'clover': return { left: 43, top: -31 };
    case 'yellow-robot':
    case 'red-robot':
    case 'puppy': return { left: 42, top: -24 };
    case 'purple-owl':
    case 'mint-cat': return { left: 73, top: -23 };
    case 'pink-bunny':
    case 'moon': return { left: 52, top: -27, transform: [{ rotate: '-16deg' }] };
    case 'blue-robot': return { left: 60, top: -28, transform: [{ rotate: '8deg' }] };
    case 'cat': return { left: 65, top: -13 };
    case 'bow': return { left: 28, top: -18 };
    case 'bear':
    case 'candy': return { left: 65, top: -21 };
    case 'gamepad': return { left: 48, top: -20 };
    case 'bunny': return { left: 68, top: 2, transform: [{ rotate: '5deg' }] };
    case 'apple': return { left: 93, top: -11 };
    case 'note': return { left: 99, top: -28, transform: [{ rotate: '13deg' }] };
    case 'dice': return { left: 84, top: -28 };
    default: return { left: 62, top: -26 };
  }
}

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
      <StageEntrance motion="join" style={styles.portrait}>
        <View style={styles.avatar}>
          <PlayroomAvatar avatarId={player.avatarId} size={194} away={player.away} />
          {player.host ? (
            <Image source={PLAYROOM_ARTWORK.props.crown} resizeMode="contain" accessibilityLabel="Host"
              style={[styles.crown, crownPosition(player.avatarId)]} />
          ) : null}
          {player.away || arriving ? (
            <PlayroomText maxFontSizeMultiplier={1.1} style={styles.tag}>{arriving ? 'Joining' : 'Away'}</PlayroomText>
          ) : null}
        </View>
        <View style={styles.label}>
          <PlayroomText numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.55} style={styles.name}>
            {player.name || 'Player'}
          </PlayroomText>
        </View>
      </StageEntrance>
    </View>
  );
}

const styles = StyleSheet.create({
  seat: { width: '20%', height: 276, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 10 },
  portrait: { width: '100%', alignItems: 'center' },
  avatar: { top: 10 },
  crown: { position: 'absolute', width: 58, height: 58, transform: [{ rotate: '-10deg' }] },
  label: { width: '100%', height: 60, justifyContent: 'center' },
  name: { fontFamily: playroomFonts.heading, fontSize: 44, textAlign: 'center' },
  slot: { width: 144, height: 144, borderRadius: 72, borderWidth: 5, borderColor: playroomColors.white,
    borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center', opacity: 0.6, marginVertical: 25 },
  plus: { fontSize: 88, lineHeight: 96 },
  open: { fontSize: 38, lineHeight: 60, opacity: 0.76 },
  preview: { opacity: 0.72 },
  tag: { position: 'absolute', bottom: 8, alignSelf: 'center', fontSize: 25, paddingHorizontal: 18,
    paddingVertical: 4, backgroundColor: playroomColors.black, borderRadius: 14, overflow: 'hidden' },
});
