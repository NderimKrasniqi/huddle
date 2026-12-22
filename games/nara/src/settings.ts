import type { GameMetadata, GameSettingsPresentation, GameSettingsSchema } from '@huddle/domain';

export const metadata: GameMetadata = {
  id: 'nara',
  title: 'Nära!',
  playerRange: { min: 1, max: 10 },
  estimatedMinutes: 9,
  category: 'Party',
  language: 'Swedish', roundOverheadSeconds: 9,
  tagline: 'Guess from 0 to 100. Lowest score wins.',
};

export const settingsSchema: GameSettingsSchema = [
  {
    key: 'rounds', label: 'Questions', icon: 'count', defaultValue: '14',
    options: ['7', '14', '21'].map(value => ({ value, label: value })),
  },
  {
    key: 'seconds', label: 'Time to guess', icon: 'timer', defaultValue: '30',
    options: ['15', '30', '45'].map(value => ({ value, label: value + ' seconds', short: value })),
  },
  {
    key: 'points', label: 'TV scores', icon: 'results', defaultValue: 'round',
    options: [
      { value: 'round', label: 'After each question', short: 'Round points' },
      { value: 'final', label: 'Final only' },
    ],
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
    { mode: 'quick', label: 'Quick', settings: { rounds: '7', seconds: '15' } },
    { mode: 'standard', label: 'Standard', settings: { rounds: '14', seconds: '30' } },
  ],
};
