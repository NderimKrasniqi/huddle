const fontFamilies = {
  regular: 'DMSans_500Medium',
  bold: 'DMSans_700Bold',
  extraBold: 'DMSans_800ExtraBold',
  black: 'DMSans_900Black',
} as const;

export const playroomColors = {
  canvas: '#141619',
  surface: '#202328',
  ink: '#FCFDFC',
  muted: '#BEC2CB',
  accent: '#DCFF43',
  raised: '#292D32',
  blue: '#2049ED',
  black: '#0C1012',
  white: '#FFFFFF',
  gold: '#FFDF47',
  border: '#42464C',
  success: '#ADF39E',
  successSurface: '#244632',
  danger: '#FFA2B5',
  dangerSurface: '#54242F',
  disabled: '#33373C',
} as const;

export const playroomScrim = 'rgba(0, 0, 0, 0.65)';
export const playroomButtonEdge = 'rgba(0, 0, 0, 0.18)';
export const playroomCoverColors: Readonly<Record<string, string>> = { trivia: 'transparent', soffpanelen: 'transparent', nara: 'transparent' };
export type PlayroomColor = keyof typeof playroomColors;

export const playroomFonts = {
  label: fontFamilies.bold,
  strong: fontFamilies.extraBold,
  heading: fontFamilies.black,
} as const;

export const playroomSpacing = [4, 8, 12, 16, 24, 32, 48, 64, 96] as const;

export const playroomRadii = {
  input: 16,
  button: 16,
  card: 28,
  pill: 999,
} as const;

export const playroomTv = {
  width: 1920,
  height: 1080,
  safeX: 96,
  safeY: 54,
  wordmarkHeight: 72,
  type: {
    caption: { fontFamily: fontFamilies.bold, fontSize: 24, lineHeight: 32 },
    body: { fontFamily: fontFamilies.regular, fontSize: 32, lineHeight: 42 },
    label: { fontFamily: fontFamilies.bold, fontSize: 32, lineHeight: 42 },
    title: { fontFamily: fontFamilies.extraBold, fontSize: 56, lineHeight: 64 },
    heading: { fontFamily: fontFamilies.black, fontSize: 84, lineHeight: 92 },
    hero: { fontFamily: fontFamilies.black, fontSize: 104, lineHeight: 112 },
    countdown: { fontFamily: fontFamilies.black, fontSize: 384, lineHeight: 400 },
    feature: { fontFamily: fontFamilies.black, fontSize: 76, lineHeight: 84 },
    go: { fontFamily: fontFamilies.black, fontSize: 200, lineHeight: 220 },
  },
  avatar: { row: 108, mini: 116 },
} as const;

export const playroomPhone = {
  gutter: 16,
  minTarget: 48,
  buttonHeight: 58,
  type: {
    caption: { fontFamily: fontFamilies.bold, fontSize: 14, lineHeight: 20 },
    body: { fontFamily: fontFamilies.regular, fontSize: 16, lineHeight: 24 },
    label: { fontFamily: fontFamilies.bold, fontSize: 16, lineHeight: 24 },
    title: { fontFamily: fontFamilies.extraBold, fontSize: 24, lineHeight: 30 },
    heading: { fontFamily: fontFamilies.black, fontSize: 32, lineHeight: 38 },
    hero: { fontFamily: fontFamilies.black, fontSize: 40, lineHeight: 46 },
    codeTile: { fontFamily: fontFamilies.black, fontSize: 44, lineHeight: 50 },
    display: { fontFamily: fontFamilies.black, fontSize: 64, lineHeight: 72 },
    countdown: { fontFamily: fontFamilies.black, fontSize: 120, lineHeight: 130 },
  },
  avatar: { tile: 48 },
} as const;

export const playroomShadows = {
  card: {
    shadowColor: playroomColors.black,
    shadowOpacity: 0.06,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
} as const;

export const playroomMotion = {
  press: 100,
  pressScale: 0.97,
  transition: 180,
  entrance: 240,
  entranceTravel: 12,
  highlight: 600,
  tick: 1000,
} as const;

export const playroomEasing = {
  out: [0.23, 1, 0.32, 1],
} as const;
