import type { GameSetting, GameSettings, GameSettingsPresentation, GameSettingsSchema } from '@huddle/domain';

export type SettingControl = Pick<GameSetting, 'key' | 'label' | 'icon'> & {
  readonly options: readonly {
    readonly value: string;
    readonly label: string;
    readonly group?: string;
    readonly chosen: boolean;
  }[];
};

export function settingsControls(
  schema: GameSettingsSchema,
  settings: GameSettings,
  presentation?: GameSettingsPresentation,
): readonly SettingControl[] {
  const keys = presentation?.customSettingKeys;
  return schema
    .filter(setting => !keys || keys.includes(setting.key))
    .map(({ key, label, icon, options, defaultValue }) => {
      const allowed = presentation?.customOptions?.[key];
      const selected = settings[key] ?? defaultValue;
      return {
        key,
        label,
        icon,
        options: options
          .filter(option => !allowed || allowed.includes(option.value))
          .map(option => ({ value: option.value, label: option.label, group: option.group, chosen: selected === option.value })),
      };
    });
}
