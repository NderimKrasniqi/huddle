import { ROOM_PLAYER_CAP, type RoomGameSetup } from '@huddle/domain';
import { playroomColors, playroomFonts } from '@huddle/design-tokens';
import { defaultGame, gameModuleById, roundSummary } from '@huddle/game-registry';
import { PLAYROOM_ARTWORK, PlayroomText, type PlayroomTextProps, PlayroomTvStage, PlayroomWordmark, playroomGameArt } from '@huddle/ui/native';
import QRCode from 'react-native-qrcode-svg';
import { Image, StyleSheet, View } from 'react-native';
import { StageEntrance } from '../../ui/native';
import { Seat, type RoomInvitationPlayer } from './room-seats';

export type { RoomInvitationPlayer };

function TicketText(props: PlayroomTextProps) {
  return <PlayroomText {...props} maxFontSizeMultiplier={1} />;
}

export type RoomInvitationScreenProps = {
  readonly setup?: RoomGameSetup | null;
  readonly expanded?: boolean;
  readonly arriving?: readonly RoomInvitationPlayer[];
  readonly roomCode: string;
  readonly joinUrl: string;
  readonly players?: readonly RoomInvitationPlayer[];
};

function Ticket({ roomCode, joinUrl, large }: {
  readonly roomCode: string;
  readonly joinUrl: string;
  readonly large: boolean;
}) {
  const webAddress = joinUrl.match(/^(https?:\/\/[^/]+)\/join\//u)?.[1];
  return (
    <StageEntrance motion={large ? 'unfold' : 'tuck'} style={[styles.ticket, large && styles.large]} testID="room-join-ticket">
      <View style={[styles.copy, !large && styles.codePanel, large && styles.largeCode]}>
        <TicketText color="black" style={[styles.title, { fontSize: large ? 110 : 50 }]}>Scan to join</TicketText>
        <TicketText color="black" numberOfLines={1} adjustsFontSizeToFit style={{ fontSize: large ? 50 : 34 }}>
          {webAddress ? (large ? 'or go to ' : '') + webAddress : large ? 'or enter this code in Huddle' : 'or enter code'}
        </TicketText>
        <TicketText color="black" style={[styles.title, { fontSize: large ? 212 : 100, letterSpacing: large ? 8 : 3 }]}
          numberOfLines={1} adjustsFontSizeToFit accessibilityLabel={roomCode.split('').join(' ')} testID="room-code">
          {roomCode}
        </TicketText>
      </View>
      <View style={[styles.divider, large && styles.largeDivider]} />
      <View style={[styles.square, large && styles.bigSquare]} testID="room-qr">
        <QRCode value={joinUrl} size={large ? 500 : 210} backgroundColor={playroomColors.white} color={playroomColors.black} />
      </View>
    </StageEntrance>
  );
}

export function RoomInvitationScreen({
  setup, roomCode, joinUrl, players = [], arriving = [], expanded,
}: RoomInvitationScreenProps) {
  const joined = players.length;
  const left = ROOM_PLAYER_CAP - joined;
  const large = left > 0 && (expanded || (joined === 0 && !arriving.length));
  const game = setup ? gameModuleById(setup.gameId) : defaultGame;
  const web = /^https?:/u.test(joinUrl);
  const max = game?.metadata.playerRange.max;
  const min = game?.metadata.playerRange.min;
  const capacity = max && joined > max ? 'Up to ' + max + ' players · Host, choose another game'
    : min && joined < min ? 'Waiting for ' + (min - joined) + ' more ' + (min - joined === 1 ? 'player' : 'players') : undefined;
  const away = players.some((player) => player.away);
  const count = large ? left + (left === 1 ? ' spot left' : ' spots left')
    : joined + ' of ' + ROOM_PLAYER_CAP + ' players';
  const ticket = <Ticket roomCode={roomCode} joinUrl={joinUrl} large={large} />;
  return (
    <PlayroomTvStage wordmark={false} testID="room-invitation-stage">
      <View style={[styles.header, large && styles.largeHeader]}>
        <PlayroomWordmark height={120} />
        <View style={styles.row}>
          <Image source={PLAYROOM_ARTWORK.props.players} style={styles.icon} resizeMode="contain" />
          <PlayroomText maxFontSizeMultiplier={1.06} style={styles.count}>{count}</PlayroomText>
        </View>
        {large ? null : left > 0 ? ticket : (
          <View style={styles.row}>
            <View>
              <PlayroomText color="accent" maxFontSizeMultiplier={1.06} style={styles.count}>Room full</PlayroomText>
              {away ? <PlayroomText style={styles.reconnect}>Open Huddle to reconnect</PlayroomText> : null}
            </View>
            <Image source={PLAYROOM_ARTWORK.props.check} style={styles.icon} resizeMode="contain" />
          </View>
        )}
      </View>
      {large ? (
        <View style={[styles.invitation, web && { gap: 20 }]}>
          {ticket}
          {web && <TicketText style={styles.cue}>Same Wi-Fi · Use your phone’s camera · No app needed</TicketText>}
          <PlayroomText style={web ? styles.reconnect : styles.cue}>
            {joined ? 'The host can show the players again from their phone' : 'The first player to join hosts from their phone'}
          </PlayroomText>
        </View>
      ) : (
        <>
          <View style={styles.grid}>
            {Array.from({ length: ROOM_PLAYER_CAP }, (_, i) => {
              const player = players[i] ?? arriving[i - joined];
              return <Seat key={player?.id ?? i} player={player} arriving={i >= joined} />;
            })}
          </View>
          <View style={styles.strip}>
            {game ? (
              <>
                <View style={styles.row}>
                  <Image source={playroomGameArt(game.metadata.id)} style={styles.cover} resizeMode="contain" />
                  <PlayroomText color="accent" maxFontSizeMultiplier={1.1} style={styles.game}>{game.metadata.title}</PlayroomText>
                </View>
                <PlayroomText style={styles.summary} color={capacity ? 'accent' : 'white'} numberOfLines={1} adjustsFontSizeToFit>
                  {capacity ?? roundSummary(game, setup?.settings)}
                </PlayroomText>
              </>
            ) : <PlayroomText style={styles.summary}>Choose a game on the host’s phone</PlayroomText>}
          </View>
        </>
      )}
    </PlayroomTvStage>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 86, height: 356, paddingTop: 16 },
  largeHeader: { height: 224, paddingHorizontal: 156 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 18 },
  icon: { width: 62, height: 58 },
  reconnect: { fontSize: 30 },
  count: { fontFamily: playroomFonts.strong, fontSize: 48 },
  invitation: { alignItems: 'center', gap: 52 },
  cue: { fontSize: 43 },
  ticket: { width: 684, height: 284, borderRadius: 36, borderWidth: 6, borderBottomWidth: 12,
    backgroundColor: playroomColors.white, borderColor: playroomColors.black, flexDirection: 'row', alignItems: 'center' },
  large: { width: 1608, height: 670, borderRadius: 58, borderWidth: 9, borderBottomWidth: 20 },
  copy: { flex: 1, alignItems: 'center', paddingHorizontal: 16 },
  codePanel: { backgroundColor: playroomColors.accent, height: '100%', justifyContent: 'center', borderTopLeftRadius: 30, borderBottomLeftRadius: 26 },
  largeCode: { backgroundColor: playroomColors.accent, height: '100%', justifyContent: 'center', borderTopLeftRadius: 48, borderBottomLeftRadius: 38 },
  title: { fontFamily: playroomFonts.heading, letterSpacing: -1 },
  divider: { alignSelf: 'stretch', width: 3, backgroundColor: playroomColors.black },
  largeDivider: { width: 5 },
  square: { width: 274, alignItems: 'center' },
  bigSquare: { width: 644 },
  grid: { marginHorizontal: 62, flexDirection: 'row', flexWrap: 'wrap' },
  strip: { position: 'absolute', bottom: 0, width: '100%', height: 148, backgroundColor: playroomColors.canvas,
    paddingHorizontal: 90, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 48 },
  cover: { width: 108, height: 108 },
  game: { fontFamily: playroomFonts.heading, fontSize: 55 },
  summary: { fontSize: 43, flexShrink: 1 },
});
