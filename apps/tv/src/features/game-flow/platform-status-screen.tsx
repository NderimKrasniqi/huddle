import { playroomColors, playroomTv } from '@huddle/design-tokens';
import {
  PlayroomHeading,
  PlayroomPill,
  PlayroomStatusImage,
  PlayroomText,
  PlayroomTvStage,
} from '@huddle/ui/native';
import { StyleSheet, View } from 'react-native';

export type TvPlatformStatusScreenProps = {
  readonly kind: 'loading' | 'error';
  readonly title: string;
  readonly message: string;
  readonly roomCode?: string;
  readonly testID?: string;
};

export function TvPlatformStatusScreen({
  kind,
  title,
  message,
  roomCode,
  testID,
}: TvPlatformStatusScreenProps) {
  const normalizedCode = roomCode?.trim().toUpperCase().slice(0, 4);

  return (
    <View
      style={styles.statusViewport}
      pointerEvents="none"
      focusable={false}
      accessible
      accessibilityRole="alert"
      accessibilityLabel={`${title}. ${message}${normalizedCode ? ` Room ${normalizedCode.split('').join(' ')}.` : ''}`}
      testID={testID}
    >
      <PlayroomTvStage>
        <View style={styles.statusColumn} pointerEvents="none" focusable={false} accessible={false}>
          <PlayroomStatusImage
            art={kind === 'loading' ? 'loading' : 'disconnected'}
            width={460}
            height={460}
          />
          <PlayroomHeading type={playroomTv.type.heading}>{title}</PlayroomHeading>
          <PlayroomText color="muted" style={[playroomTv.type.body, styles.statusMessage]}>
            {message}
          </PlayroomText>
          {normalizedCode ? (
            <PlayroomPill textStyle={playroomTv.type.label}>{`Room ${normalizedCode}`}</PlayroomPill>
          ) : null}
        </View>
      </PlayroomTvStage>
    </View>
  );
}

const styles = StyleSheet.create({
  statusViewport: {
    flex: 1,
    backgroundColor: playroomColors.canvas,
  },
  statusColumn: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 18,
    paddingHorizontal: 240,
  },
  statusMessage: {
    textAlign: 'center',
    maxWidth: 1100,
  },
});
