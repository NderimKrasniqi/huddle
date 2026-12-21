import { playroomPhone } from '@huddle/design-tokens';
import {
  PlayroomButton,
  PlayroomSettingIcon,
  PlayroomSheet,
  PlayroomText,
  PlayroomPressable,
} from '@huddle/ui/native';
import { Fragment } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { SettingControl } from '../../features/game-picker';
import { setupStyles as styles } from './setup-styles';

export function SettingControlView({ control, onOpenSheet }: {
  control: SettingControl;
  onOpenSheet: () => void;
}) {
  const chosen = control.options.find(option => option.chosen);
  return (
    <PlayroomPressable
      onPress={onOpenSheet}
      accessibilityRole="button"
      accessibilityLabel={control.label + ', ' + chosen?.label}
      testID={'setup-row-' + control.key}
      style={styles.row}
    >
      <PlayroomText color="muted" style={styles.rowLabel}>{control.label}</PlayroomText>
      <PlayroomText style={styles.summaryValue}>{chosen?.label}</PlayroomText>
      <PlayroomText style={styles.chevron}>⌄</PlayroomText>
    </PlayroomPressable>
  );
}

export function Segment({
  label,
  selected,
  onPress,
  testID,
}: {
  readonly label: string;
  readonly selected: boolean;
  readonly onPress: () => void;
  readonly testID?: string;
}) {
  return (
    <PlayroomPressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      testID={testID}
      style={[styles.segment, selected ? styles.segmentOn : null]}
    >
      <PlayroomText color={selected ? 'ink' : 'muted'} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={playroomPhone.type.caption}>
        {label}
      </PlayroomText>
    </PlayroomPressable>
  );
}

export function OptionSheet({
  control,
  onChoose,
  onClose,
}: {
  readonly control: SettingControl;
  readonly onChoose: (value: string) => void;
  readonly onClose: () => void;
}) {
  const insets = useSafeAreaInsets();
  return (
    <PlayroomSheet onClose={onClose} bottomInset={insets.bottom} testID={`setup-sheet-${control.key}`}>
      <View style={styles.blockHead}>
        <PlayroomSettingIcon icon={control.icon} size={34} />
        <PlayroomText style={playroomPhone.type.heading}>{control.label}</PlayroomText>
      </View>
      <ScrollView style={styles.options} contentContainerStyle={styles.optionList}>
        {control.options.map((option, i) => <Fragment key={option.value}>
          {option.group && option.group !== control.options[i - 1]?.group &&
            <PlayroomText accessibilityRole="header" style={playroomPhone.type.label}>{option.group}</PlayroomText>}
          <PlayroomPressable
            onPress={() => onChoose(option.value)}
            accessibilityRole="button"
            accessibilityState={{ selected: option.chosen }}
            testID={`setup-option-${control.key}-${option.value}`}
            style={[styles.option, option.chosen ? styles.optionOn : null]}
          >
            <PlayroomText style={[playroomPhone.type.label, styles.flex]}>{option.label}</PlayroomText>
            <View style={[styles.check, option.chosen ? styles.checkOn : null]}>
              {option.chosen ? <View style={styles.tick} /> : null}
            </View>
          </PlayroomPressable>
        </Fragment>)}
      </ScrollView>
      <PlayroomButton label="Done" onPress={onClose} />
    </PlayroomSheet>
  );
}
