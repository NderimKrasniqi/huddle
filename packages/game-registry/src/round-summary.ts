import type { GameModule, GameSettings } from '@huddle/contracts';

export function roundSummary(game: GameModule, settings?: GameSettings): string {
  const values = game.settingsSchema.map((setting) => {
    const value = settings?.[setting.key] ?? setting.defaultValue;
    const option = setting.options.find((item) => item.value === value);
    const label = option?.label ?? value;
    switch (setting.icon) {
      case 'count': return label + ' ' + (setting.unit ?? setting.label.toLowerCase());
      case 'timer': return option?.short ? option.short + 's each' : label;
      case 'category': return label;
      default: return undefined;
    }
  });
  return values.filter(Boolean).join('  ·  ');
}
