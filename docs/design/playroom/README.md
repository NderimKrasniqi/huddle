# Huddle design reference

Huddle owns the TV and phone from joining through countdown. At the end
of the countdown the selected game draws both screens, including results.
[Product scope](../../project-scope.md) defines the room behavior.

## Launch

The first frame uses the same blue and tilted wordmark as the native splash.
The three characters on the phone join screen peek out from behind the mark.
They take turns lifting while a room is loading. Keep the launch illustration
centered on both screens. The TV ticket settles once when its size
changes and stays still for scanning. Reduced motion keeps the composition
static and skips the ticket movement.

## Joining from the couch

[Android TV’s viewing distance guidance](https://developer.android.com/design/ui/tv/guides/foundations/design-for-tv)
puts the sofa about three metres from the screen. The empty room opens with a
large ticket on a blue printed background. The left side shows the
four-letter code in black on lime. The right side leaves a clear white margin around
the QR code. Both lead to a single phone screen for name and avatar. A taken
avatar stays in place, dimmed and marked as unavailable.

[Jackbox’s first-player convention](https://www.jackboxgames.com/blog/playing-jackbox-for-charity)
gives the group one person to start play. In Huddle a crown identifies that
person. Ten seats fit in two rows of five. A smaller ticket stays in
the header until the room fills. The host can enlarge it and choose **Show
players** to return. The bottom strip shows the game and live settings.

## Phone controls

[AirConsole’s controller checklist](https://developers.airconsole.com/airconsole-checklist)
recommends large, clearly labelled controls that change with the game state.
Use charcoal backgrounds, white DM Sans type and lime for the primary action.
Keep the main action reachable below a scrollable body. The host sees the selected game,
its timing and settings above **Change game**, **Settings** and **Start**.
Guests can suggest one game in the phone list. Confirming the selection updates
the TV strip. Both actions and drafts stay on the phone until confirmation.
The countdown starts directly and any player can interrupt it.

## Trivia

The Showtime stage uses emerald spotlights, warm bulbs and gold trim. Bricolage
Grotesque carries the question, Shrikhand the wordmark and reveal, and DM Sans
the labels and scores. The TV centers the category and progress above the
prompt and holds the clock at the right. Anonymous gold locks fill below the
prompt. Players keep their seats as the scores roll. Long names can use two
rows. Final scores use one centered board for up to five players and two
for larger groups. Rank badges sit beside the avatars. A fixed-width points
column keeps scores clear of the stage lights. Ties share a rank and all
players tied for first with a positive score share the gold highlight.

On phones, the two-by-two answer pad pairs each color with a letter. The
question is a toggle below the keys. A private lock confirms the choice, then
the player's verdict and points appear. Only the host sees the timing controls.
Reduced motion keeps the same results without the bounce, roll or stagger.

## Soffpanelen

The original Blender scene places the room's named avatars on a raspberry
sofa. Baloo 2 carries questions and numbers, Shrikhand the wordmark and DM Sans
the controls. Each phone key matches one of four sculpted objects on the TV.
The same objects return inside speech bubbles during the vote count. The TV
shows predictions for 1.25 seconds, reveals one vote at a time and moves matching
avatars together over 490 ms. Stars mark exact guesses. Reduced motion uses
fades and skips the seat travel and staggered entrances. The game picker uses
a separate Blender render of two talking cushions. The small icons are rendered
from the original concept's vector paths.

## Source of truth

The current platform tokens live in
[playroom.ts](../../../packages/design-tokens/src/playroom.ts). The
[shared artwork](../../../packages/ui/assets/playroom),
[Soffpanelen artwork](../../../games/soffpanelen/assets) and
[Trivia artwork](../../../games/trivia/assets) are pinned in
[assets.json](../../../tools/architecture/assets.json). Stable avatar IDs
preserve saved profiles across changes to the illustrations.
