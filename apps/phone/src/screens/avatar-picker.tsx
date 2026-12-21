import { AVATAR_IDS, type AvatarId } from '@huddle/domain';
import { playroomColors, playroomPhone } from '@huddle/design-tokens';
import { PlayroomAvatar, PlayroomPressable, PlayroomText } from '@huddle/ui/native';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

const PAGE_SIZE = 10;
const PAGE_COUNT = Math.ceil(AVATAR_IDS.length / PAGE_SIZE);

const avatarLabels: Record<AvatarId, string> = {
  fox: 'Lime star', 'green-alien': 'Pink flower', 'pink-bunny': 'Aqua ghost',
  'blue-robot': 'Yellow diamond', 'purple-owl': 'White square', 'yellow-robot': 'Pink crown',
  'red-robot': 'Lime heart', 'teal-bear': 'Aqua cloud', 'mint-cat': 'Yellow pixel', puppy: 'White butterfly',
  sun: 'Yellow sun', jelly: 'Pink jelly', cat: 'Aqua cat', moon: 'White moon', bolt: 'Lime lightning bolt',
  toast: 'White toast', clover: 'Lime clover', planet: 'Aqua planet', bow: 'Pink bow', bear: 'Yellow bear',
  gamepad: 'Lime gamepad', bunny: 'White rabbit', bell: 'Yellow bell', drop: 'Aqua drop', star: 'Pink star',
  candy: 'Yellow candy', apple: 'Lime apple', mushroom: 'Pink mushroom', note: 'Aqua music note', dice: 'White die',
};

type Props = {
  readonly value: AvatarId;
  readonly taken?: readonly AvatarId[];
  readonly onSelect: (candidate: AvatarId) => void;
};

export function AvatarPicker({ value, taken: takenAvatars, onSelect }: Props) {
  const [browsing, setBrowsing] = useState<number>();
  const page = browsing ?? Math.floor(AVATAR_IDS.indexOf(value) / PAGE_SIZE);
  const start = page * PAGE_SIZE;

  return (
    <View style={styles.picker}>
      <View style={styles.header}>
        <PlayroomText color="muted" style={[playroomPhone.type.label, styles.title]}>Choose your avatar</PlayroomText>
        <PageButton direction="previous" onPress={() => setBrowsing((page + PAGE_COUNT - 1) % PAGE_COUNT)} />
        <PlayroomText
          accessibilityLiveRegion="polite"
          accessibilityLabel={`Avatar page ${page + 1} of ${PAGE_COUNT}`}
          style={playroomPhone.type.caption}
        >
          {`${page + 1} / ${PAGE_COUNT}`}
        </PlayroomText>
        <PageButton direction="next" onPress={() => setBrowsing((page + 1) % PAGE_COUNT)} />
      </View>
      <View style={styles.grid} testID="identity-avatar-grid">
        {AVATAR_IDS.slice(start, start + PAGE_SIZE).map((candidate) => {
          const taken = takenAvatars?.includes(candidate) === true;
          const selected = candidate === value;
          return (
            <PlayroomPressable
              key={candidate}
              onPress={() => onSelect(candidate)}
              disabled={taken}
              accessibilityRole="button"
              accessibilityLabel={`${avatarLabels[candidate]}${taken ? ', taken' : ''}`}
              accessibilityState={{ selected, disabled: taken }}
              testID={`identity-avatar-${candidate}`}
              style={styles.cell}
            >
              <View>
                <View style={[styles.ring, selected ? styles.ringOn : null, taken ? styles.taken : null]}>
                  <PlayroomAvatar outlined avatarId={candidate} size={46} />
                </View>
                {selected ? (
                  <View style={styles.check}>
                    <View style={styles.tick} />
                  </View>
                ) : null}
                {taken ? (
                  <View style={[styles.check, styles.takenBadge]}>
                    <View style={styles.takenBar} />
                  </View>
                ) : null}
              </View>
            </PlayroomPressable>
          );
        })}
      </View>
    </View>
  );
}

function PageButton({ direction, onPress }: { readonly direction: 'previous' | 'next'; readonly onPress: () => void }) {
  const previous = direction === 'previous';
  return (
    <PlayroomPressable
      accessibilityRole="button"
      accessibilityLabel={previous ? 'Previous avatars' : 'Next avatars'}
      testID={`identity-avatar-${direction}`}
      onPress={onPress}
      style={styles.pageButton}
    >
      <View style={styles.disc}>
        <View style={[styles.chevron, previous ? styles.previous : styles.next]} />
      </View>
    </PlayroomPressable>
  );
}

const styles = StyleSheet.create({
  picker: { gap: 8 },
  header: { flexDirection: 'row', alignItems: 'center' },
  title: { flex: 1 },
  pageButton: { width: playroomPhone.minTarget, height: playroomPhone.minTarget, alignItems: 'center', justifyContent: 'center' },
  disc: { width: 36, height: 36, borderRadius: 18, backgroundColor: playroomColors.raised, alignItems: 'center', justifyContent: 'center' },
  chevron: { width: 10, height: 10, borderLeftWidth: 3, borderBottomWidth: 3, borderColor: playroomColors.ink },
  previous: { transform: [{ rotate: '45deg' }], marginLeft: 4 },
  next: { transform: [{ rotate: '225deg' }], marginRight: 4 },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 18,
  },
  cell: {
    width: '20%',
    minHeight: playroomPhone.minTarget,
    alignItems: 'center',
  },
  ring: {
    padding: 3,
    borderRadius: 16,
    borderWidth: 3,
    borderColor: 'transparent',
  },
  ringOn: {
    borderColor: playroomColors.accent,
  },
  taken: {
    opacity: 0.3,
  },
  check: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: playroomColors.canvas,
    backgroundColor: playroomColors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tick: {
    width: 5,
    height: 9,
    marginTop: -2,
    borderColor: playroomColors.surface,
    borderRightWidth: 2,
    borderBottomWidth: 2,
    transform: [{ rotate: '45deg' }],
  },
  takenBadge: {
    backgroundColor: playroomColors.muted,
  },
  takenBar: {
    width: 10,
    height: 2.5,
    borderRadius: 2,
    backgroundColor: playroomColors.surface,
  },
});
