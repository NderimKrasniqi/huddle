import { type AvatarId } from '@huddle/domain';
import { playroomColors, playroomPhone, playroomRadii } from '@huddle/design-tokens';
import { PLAYROOM_ARTWORK, PlayroomButton, PlayroomAvatar, PlayroomHeading, PlayroomPill, PlayroomText, PlayroomWordmark } from '@huddle/ui/native';
import { useRef, useState } from 'react';
import { Image, KeyboardAvoidingView, Platform, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PhoneFrame } from '../../ui/native';
import { activeCodeCell, codeEntry, isCodeComplete } from './join-entry';

export type RoomCodeAvailability = {
  readonly full: boolean;
  readonly takenAvatarIds?: readonly AvatarId[];
};

export type RoomCodeScreenProps = {
  readonly code?: string;
  readonly availability?: RoomCodeAvailability | null;
  readonly error?: string;
  readonly onCodeChange?: (code: string) => void;
  readonly onContinue: (code: string) => void;
  readonly onScanQr: () => void;
};

export function RoomCodeScreen({
  code: initialCode = '',
  availability,
  error,
  onCodeChange,
  onContinue,
  onScanQr,
}: RoomCodeScreenProps) {
  const insets = useSafeAreaInsets();
  const inputRef = useRef<TextInput>(null);
  const [code, setCode] = useState(() => codeEntry(initialCode));
  const [focused, setFocused] = useState(false);
  const complete = isCodeComplete(code);
  const pending = complete && availability === undefined;
  const missing = complete && availability === null;
  const full = complete && availability?.full === true;
  const canContinue = complete && availability !== undefined && availability !== null && !full;
  const active = focused ? activeCodeCell(code) : undefined;
  const hint = focused ? undefined : activeCodeCell(code);

  function updateCode(value: string) {
    const next = codeEntry(value);
    setCode(next);
    onCodeChange?.(next);
  }

  return (
    <View style={styles.screen}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : 'height'} keyboardVerticalOffset={insets.top}>
        <PhoneFrame contentStyle={styles.content} footer={
          code.length > 0 ? (
            <PlayroomButton label={full ? 'Try another code' : 'Continue'}
              onPress={full ? () => updateCode('') : () => onContinue(code)}
              disabled={!full && !canContinue} busy={pending} testID="continue-to-vibe" />
          ) : undefined
        }>
          {!focused ? (
            <View style={styles.hero}>
              <Image source={PLAYROOM_ARTWORK.brand.phone} style={styles.print} resizeMode="cover" accessible={false} />
              <PlayroomWordmark height={68} testID="huddle-heartbeat-mark" />
              <View style={styles.characters}>
                <PlayroomAvatar avatarId="green-alien" size={98} style={{ transform: [{ rotate: '-14deg' }] }} />
                <PlayroomAvatar avatarId="fox" size={128} />
                <PlayroomAvatar avatarId="pink-bunny" size={98} style={{ transform: [{ rotate: '12deg' }] }} />
              </View>
            </View>
          ) : null}
          <View style={styles.join}>
            <PlayroomHeading type={playroomPhone.type.heading}>Join your TV</PlayroomHeading>
            <PlayroomText color="muted" style={[playroomPhone.type.body, styles.center]}>
              Connect to the same Wi-Fi as the TV.
            </PlayroomText>
          </View>
          <PlayroomButton icon="scan" label="Scan QR code" variant={focused || code ? 'secondary' : 'primary'} onPress={onScanQr}
            accessibilityLabel="Scan TV room QR code" testID="scan-tv-code" />
          <View style={styles.manual}>
            <PlayroomText color="muted" style={[playroomPhone.type.label, styles.center]}>Or type the four letters on your TV</PlayroomText>
            <Pressable
              onPress={() => inputRef.current?.focus()}
              accessibilityRole="button"
              accessibilityLabel={code ? `Room code ${code.split('').join(' ')}` : 'Enter four-letter room code'}
              accessibilityHint="Opens the keyboard to enter the room code"
              testID="room-code-tiles-button"
              style={styles.boxes}
            >
              {[0, 1, 2, 3].map((position) => (
                <View
                  key={position}
                  style={[styles.box, position === active ? styles.boxActive : null, position === hint ? styles.boxHint : null, missing || full ? styles.boxError : null]}
                  testID={position === 0 ? 'heartbeat-room-code' : undefined}
                >
                  <PlayroomText style={styles.letter}>{code[position] ?? ''}</PlayroomText>
                  {(position === active || position === hint) && code[position] === undefined ? <View style={[styles.caret, position === hint ? styles.caretHint : null]} /> : null}
                </View>
              ))}
            </Pressable>
          </View>
          <TextInput
            ref={inputRef}
            value={code}
            onChangeText={updateCode}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            autoCapitalize="characters"
            autoCorrect={false}
            autoComplete="off"
            keyboardType="ascii-capable"
            maxLength={4}
            returnKeyType="done"
            onSubmitEditing={() => canContinue && onContinue(code)}
            style={styles.hiddenInput}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            testID="heartbeat-room-code-input"
          />

          {pending ? (
            <PlayroomPill textStyle={playroomPhone.type.caption} style={styles.status}>
              Checking the TV…
            </PlayroomPill>
          ) : null}
          {missing ? <Notice testID="room-not-found-feedback">No room has that code. Check the TV and try again.</Notice> : null}
          {full ? <Notice testID="room-full-feedback">That room is full. Ask someone to leave before joining.</Notice> : null}
          {canContinue ? (
            <PlayroomPill tone="success" textStyle={playroomPhone.type.caption} style={styles.status}>
              Room found
            </PlayroomPill>
          ) : null}
          {error ? <Notice testID="room-code-error">{error}</Notice> : null}

        </PhoneFrame>
      </KeyboardAvoidingView>
    </View>
  );
}

