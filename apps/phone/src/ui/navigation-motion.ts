type PhoneStackAnimation = 'default' | 'fade' | 'slide_from_bottom';

export function phoneNavigationAnimations(
  reduceMotion: boolean | undefined,
): { readonly root: PhoneStackAnimation; readonly scan: PhoneStackAnimation } {
  return reduceMotion === false
    ? { root: 'default', scan: 'slide_from_bottom' }
    : { root: 'fade', scan: 'fade' };
}
