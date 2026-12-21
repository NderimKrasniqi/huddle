import type { GameMetadata, GameSettingsPresentation, GameSettingsSchema } from '@huddle/domain';

export const metadata: GameMetadata = {
  id: 'tornkampen', title: 'Tornkampen', category: 'Arcade', estimatedMinutes: 3,
  playerRange: { min: 2, max: 6 },
  language: 'Swedish', roundOverheadSeconds: 10,
  tagline: 'Time your drops. Tallest tower wins.',
};

export const settingsSchema: GameSettingsSchema = [
  { key: 'rounds', label: 'Rounds', icon: 'count', defaultValue: '3',
    options: ['1', '3', '5'].map(value => ({ value, label: value })) },
  { key: 'seconds', label: 'Round time', icon: 'timer', defaultValue: '45',
    options: [{ value: '45', label: '45 seconds', short: '45' }] },
  { key: 'pattern', label: 'Crane movement', icon: 'category', defaultValue: 'mixed', options: [
    { value: 'mixed', label: 'Mixed' }, { value: 'classic', label: 'Classic' },
    { value: 'accelerate', label: 'Acceleration' }, { value: 'hesitate', label: 'Hesitation' },
    { value: 'feint', label: 'Fake-out' },
  ] },
  { key: 'pace', label: 'Speed', icon: 'difficulty', defaultValue: 'fast', options: [
    { value: 'original', label: 'Original' }, { value: 'fast', label: 'Fast' }, { value: 'turbo', label: 'Turbo' },
  ] },
  { key: 'sound', label: 'Sound', defaultValue: 'all', options: [
    { value: 'tv', label: 'TV only', short: 'TV sound' },
    { value: 'all', label: 'TV and phones', short: 'All sound' },
    { value: 'off', label: 'Off', short: 'Muted' },
  ] },
];

export const settingsPresentation: GameSettingsPresentation = {
  customSettingKeys: ['rounds', 'pattern', 'pace', 'sound'],
  presets: [
    { mode: 'quick', label: 'Quick', settings: { rounds: '1', pace: 'fast', pattern: 'mixed' } },
    { mode: 'standard', label: 'Standard', settings: { rounds: '3', pace: 'fast', pattern: 'mixed' } },
  ],
};
