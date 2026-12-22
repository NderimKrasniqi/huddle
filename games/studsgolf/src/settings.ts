import type { GameMetadata, GameSettingsPresentation, GameSettingsSchema } from '@huddle/domain';

import { courses, worlds } from './course';

export const metadata: GameMetadata = {
  id: 'studsgolf', title: 'Studsgolf', category: 'Sports', estimatedMinutes: 30,
  playerRange: { min: 2, max: 4 },
  language: 'Swedish',
  tagline: 'Take turns. Fewest strokes wins.',
};

export const settingsSchema: GameSettingsSchema = [
  {
    key: 'rounds', label: 'Holes', icon: 'count', defaultValue: '21',
    options: courses.map((_, i) => ({ value: String(i + 1), label: String(i + 1) })),
  },
  {
    key: 'start', label: 'Starting hole', icon: 'category', defaultValue: '19',
    options: courses.map(({ name, world }, i) => ({
      value: String(i + 1), label: (i + 1) + '. ' + name, group: worlds[world],
    })),
  },
  {
    key: 'seconds', label: 'Time per shot', icon: 'timer', unit: 'shot', defaultValue: '0',
    options: [
      { value: '0', label: 'No timer' },
      ...['15', '20', '30', '45'].map(value => ({ value, label: value + ' seconds', short: value })),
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
    { mode: 'quick', label: 'Quick', settings: { rounds: '3', start: '19', seconds: '0' } },
    { mode: 'standard', label: 'Standard', settings: { rounds: '21', start: '19', seconds: '0' } },
  ],
};
