import type { GameModule, GameSettings } from '@huddle/contracts';

export function roundDetails(game: GameModule, settings?: GameSettings) {
  const values = new Map<string, string>();
  let count = 1;
  let seconds = 0;
  let perShot = false;
  for (const setting of game.settingsSchema) {
    const value = settings?.[setting.key] ?? setting.defaultValue;
    const option = setting.options.find(item => item.value === value);
    const label = option?.label ?? value;
    switch (setting.icon) {
      case 'count': {
        count = Number(value);
        const unit = setting.unit ?? setting.label.toLowerCase();
        values.set('count', label + ' ' + (value === '1' ? unit.replace(/s$/, '') : unit));
        break;
      }
      case 'timer':
        seconds = Number(value);
        perShot = setting.unit === 'shot';
        values.set('timer', option?.short ? option.short + (perShot ? 's per shot' : 's each') : label);
        break;
      case 'category': values.set('category', label); break;
      default: values.set(setting.key, option?.short ?? label);
    }
  }
  const combine = (items: (string | undefined)[]) => items.filter(Boolean).join(' · ');
  const main = combine([values.get('count'), values.get('timer')]);
  const category = values.get('category');
  const more = [...values].filter(([key]) => !['count', 'timer', 'category'].includes(key)).map(([, value]) => value);
  const estimate = perShot ? count * (3 * (seconds || 25) + 10) : count * (seconds + (game.metadata.roundOverheadSeconds ?? 0));
  const minutes = estimate ? Math.max(1, Math.round(estimate / 60)) : game.metadata.estimatedMinutes;
  return { main, minutes, extra: combine([category, ...more]), summary: combine([main, category]) };
}

export function roundSummary(game: GameModule, settings?: GameSettings): string {
  return roundDetails(game, settings).summary;
}
