import { COUNTDOWN_MS, nameList } from '@huddle/domain';
import { roundSummary } from '@huddle/game-registry';
import { playroomColors, playroomMotion, playroomPhone } from '@huddle/design-tokens';
import { PlayroomAvatar, PlayroomButton, PlayroomHeading, PlayroomGameCover, PlayroomText, useSystemReducedMotion } from '@huddle/ui/native';
import * as Haptics from 'expo-haptics';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { setupReadiness } from '../seated-phone-model';
import { InviteAction } from './invite';
import { PhoneFrame, PhoneNotice, PhoneTopBar } from './phone-frame';
import type { SetupScreenProps } from './setup-screen';
import { setupStyles as styles } from './setup-styles';

export function ReadyScreen({
  module,
  setup,
  roster,
  playerId,
  you,
  youAreHost,
  busy,
  failure,
  onInvite,
  onReopen,
  onReady,
  onStart,
  onLeave,
}: SetupScreenProps) {
  const { allReady, canStart, readyCount, currentReady } = setupReadiness({
    stage: setup.stage,
    playerRange: module.metadata.playerRange,
    roster,
    readyPlayerIds: setup.readyPlayerIds,
    playerId,
  });
  const awayCount = roster.filter((seat) => seat.away).length;
  const countInRange = roster.length >= module.metadata.playerRange.min && roster.length <= module.metadata.playerRange.max;
  const status =
    awayCount > 0
      ? `Reconnecting: ${nameList(roster.filter((seat) => seat.away).map((seat) => seat.nickname))}.`
      : !countInRange
        ? `Need ${module.metadata.playerRange.min}–${module.metadata.playerRange.max} players to start.`
        : allReady
          ? 'Everyone’s ready. You can start!'
          : `Waiting for ${nameList(roster.filter((seat) => !setup.readyPlayerIds.includes(seat.playerId)).map((seat) => seat.nickname))}.`;

  function raise() {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onReady();
  }

  return (
    <PhoneFrame
      testID="phone-game-setup"
      footer={
        <>
          {youAreHost ? <PlayroomButton variant="raised" icon="tune" label="Settings" onPress={onReopen} testID="setup-nav-back" /> : null}
          {youAreHost && currentReady ? (
            <PlayroomButton icon="play" label={roster.length > 1 ? 'Start countdown' : 'Start ' + module.metadata.title} onPress={onStart}
              disabled={!canStart || busy !== null} busy={busy === 'start'} testID="start-game" />
          ) : (
            <PlayroomButton label={currentReady ? 'I need a minute' : 'I’m ready'} onPress={raise}
              variant={currentReady ? 'raised' : 'primary'} busy={busy === 'ready'}
              accessibilityLabel={currentReady ? 'Mark not ready' : 'Mark ready'} testID="toggle-game-ready" />
          )}
          <PlayroomButton label="Leave room" variant="link" onPress={onLeave} testID="setup-leave" />
        </>
      }
    >
      <PhoneTopBar you={you && { avatarId: you.avatarId, nickname: you.nickname + (youAreHost ? ' · Host' : '') }} />
      <InviteAction onPress={onInvite} />
      {awayCount > 0 ? (
        <PlayroomText style={[playroomPhone.type.label, styles.center]} accessibilityLiveRegion="polite">{status}</PlayroomText>
      ) : null}
      <View style={styles.thumbSpacer} />
      {awayCount > 0 ? null : youAreHost ? <PlayroomGameCover gameId={module.metadata.id} height={110} /> : you ? (
        <View style={styles.guest}>
          <PlayroomAvatar avatarId={you.avatarId} size={170} ready={currentReady} />
          <PlayroomText style={playroomPhone.type.title}>{you.nickname}</PlayroomText>
        </View>
      ) : null}
      <View style={styles.readyContext} testID="ready-game-context">
        <PlayroomHeading type={playroomPhone.type.hero}>{module.metadata.title}</PlayroomHeading>
        <PlayroomText color="muted" style={[playroomPhone.type.body, styles.center]}>{roundSummary(module, setup.settings)}</PlayroomText>
      </View>
      <View style={styles.thumbSpacer} />
      <PlayroomText color="accent" style={[playroomPhone.type.title, styles.center]}>
        {readyCount + ' of ' + roster.length + ' ready'}
      </PlayroomText>
      {awayCount === 0 ? (
        <PlayroomText style={[playroomPhone.type.label, styles.center]} accessibilityLiveRegion="polite">
          {youAreHost ? status : currentReady ? 'You’re ready. Watch the TV.' : 'Tap ready when you’re set.'}
        </PlayroomText>
      ) : null}
      {failure ? <PhoneNotice testID="setup-error">{failure}</PhoneNotice> : null}
    </PhoneFrame>
  );
}

export function CountdownScreen({
  module,
  you,
  youAreHost,
  busy,
  failure,
  onReady,
  onStop,
  countdownEndsAt,
}: SetupScreenProps & { readonly countdownEndsAt: number }) {
  const seconds = useSecondsLeft(countdownEndsAt);
  const flash = useSharedValue(0);
  const reduceMotion = useSystemReducedMotion();
  useEffect(() => {
    if (seconds <= 0) {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      return;
    }
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  }, [seconds]);
  useEffect(() => {
    if (reduceMotion !== false || seconds <= 0) return;
    flash.set(0.35);
    flash.set(withTiming(0, { duration: playroomMotion.highlight }));
  }, [flash, seconds, reduceMotion]);
  const flashStyle = useAnimatedStyle(() => ({ opacity: flash.get() }));

  return (
    <PhoneFrame
      avatarId={you?.avatarId}
      testID="phone-game-countdown"
      footer={
        <PlayroomButton
          label={youAreHost ? 'Stop the countdown' : 'Wait, I’m not ready'}
          variant="link"
          onPress={youAreHost && onStop ? onStop : onReady}
          busy={busy === 'stop' || busy === 'ready'}
          testID="stop-countdown"
        />
      }
      contentStyle={styles.countdown}
      backdrop={
        you ? (
          <Animated.View
            pointerEvents="none"
            style={[StyleSheet.absoluteFill, { backgroundColor: playroomColors.blue }, flashStyle]}
          />
        ) : undefined
      }
    >
      <PhoneTopBar you={you} />
      <View style={styles.flex} />
      <PlayroomHeading type={playroomPhone.type.heading}>{`${module.metadata.title} starts in`}</PlayroomHeading>
      <View style={styles.ring} accessible accessibilityLabel={seconds > 0 ? `${seconds}` : 'Go'} accessibilityLiveRegion="polite">
        <PlayroomText color="accent" style={seconds > 0 ? styles.number : styles.go}>{seconds > 0 ? String(seconds) : 'Go!'}</PlayroomText>
      </View>
      <PlayroomText style={[playroomPhone.type.title, styles.center]}>Eyes on the TV!</PlayroomText>
      {failure ? <PhoneNotice testID="setup-error">{failure}</PhoneNotice> : null}
      <View style={styles.flex} />
    </PhoneFrame>
  );
}

export function useSecondsLeft(endsAt: number): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 200);
    return () => clearInterval(timer);
  }, [endsAt]);
  const left = Math.ceil((endsAt - now) / playroomMotion.tick);
  return Math.min(Math.max(left, 0), Math.ceil(COUNTDOWN_MS / playroomMotion.tick));
}
