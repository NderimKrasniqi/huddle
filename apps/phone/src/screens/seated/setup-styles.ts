import { playroomColors, playroomPhone, playroomRadii } from '@huddle/design-tokens';
import { StyleSheet } from 'react-native';

const RING = 220;

export const setupStyles = StyleSheet.create({
  gameIcon: { width: 72 },
  rowLabel: { ...playroomPhone.type.body, flex: 1, fontSize: 19, lineHeight: 25 },
  summaryValue: { ...playroomPhone.type.label, fontSize: 20, lineHeight: 26, textAlign: 'right', maxWidth: '55%' },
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
  blockHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  row: {
    flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 71, paddingVertical: 10,
    borderBottomWidth: 1, borderColor: playroomColors.border,
  },
  chevron: {
    fontSize: 24,
    lineHeight: 26,
  },
  options: { flexGrow: 0, flexShrink: 1 },
  optionList: { gap: 12 },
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
