import type { AvatarId, GameModule } from '@huddle/domain';
import { playroomColors, playroomPhone } from '@huddle/design-tokens';
import { GAME_REGISTRY } from '@huddle/game-registry';
import { PlayroomButton, PlayroomGameCover, PlayroomPressable, PlayroomText } from '@huddle/ui/native';
import { StyleSheet, View, useWindowDimensions } from 'react-native';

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
  onChoose: (game: GameModule) => void;
  onSuggest: (gameId: string | null) => void;
};

export function PickerScreen({ you, host, hostName, roster, busy, failure, selected, onClose, onChoose, onSuggest }: PickerProps) {
  const compact = useWindowDimensions().height < 680;
  const fits = ({ metadata: { playerRange: { min, max } } }: GameModule) => roster.length >= min && roster.length <= max;
  const sorted = [...GAME_REGISTRY].sort((a, b) => Number(fits(b)) - Number(fits(a)));
  return (
    <PhoneFrame testID="phone-game-picker" footer={
      <PlayroomButton prominent={!compact} variant="raised" label={host ? 'Back to room' : 'Done'} onPress={onClose} testID="picker-back" />
    }>
      <PhoneTopBar you={you} />
      <PlayroomText style={compact ? playroomPhone.type.heading : playroomPhone.type.hero}>{host ? 'Choose a game' : 'Your pick'}</PlayroomText>
      <PlayroomText color="muted" style={compact ? playroomPhone.type.label : styles.note}>
        {host ? 'Hearts show guest picks.' : 'Tap one game. ' + (hostName ?? 'The host') + ' decides.'}
      </PlayroomText>
      <View testID="phone-game-shelf">
        {sorted.map(game => {
          const { id, title, playerRange } = game.metadata;
          const votes = roster.filter(p => !p.host && p.suggestion === id).length;
          const picked = selected === id;
          const allowed = roster.length <= playerRange.max;
          const range = !allowed ? 'Max ' + playerRange.max + ' · ' + roster.length + ' here'
            : playerRange.min + '–' + playerRange.max + ' players';
          const info = game.metadata.language + ' · ~' + game.metadata.estimatedMinutes + ' min';
          return (
            <PlayroomPressable key={id} accessibilityRole="button" accessibilityState={{ selected: picked }}
              accessibilityLabel={title + ', ' + range + ', ' + info + ', ' + game.metadata.tagline + ', ' + votes + (votes === 1 ? ' pick' : ' picks')}
              onPress={() => host ? onChoose(game) : onSuggest(picked ? null : id)} disabled={(!allowed && (host || !picked)) || busy !== null}
              style={[styles.game, compact && styles.compact]} testID={'picker-' + id}>
              <PlayroomGameCover gameId={id} height={compact ? 53 : 76} style={styles.icon} />
              <View style={styles.name}>
                <PlayroomText style={compact ? styles.smallTitle : playroomPhone.type.title} numberOfLines={1} adjustsFontSizeToFit>{title}</PlayroomText>
                <PlayroomText color={allowed ? 'muted' : 'gold'} style={playroomPhone.type.label}>{range}</PlayroomText>
                <PlayroomText color="muted" style={playroomPhone.type.caption}>{info}</PlayroomText>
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
  compact: { minHeight: 86, gap: 5 },
  smallTitle: { ...playroomPhone.type.title, fontSize: 21, lineHeight: 24 },
  icon: { width: '20%' },
  note: { ...playroomPhone.type.body, fontSize: 20, lineHeight: 27 },
  name: { flex: 1, gap: 3 },
  heart: { fontSize: 26 },
});
