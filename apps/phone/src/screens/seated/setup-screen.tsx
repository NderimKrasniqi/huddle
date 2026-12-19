import {
  settingOptionLabel,
  type AvatarId,
  type GameModule,
  type GameSettings,
  type GameSettingsMode,
} from '@huddle/domain';
import { playroomPhone } from '@huddle/design-tokens';
import {
  PlayroomGameCover,
  PlayroomButton,
  PlayroomHeading,
  PlayroomSettingIcon,
  PlayroomText,
} from '@huddle/ui/native';
import * as Haptics from 'expo-haptics';
import { useState } from 'react';
import { View } from 'react-native';

import type { RosterSeat } from '../../features/room';
import { settingsControls } from '../../features/game-picker/settings-choice';
import { setupModeLabel } from '../seated-phone-model';
import type { BusyAction } from '../use-room-action';
import { InviteAction } from './invite';
import { PhoneFrame, PhoneNotice, PhoneTopBar } from './phone-frame';
import { OptionSheet, Segment, SettingControlView } from './setup-controls';
import { CountdownScreen, ReadyScreen } from './setup-ready';
import { setupStyles as styles } from './setup-styles';

export type SetupScreenProps = {
  readonly module: GameModule;
  readonly setup: {
    readonly gameId: string;
    readonly settings: Record<string, string>;
    readonly mode: GameSettingsMode;
    readonly stage: 'configuring' | 'ready' | 'countdown';
    readonly readyPlayerIds: readonly string[];
    readonly countdownEndsAt?: number;
  };
  readonly roster: readonly RosterSeat[];
  readonly playerId: string;
  readonly you?: { readonly nickname: string; readonly avatarId: AvatarId };
  readonly youAreHost: boolean;
  readonly busy: BusyAction;
  readonly failure?: string;
  readonly onInvite?: () => void;
  readonly onConfigure: (mode: GameSettingsMode, settings: GameSettings) => void;
  readonly onFinalize: () => void;
  readonly onReopen: () => void;
  readonly onCancel: () => void;
  readonly onReady: () => void;
  readonly onStart: () => void;
  readonly onStop?: () => void;
  readonly onLeave: () => void;
};

export function SetupScreen(props: SetupScreenProps) {
  const { setup } = props;
  if (setup.stage === 'countdown' && setup.countdownEndsAt !== undefined) {
    return <CountdownScreen {...props} countdownEndsAt={setup.countdownEndsAt} />;
  }
  if (setup.stage === 'configuring') {
    return props.youAreHost ? <HostSetup {...props} /> : <GuestSetup {...props} />;
  }
  return <ReadyScreen {...props} />;
}

const MODES = ['quick', 'standard', 'custom'] as const;

