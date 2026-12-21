import type { GameMetadata, GameSettingsPresentation, GameSettingsSchema } from '@huddle/domain';

export const metadata: GameMetadata = {
  id: 'studsgolf', title: 'Studsgolf', category: 'Sports', estimatedMinutes: 5,
  playerRange: { min: 2, max: 4 },
  language: 'Swedish',
  tagline: 'Aim together. Fewest strokes wins.',
};

export const settingsSchema: GameSettingsSchema = [
  {
    key: 'rounds', label: 'Holes', icon: 'count', defaultValue: '3',
    options: ['1', '2', '3'].map(value => ({ value, label: value })),
  },
  {
    key: 'seconds', label: 'Time per shot', icon: 'timer', unit: 'shot', defaultValue: '30',
    options: ['15', '30', '45'].map(value => ({ value, label: value + ' seconds', short: value })),
  },
  {
    key: 'sound', label: 'Sound effects', defaultValue: 'all',
    options: [
      { value: 'tv', label: 'TV only', short: 'TV sound' },
      { value: 'all', label: 'TV and phones', short: 'All sound' },
      { value: 'off', label: 'Off', short: 'Muted' },
    ],
  },
];

export const settingsPresentation: GameSettingsPresentation = {
  presets: [
    { mode: 'quick', label: 'Quick', settings: { rounds: '1', seconds: '15' } },
    { mode: 'standard', label: 'Standard', settings: { rounds: '3', seconds: '30' } },
  ],
};
