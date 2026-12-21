import type { GameMetadata, GameSettingsPresentation, GameSettingsSchema } from '@huddle/domain';

export const metadata: GameMetadata = {
  id: 'soffpanelen',
  title: 'Soffpanelen',
  playerRange: { min: 4, max: 10 },
  estimatedMinutes: 5,
  category: 'Party',
  language: 'Swedish', roundOverheadSeconds: 15,
  tagline: 'Vote in secret. Predict the most popular answer.',
};

export const settingsSchema: GameSettingsSchema = [
  {
    key: 'rounds', label: 'Questions', icon: 'count', defaultValue: '5',
    options: ['3', '5', '8'].map(value => ({ value, label: value })),
  },
  {
    key: 'seconds', label: 'Time to pick and guess', icon: 'timer', defaultValue: '45',
    options: ['30', '45', '60'].map(value => ({ value, label: value + ' seconds', short: value })),
  },
];

export const settingsPresentation: GameSettingsPresentation = {
  presets: [
    { mode: 'quick', label: 'Quick', settings: { rounds: '3', seconds: '30' } },
    { mode: 'standard', label: 'Standard', settings: { rounds: '5', seconds: '45' } },
  ],
};
