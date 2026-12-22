# Huddle design reference

Huddle owns both screens through game selection. All five games take over at
practice. The host can replay, pick another game or return to the same room.
[Product scope](../../project-scope.md) defines the room behavior.

## Launch

The phone opens on the blue stage with the tilted wordmark above the flower,
star and ghost. On iPhone the three characters hop in turn while the app loads.
The print appears as the join screen becomes ready.
The group moves together into the join header and the controls fade in below.
When a saved seat is restored the group fades directly into the room.

The TV opens with the centered wordmark. The characters peek out behind it
while the room opens. The TV ticket settles once when its size changes and
stays still for scanning. Reduced motion skips the hops, travel and ticket movement.

## Joining from the couch

[Android TV’s viewing distance guidance](https://developer.android.com/design/ui/tv/guides/foundations/design-for-tv)
puts the sofa about three metres from the screen. The empty room opens with a
large ticket on a blue printed background. The left side shows the
four-letter code in black on lime. The right side leaves a clear white margin around
the QR code. Browser play includes the controller address, a same-Wi-Fi
hint and a no-download cue. Both routes lead to a single phone screen for name and avatar. The
picker opens on the selected avatar's page. Browsing the three pages of ten
keeps the selection until the player taps another character. A taken avatar
stays in place, dimmed and marked as unavailable.

[Jackbox’s first-player convention](https://www.jackboxgames.com/blog/playing-jackbox-for-charity)
gives the group one person to start play. The host's avatar wears a crown.
Every name stays centered beneath its character when the host changes.
Ten seats fit in two rows of five. A smaller ticket stays in
the header until the room fills. The host can enlarge it and choose **Show
players** to return. The bottom strip shows the game and live settings.

## Phone controls

[AirConsole’s controller checklist](https://developers.airconsole.com/airconsole-checklist)
recommends large, clearly labelled controls that change with the game state.
Use charcoal backgrounds, white DM Sans type and lime for the primary action.
Keep the main action reachable below a scrollable body. On dark surfaces a
thin light outline keeps the characters’ hands and feet visible. The header
identifies the player. **Players** opens a grid of faces and names, with host
controls on guest seats. The grid switches from two columns to one for large
text. **Enlarge QR** sits alongside **Players** while the host has seats to fill.
The host sees the selected game,
its timing and settings above **Change game**, **Settings** and **Start**.
Guests can suggest one game in the phone list. Confirming the selection updates
the TV strip. Both actions and drafts stay on the phone until confirmation.
Ready phones identify the last person practicing. A ready host can start
early without an extra room countdown.

## Trivia

A lime-edged circle opens from the game mark onto an emerald stage. The
reverse sweep returns the same group to the lobby. A floating Saturn
teaches the phone controls. Ready avatars stay in place under a single
three-beat countdown. The phone directs attention back to the TV.

Bricolage Grotesque carries the centered question, Shrikhand the gold
wordmark and reveal, and DM Sans the labels and scores. The TV shows
progress, the clock and anonymous lights while players answer. The prompt
moves up as the answer appears. Named avatars hop for a correct answer
and show positive gains in seat order. Final scores use one column for up to
five players and two for larger groups. Tied scores share a rank.

The phone keeps four ivory keys in the same position while locking,
showing the question or scoring. Letter discs and symbols supplement
color. The host can pause or advance the reveal. TV cues mark transitions
and time. Personal taps and verdicts sound on the player's phone.
Reduced motion keeps the same timing and status without movement.

## Studsgolf

A green sweep with cream and yellow edges covers the switch between Huddle
and practice and the move to each new hole. The TV camera follows one ball.
The player strip stays in seat order. The current cell lights up in the
ball's color and a small bouncing ball marks the handoff. A waiting phone
shows the shooter, next player and two reactions. The dial and power bar return when it
is time to aim. The final scorecard appears over the course. Reduced motion
keeps the TV wide and uses fades in place of sweeps.

## Tornkampen

A yellow shutter covers the change between the room and the harbor.
The TV keeps each numbered tower above the same name and avatar. A dotted
landing guide appears in practice. At the end of the round, the cranes lift
away and one line measures the towers in place. Rank markers
rise above the roofs. The phone keeps the red drop button in one position,
with three lights for consecutive perfect drops. Reduced motion fades the
shutter and skips the camera move and particles. The crane still swings.

## Nära!

Toppen uses a sun in the picker. Named number boards stay in seat order
against a mountain sky. A mint check marks a lock. After the last lock
the checks hold for 520 ms, then the numbers flip 63 ms apart. The question
moves up, the sun shows the answer and gold marks the closest players.
Exact guesses get a mint −10 bonus. The six-second result stays visible
while paused.
Only standings sort by score. The phone has a numeric keypad, a 100 key
and backspace. Its ticket compares the locked number to the answer.

## Ordjakten

The TV uses turquoise lanes, one boat and name per player, and a yellow
race announcement. The phone and TV share the cream letter tiles and
gold path. The practice example and the post-race word replays use a
deep blue backdrop. A wave covers the change from race to replay, back to
the final sprint and into the results. Players can expand their own word
list to see the points for shared and unique words. Reduced motion shows complete
paths, settled positions and scores without the wave.

Both games use a navy wordmark shutter into and out of the room, with a
short fade for reduced motion. Sound follows the room setting.

## Source of truth

The current platform tokens live in
[playroom.ts](../../../packages/design-tokens/src/playroom.ts). The
[shared artwork](../../../packages/ui/assets/playroom),
[Nära! artwork](../../../games/nara/assets) and
[Trivia artwork](../../../games/trivia/assets) are pinned in
[assets.json](../../../tools/architecture/assets.json). Stable avatar IDs
preserve saved profiles across changes to the illustrations.
