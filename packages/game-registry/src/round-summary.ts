import type { GameModule, GameSettings } from '@huddle/contracts';

export function roundDetails(game: GameModule, settings?: GameSettings) {
  const values = new Map<string, string>();
  for (const setting of game.settingsSchema) {
    const value = settings?.[setting.key] ?? setting.defaultValue;
    const option = setting.options.find(item => item.value === value);
    const label = option?.label ?? value;
    switch (setting.icon) {
      case 'count': values.set('count', label + ' ' + (setting.unit ?? setting.label.toLowerCase())); break;
      case 'timer': values.set('timer', option?.short ? option.short + 's each' : label); break;
      case 'category': values.set('category', label); break;
      default: values.set(setting.key, option?.short ?? label);
    }
  }
  const combine = (items: (string | undefined)[]) => items.filter(Boolean).join(' · ');
  const main = combine([values.get('count'), values.get('timer')]);
  const category = values.get('category');
  const more = [...values].filter(([key]) => !['count', 'timer', 'category'].includes(key)).map(([, value]) => value);
  return { main, extra: combine([category, ...more]), summary: combine([main, category]) };
}

export function roundSummary(game: GameModule, settings?: GameSettings): string {
  return roundDetails(game, settings).summary;
}
