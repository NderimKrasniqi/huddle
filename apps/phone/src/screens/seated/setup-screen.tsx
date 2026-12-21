import {
  settingsFrom,
  type GameModule,
  type GameSettings,
  type GameSettingsMode,
} from '@huddle/domain';
import { roundDetails } from '@huddle/game-registry';
import { playroomPhone } from '@huddle/design-tokens';
import {
  PlayroomGameCover,
  PlayroomButton,
  PlayroomText,
} from '@huddle/ui/native';
import * as Haptics from 'expo-haptics';
import { useState } from 'react';
import { View } from 'react-native';

import { settingsControls } from '../../features/game-picker';
import type { BusyAction } from '../use-room-action';
import type { SetupView } from '../../platform/room-client';
import { PhoneFrame, PhoneNotice, PhoneTopBar } from './phone-frame';
import { OptionSheet, Segment, SettingControlView } from './setup-controls';
import { setupStyles as styles } from './setup-styles';

export function GameSettingsScreen({ count, module, setup, current, fromGames, busy, failure, onApply, onBack }: {
  count: number;
  module: GameModule;
  setup?: SetupView | null;
  current: boolean;
  fromGames: boolean;
  busy: BusyAction;
  failure?: string;
  onApply: (mode: GameSettingsMode, settings: GameSettings) => Promise<void>;
  onBack: () => void;
}) {
  const { metadata, settingsSchema, settingsPresentation } = module;
  const presets = settingsPresentation?.presets;
  const standard = presets?.find(item => item.mode === 'standard');
  const [mode, setMode] = useState<GameSettingsMode>(setup?.mode ?? 'standard');
  const [settings, setSettings] = useState<GameSettings>(() => settingsFrom(settingsSchema, setup?.settings ?? standard?.settings));
  const [sheet, setSheet] = useState<string>();
  const { minutes } = roundDetails(module, settings);
  const over = count > metadata.playerRange.max;
  const controls = settingsControls(settingsSchema, settings, settingsPresentation);
  const control = controls.find(item => item.key === sheet);

  function chooseMode(next: GameSettingsMode) {
    void Haptics.selectionAsync();
    setMode(next);
    if (next !== 'custom') setSettings(settingsFrom(settingsSchema, presets?.find(item => item.mode === next)?.settings));
  }

  return (
    <PhoneFrame testID="phone-game-setup" footer={
      <PlayroomButton prominent disabled={over} label={current ? 'Apply settings' : 'Choose ' + metadata.title}
        onPress={() => void onApply(mode, settings)} busy={busy === 'configure'} testID="apply-settings" />
    }>
      <PhoneTopBar back={{ label: fromGames ? 'Games' : 'Room', onPress: onBack, testID: 'setup-nav-back' }} />
      <View style={styles.blockHead}>
        <PlayroomGameCover gameId={metadata.id} height={72} style={styles.gameIcon} />
        <PlayroomText style={[playroomPhone.type.heading, styles.flex]} adjustsFontSizeToFit numberOfLines={1}>{metadata.title}</PlayroomText>
      </View>
      <View>
        <PlayroomText style={playroomPhone.type.label}>{metadata.tagline}</PlayroomText>
        <PlayroomText color="muted" style={playroomPhone.type.label} accessibilityLiveRegion="polite">
          {metadata.language + ' · About ' + minutes + ' min · ' + metadata.playerRange.min + '–' + metadata.playerRange.max + ' players'}
        </PlayroomText>
        {over && <PhoneNotice>{'There are ' + count + ' players. Go back and choose a game for everyone.'}</PhoneNotice>}
      </View>
      {presets?.length ? (
        <View style={styles.segmented} accessibilityRole="tablist">
          {presets.map(item => (
            <Segment key={item.mode} label={item.label} selected={mode === item.mode}
              onPress={() => chooseMode(item.mode)} testID={'setup-mode-' + item.mode} />
          ))}
          <Segment label="Custom" selected={mode === 'custom'} onPress={() => chooseMode('custom')} testID="setup-mode-custom" />
        </View>
      ) : null}
      <View testID="settings-summary">
        {controls.map(item => (
          <SettingControlView key={item.key} control={item} onOpenSheet={() => setSheet(item.key)} />
        ))}
      </View>
      {failure ? <PhoneNotice testID="setup-error">{failure}</PhoneNotice> : null}
      {control ? <OptionSheet
        control={control}
        onChoose={value => {
          chooseMode('custom');
          setSettings({ ...settings, [control.key]: value });
          setSheet(undefined);
        }}
        onClose={() => setSheet(undefined)}
      /> : null}
    </PhoneFrame>
  );
}
