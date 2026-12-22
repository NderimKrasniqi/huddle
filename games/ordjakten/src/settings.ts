import type { GameMetadata, GameSettingsPresentation, GameSettingsSchema } from '@huddle/domain';

export const metadata: GameMetadata = {
  id: 'ordjakten', title: 'Ordjakten', category: 'Word game', estimatedMinutes: 4,
  playerRange: { min: 2, max: 10 },
  language: 'Swedish', roundOverheadSeconds: 12,
  tagline: 'Swipe to make words. Unique words score double.',
};

export const settingsSchema: GameSettingsSchema = [
  {
    key: 'side', label: 'Letter grid', icon: 'category', defaultValue: '5',
    options: ['4', '5', '6'].map(value => ({ value, label: value + '×' + value })),
  },
  {
    key: 'rounds', label: 'Rounds', icon: 'count', defaultValue: '3',
    options: ['1', '3', '5'].map(value => ({ value, label: value })),
  },
  {
    key: 'seconds', label: 'Time per round', icon: 'timer', defaultValue: '60',
    options: ['30', '60', '90'].map(value => ({ value, label: value + ' seconds', short: value })),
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
    { mode: 'quick', label: 'Quick', settings: { rounds: '1', seconds: '30', side: '5' } },
    { mode: 'standard', label: 'Standard', settings: { rounds: '3', seconds: '60', side: '5' } },
  ],
};