function Notice({ children, testID }: { readonly children: string; readonly testID: string }) {
  return (
    <View style={styles.notice} accessible accessibilityRole="alert" testID={testID}>
      <PlayroomText color="danger" style={[playroomPhone.type.body, styles.center]}>
        {children}
      </PlayroomText>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { minHeight: 258, flexGrow: 1, justifyContent: 'center', alignItems: 'center', gap: 20, marginHorizontal: -20,
    marginTop: -100, paddingTop: 116, paddingBottom: 24, overflow: 'hidden', backgroundColor: playroomColors.blue },
  print: { position: 'absolute', width: '100%', height: '100%', top: 0 },
  characters: { flexDirection: 'row', alignItems: 'flex-end', gap: -10 },
  screen: { flex: 1, backgroundColor: playroomColors.canvas },
  flex: { flex: 1 },
  content: { justifyContent: 'center', gap: 22, paddingBottom: 8 },
  join: { gap: 6 },
  manual: { gap: 14 },
  center: {
    textAlign: 'center',
  },
  boxes: {
    flexDirection: 'row',
    gap: 10,
  },
  box: {
    flex: 1,
    minHeight: 78,
    borderRadius: playroomRadii.input,
    backgroundColor: playroomColors.raised,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boxActive: {
    borderWidth: 3,
    borderColor: playroomColors.accent,
    backgroundColor: playroomColors.surface,
  },
  boxHint: {
    backgroundColor: playroomColors.surface,
  },
  caretHint: {
    opacity: 0.8,
  },
  boxError: {
    borderWidth: 2,
    borderColor: playroomColors.danger,
  },
  letter: {
    ...playroomPhone.type.codeTile,
  },
  caret: {
    position: 'absolute',
    bottom: '22%',
    width: 22,
    height: 5,
    borderRadius: 3,
    backgroundColor: playroomColors.accent,
  },
  hiddenInput: {
    position: 'absolute',
    width: 1,
    height: 1,
    opacity: 0,
  },
  status: {
    alignSelf: 'center',
  },
  notice: {
    padding: 12,
    borderRadius: playroomRadii.input,
    backgroundColor: playroomColors.dangerSurface,
  },
});
