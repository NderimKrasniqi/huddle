import type { AvatarId, GameModule } from '@huddle/domain';
import { playroomColors, playroomPhone } from '@huddle/design-tokens';
import { GAME_REGISTRY } from '@huddle/game-registry';
import { PlayroomButton, PlayroomGameCover, PlayroomPressable, PlayroomText } from '@huddle/ui/native';
import { StyleSheet, View } from 'react-native';

import type { RosterSeat } from '../../features/room';
import type { BusyAction } from '../use-room-action';
import { PhoneFrame, PhoneNotice, PhoneTopBar } from './phone-frame';

type PickerProps = {
  you: { nickname: string; avatarId: AvatarId };
  host: boolean;
  hostName?: string;
  roster: readonly RosterSeat[];
  busy: BusyAction;
  failure?: string;
  selected?: string;
  onClose: () => void;
  onPlayers: () => void;
  onChoose: (game: GameModule) => void;
  onSuggest: (gameId: string | null) => void;
};

export function PickerScreen({ you, host, hostName, roster, busy, failure, selected, onClose, onPlayers, onChoose, onSuggest }: PickerProps) {
  return (
    <PhoneFrame testID="phone-game-picker" footer={
      <PlayroomButton prominent variant="raised" label={host ? 'Back to room' : 'Done'} onPress={onClose} testID="picker-back" />
    }>
      <PhoneTopBar you={you} onPlayers={onPlayers} />
      <PlayroomText style={playroomPhone.type.hero}>{host ? 'Choose a game' : 'Your pick'}</PlayroomText>
      <PlayroomText color="muted" style={styles.note}>
        {host ? 'Hearts show guest picks.' : 'Tap one game. ' + (hostName ?? 'The host') + ' decides.'}
      </PlayroomText>
      <View testID="phone-game-shelf">
        {GAME_REGISTRY.map(game => {
          const { id, title, playerRange } = game.metadata;
          const votes = roster.filter(p => !p.host && p.suggestion === id).length;
          const picked = selected === id;
          const allowed = roster.length <= playerRange.max;
          const range = playerRange.min + '–' + playerRange.max + ' players';
          return (
            <PlayroomPressable key={id} accessibilityRole="button" accessibilityState={{ selected: picked }}
              accessibilityLabel={title + ', ' + range + ', ' + votes + (votes === 1 ? ' pick' : ' picks')}
              onPress={() => host ? onChoose(game) : onSuggest(picked ? null : id)} disabled={!allowed || busy !== null}
              style={styles.game} testID={'picker-' + id}>
              <PlayroomGameCover gameId={id} height={76} style={styles.icon} />
              <View style={styles.name}>
                <PlayroomText style={playroomPhone.type.title} numberOfLines={1} adjustsFontSizeToFit>{title}</PlayroomText>
                <PlayroomText color={allowed ? 'muted' : 'gold'} style={playroomPhone.type.label}>{range}</PlayroomText>
              </View>
              <PlayroomText color="danger" style={styles.heart}>{(host ? votes : picked) ? '♥' : '♡'}</PlayroomText>
              <PlayroomText style={playroomPhone.type.title}>{votes}</PlayroomText>
              {host ? <PlayroomText color="muted" style={playroomPhone.type.heading}>›</PlayroomText> : null}
            </PlayroomPressable>
          );
        })}
      </View>
      {failure ? <PhoneNotice>{failure}</PhoneNotice> : null}
    </PhoneFrame>
  );
}

const styles = StyleSheet.create({
  game: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 104, borderBottomWidth: 1, borderColor: playroomColors.border },
  icon: { width: '20%' },
  note: { ...playroomPhone.type.body, fontSize: 20, lineHeight: 27 },
  name: { flex: 1, gap: 3 },
  heart: { fontSize: 26 },
});