function HostSetup({ module, setup, you, onInvite, busy, failure, onConfigure, onFinalize, onCancel }: SetupScreenProps) {
  const presentation = module.settingsPresentation;
  const settings = setup.settings;
  const controls = settingsControls(module.settingsSchema, setup.gameId, { gameId: setup.gameId, settings }, presentation);
  const [sheet, setSheet] = useState<string>();

  function chooseMode(mode: GameSettingsMode) {
    void Haptics.selectionAsync();
    const preset = presentation?.presets?.find((candidate) => candidate.mode === mode);
    onConfigure(mode, mode === 'custom' ? customSettings() : preset?.settings ?? defaults());
  }

  function choose(key: string, value: string) {
    void Haptics.selectionAsync();
    onConfigure('custom', { ...customSettings(), [key]: value });
  }

  function defaults(): GameSettings {
    return Object.fromEntries(
      module.settingsSchema.map((setting) => [setting.key, settings[setting.key] ?? setting.defaultValue]),
    );
  }

  function customSettings(): GameSettings {
    return Object.fromEntries(
      module.settingsSchema.map((setting) => {
        const visible = presentation?.customSettingKeys === undefined || presentation.customSettingKeys.includes(setting.key);
        const allowed = presentation?.customOptions?.[setting.key];
        const options = allowed === undefined ? setting.options : setting.options.filter((option) => allowed.includes(option.value));
        const current = visible ? settings[setting.key] : undefined;
        const selected =
          current !== undefined && options.some((option) => option.value === current)
            ? current
            : options[0]?.value ?? setting.defaultValue;
        return [setting.key, selected];
      }),
    );
  }

  const sheetControl = controls.find((control) => control.key === sheet);

  return (
    <PhoneFrame
      avatarId={you?.avatarId}
      testID="phone-game-setup"
      footer={
        <>
          <PlayroomButton label="Check who’s ready" onPress={onFinalize} busy={busy === 'finalize'} testID="lock-game-setup" />
        </>
      }
    >
      <PhoneTopBar back={{ label: 'Room', onPress: onCancel, testID: 'setup-nav-back' }} you={you} />
      <PlayroomHeading type={playroomPhone.type.heading}>{`Set up ${module.metadata.title}`}</PlayroomHeading>
      <InviteAction onPress={onInvite} />
      <View style={styles.segmented} accessibilityRole="tablist">
        {MODES.map((mode) => (
          <Segment
            key={mode}
            label={setupModeLabel(mode)}
            selected={setup.mode === mode}
            onPress={() => chooseMode(mode)}
            testID={`setup-mode-${mode}`}
          />
        ))}
      </View>
      {setup.mode !== 'custom' ? (
        <Summary module={module} settings={settings} />
      ) : <View style={styles.settings}>
        {controls.map((control) => {
          const setting = module.settingsSchema.find((candidate) => candidate.key === control.key);
          if (setting === undefined) return null;
          return (
            <SettingControlView
              key={control.key}
              setting={setting}
              control={control}
              onChoose={(value) => choose(control.key, value)}
              onOpenSheet={() => setSheet(control.key)}
            />
          );
        })}
      </View>}
      {failure ? <PhoneNotice testID="setup-error">{failure}</PhoneNotice> : null}
      {sheetControl ? (
        <OptionSheet
          setting={module.settingsSchema.find((candidate) => candidate.key === sheetControl.key)}
          control={sheetControl}
          onChoose={(value) => choose(sheetControl.key, value)}
          onClose={() => setSheet(undefined)}
        />
      ) : null}
    </PhoneFrame>
  );
}

function GuestSetup({ module, setup, roster, you, onLeave }: SetupScreenProps) {
  const host = roster.find((seat) => seat.host);
  return (
    <PhoneFrame
      avatarId={you?.avatarId}
      testID="phone-game-setup"
      footer={<PlayroomButton label="Leave room" variant="link" onPress={onLeave} accessibilityLabel="Leave room" testID="setup-leave" />}
    >
      <PhoneTopBar you={you} />
      <PlayroomGameCover gameId={module.metadata.id} height={174} />
      <PlayroomHeading type={playroomPhone.type.heading}>{`Setting up ${module.metadata.title}`}</PlayroomHeading>
      <PlayroomText color="muted" style={[playroomPhone.type.body, styles.center]}>
        {`${host?.nickname ?? 'The host'} is choosing the settings. You can tap ready next.`}
      </PlayroomText>
      <Summary module={module} settings={setup.settings} />
    </PhoneFrame>
  );
}

function Summary({ module, settings }: { readonly module: GameModule; readonly settings: GameSettings }) {
  return <View style={styles.summary} testID="setup-ready-summary">
    {module.settingsSchema.map((setting) => <View key={setting.key} style={styles.summaryRow}>
      <PlayroomSettingIcon icon={setting.icon} size={26} />
      <PlayroomText color="muted" style={[playroomPhone.type.caption, styles.flex]}>{setting.label}</PlayroomText>
      <PlayroomText style={[playroomPhone.type.label, styles.summaryValue]}>{settingOptionLabel(setting, settings[setting.key])}</PlayroomText>
    </View>)}
  </View>;
}
