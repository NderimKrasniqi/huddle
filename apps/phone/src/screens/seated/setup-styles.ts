import { playroomColors, playroomPhone, playroomRadii } from '@huddle/design-tokens';
import { StyleSheet } from 'react-native';

const RING = 220;

export const setupStyles = StyleSheet.create({
  thumbSpacer: { flexGrow: 1, minHeight: 8 },
  guest: { gap: 8, backgroundColor: playroomColors.blue, borderRadius: 20, paddingVertical: 14, alignItems: 'center' },
  summaryRow: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 55, paddingVertical: 8 },
  summaryValue: { flexShrink: 1, textAlign: 'right', maxWidth: '55%' },
  flex: {
    flex: 1,
  },
  center: {
    textAlign: 'center',
  },
  segmented: {
    flexDirection: 'row',
    gap: 6,
    padding: 5,
    borderRadius: playroomRadii.input,
    backgroundColor: playroomColors.surface,
    borderWidth: 1,
    borderColor: playroomColors.border,
  },
  segment: {
    flex: 1,
    minHeight: playroomPhone.minTarget,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    paddingHorizontal: 4,
  },
  segmentOn: {
    backgroundColor: playroomColors.blue,
    borderWidth: 1,
    borderColor: playroomColors.border,
  },
  settings: {
    gap: 14,
  },
  block: {
    gap: 8,
  },
  blockHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingLeft: 12,
    paddingRight: 6,
    paddingVertical: 6,
    borderRadius: playroomRadii.input,
    backgroundColor: playroomColors.surface,
    borderWidth: 1,
    borderColor: playroomColors.border,
  },
  step: {
    width: playroomPhone.minTarget,
    height: playroomPhone.minTarget,
    borderRadius: 14,
    backgroundColor: playroomColors.raised,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepOff: {
    backgroundColor: playroomColors.disabled,
  },
  stepLabel: {
    fontSize: 26,
    lineHeight: 30,
  },
  stepValue: {
    ...playroomPhone.type.title,
    minWidth: 34,
    textAlign: 'center',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: playroomPhone.minTarget + 8,
    paddingHorizontal: 12,
    borderRadius: playroomRadii.input,
    backgroundColor: playroomColors.surface,
    borderWidth: 1,
    borderColor: playroomColors.border,
  },
  chevron: {
    fontSize: 24,
    lineHeight: 26,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: playroomPhone.minTarget,
    paddingHorizontal: 14,
    borderRadius: playroomRadii.input,
    backgroundColor: playroomColors.surface,
  },
  optionOn: {
    backgroundColor: playroomColors.raised,
    borderWidth: 1,
    borderColor: playroomColors.border,
  },
  check: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: playroomColors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkOn: {
    borderColor: playroomColors.accent,
    backgroundColor: playroomColors.accent,
  },
  tick: {
    width: 6,
    height: 11,
    marginTop: -2,
    borderColor: playroomColors.surface,
    borderRightWidth: 2.5,
    borderBottomWidth: 2.5,
    transform: [{ rotate: '45deg' }],
  },
  readyContext: {
    alignItems: 'center',
    gap: 10,
    marginTop: 8,
  },
  summary: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: playroomRadii.input,
    backgroundColor: playroomColors.surface,
    borderWidth: 1,
    borderColor: playroomColors.border,
  },
  countdown: {
    alignItems: 'stretch',
  },
  ring: {
    alignSelf: 'center',
    width: RING,
    height: RING,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 12,
  },
  number: {
    ...playroomPhone.type.countdown,
  },
  go: {
    ...playroomPhone.type.display,
    color: playroomColors.accent,
  },
});
