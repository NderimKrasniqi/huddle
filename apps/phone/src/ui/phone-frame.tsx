import type { AvatarId } from '@huddle/domain';
import { playroomColors, playroomEasing, playroomMotion, playroomPhone, playroomRadii, playroomShadows } from '@huddle/design-tokens';
import { PlayroomAvatar, PlayroomText, PlayroomWordmark } from '@huddle/ui/native';
import { useRef, useState, type ReactNode } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Animated, { cubicBezier, useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';


export type PhoneFrameProps = {
  readonly children: ReactNode;
  readonly avatarId?: AvatarId;
  readonly footer?: ReactNode;
  readonly contentStyle?: StyleProp<ViewStyle>;
  readonly animateEntrance?: boolean;
  readonly backdrop?: ReactNode;
  readonly testID?: string;
};

export function PhoneFrame({ children, footer, contentStyle, backdrop, testID, animateEntrance = true }: PhoneFrameProps) {
  const insets = useSafeAreaInsets();
  const reduced = useReducedMotion();
  const moreBelow = useMoreBelow();
  return (
    <View style={styles.screen} testID={testID}>
      {backdrop}
      <ScrollView
        contentContainerStyle={[styles.content, { paddingTop: insets.top + 8, paddingBottom: footer ? 16 : insets.bottom + 24 }]}
        showsVerticalScrollIndicator={false}
        testID="phone-frame-scroll"
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        scrollEventThrottle={32}
        onLayout={(event) => moreBelow.measure({ viewport: event.nativeEvent.layout.height })}
        onContentSizeChange={(_width, height) => moreBelow.measure({ content: height })}
        onScroll={(event: NativeSyntheticEvent<NativeScrollEvent>) => moreBelow.measure({ offset: event.nativeEvent.contentOffset.y })}
      >
        <Animated.View style={[styles.stepBody, contentStyle, animateEntrance && !reduced && STEP_ENTER]}>
          {children}
        </Animated.View>
      </ScrollView>
      {footer ? (
        <View style={[styles.footer, backdrop ? styles.footerClear : null, { paddingBottom: insets.bottom + 12 }]}>
          {moreBelow.value ? <ScrollFade /> : null}
          {footer}
        </View>
      ) : null}
    </View>
  );
}

function useMoreBelow() {
  const sizes = useRef({ viewport: 0, content: 0, offset: 0 });
  const [value, setValue] = useState(false);
  const measure = (next: Partial<{ viewport: number; content: number; offset: number }>) => {
    Object.assign(sizes.current, next);
    const { viewport, content, offset } = sizes.current;
    const hidden = viewport > 0 && content - (offset + viewport) > 4;
    setValue((current) => (current === hidden ? current : hidden));
  };
  return { value, measure };
}

const STEP_ENTER = {
  animationName: {
    '0%': { opacity: 0, transform: [{ translateY: playroomMotion.entranceTravel }] },
    '100%': { opacity: 1, transform: [{ translateY: 0 }] },
  },
  animationDuration: playroomMotion.entrance,
  animationTimingFunction: cubicBezier(...playroomEasing.out),
};

const FADE_STEPS = 8;
const FADE_STEP_HEIGHT = 4;

function ScrollFade() {
  return (
    <View style={styles.fade} pointerEvents="none" testID="phone-footer-fade">
      {Array.from({ length: FADE_STEPS }, (_unused, step) => (
        <View key={step} style={[styles.fadeBand, { opacity: (step + 1) / FADE_STEPS }]} />
      ))}
    </View>
  );
}

export type PhoneTopBarProps = {
  readonly back?: { readonly label: string; readonly onPress: () => void; readonly testID?: string };
  readonly you?: { readonly nickname: string; readonly avatarId: AvatarId; readonly roomCode?: string };
};

export function PhoneTopBar({ back, you }: PhoneTopBarProps) {
  const { width } = useWindowDimensions();
  const compact = width < 375;
  return (
    <View style={styles.topBar}>
      {back ? (
        <Pressable
          onPress={back.onPress}
          accessibilityRole="button"
          accessibilityLabel={back.label}
          hitSlop={12}
          testID={back.testID}
          style={styles.back}
        >
          <View style={styles.backChevron} />
          <PlayroomText style={playroomPhone.type.label}>{back.label}</PlayroomText>
        </Pressable>
      ) : (
        <PlayroomWordmark height={compact ? 30 : 43} />
      )}
      {you ? <YouChip {...you} compact={compact || !!you.roomCode || !!back} /> : null}
    </View>
  );
}

function YouChip({ nickname, avatarId, roomCode, compact }: NonNullable<PhoneTopBarProps['you']> & { compact: boolean }) {
  const room = roomCode ? ` in room ${roomCode.split('').join(' ')}` : '';
  return (
    <View style={styles.you} accessible accessibilityLabel={`You are ${nickname}${room}`} testID="phone-you-chip">
      <PlayroomAvatar outlined avatarId={avatarId} size={compact ? 36 : 46} />
      <PlayroomText numberOfLines={roomCode ? 3 : 2} adjustsFontSizeToFit minimumFontScale={0.75}
        style={[compact ? playroomPhone.type.caption : styles.player, styles.youName]}>
        {roomCode ? `${roomCode}\n${nickname}` : nickname}
      </PlayroomText>
    </View>
  );
}

export function PhoneCard({ children, style }: { readonly children: ReactNode; readonly style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function PhoneNotice({ children, testID }: { readonly children: string; readonly testID?: string }) {
  return (
    <PlayroomText color="danger" style={[playroomPhone.type.caption, styles.notice]} accessibilityRole="alert" testID={testID}>
      {children}
    </PlayroomText>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: playroomColors.canvas,
  },
  content: {
    flexGrow: 1,
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
    paddingHorizontal: playroomPhone.gutter + 4,
    gap: 16,
  },
  footer: {
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
    backgroundColor: playroomColors.canvas,
    paddingHorizontal: playroomPhone.gutter + 4,
    paddingTop: 8,
    gap: 10,
  },
  stepBody: {
    flexGrow: 1,
    gap: 16,
  },
  footerClear: {
    backgroundColor: 'transparent',
  },
  fade: {
    position: 'absolute',
    top: -FADE_STEPS * FADE_STEP_HEIGHT,
    left: 0,
    right: 0,
  },
  fadeBand: {
    height: FADE_STEP_HEIGHT,
    backgroundColor: playroomColors.canvas,
  },
  topBar: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  back: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 48,
    paddingLeft: 16,
    paddingRight: 16,
    borderRadius: playroomRadii.pill,
    backgroundColor: playroomColors.surface,
    ...playroomShadows.card,
  },
  backChevron: {
    width: 10,
    height: 10,
    borderLeftWidth: 3,
    borderBottomWidth: 3,
    borderColor: playroomColors.ink,
    transform: [{ rotate: '45deg' }],
  },
  you: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    maxWidth: '54%',
    flexShrink: 1,
  },
  player: { ...playroomPhone.type.title, fontSize: 20, lineHeight: 24 },
  youName: {
    minWidth: 0,
    flexShrink: 1,
    textAlign: 'right',
  },
  card: {
    borderRadius: playroomRadii.card,
    backgroundColor: playroomColors.surface,
    padding: 16,
    ...playroomShadows.card,
  },
  notice: {
    textAlign: 'center',
  },
});
