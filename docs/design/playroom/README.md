# Huddle design reference

Huddle owns the TV and phone from joining through countdown. At the end
of the countdown the selected game draws both screens, including results.
[Product scope](../../project-scope.md) defines the room behavior.

## Joining from the couch

[Android TV’s viewing distance guidance](https://developer.android.com/design/ui/tv/guides/foundations/design-for-tv)
puts the sofa about three metres from the screen. The empty room opens with a
large white ticket on a blue printed background. The left side shows the
four-letter code in black. The right side leaves a clear white margin around
the QR code. Both lead to a single phone screen for name and avatar. A taken
avatar stays in place, dimmed and marked as unavailable.

[Jackbox’s first-player convention](https://www.jackboxgames.com/blog/playing-jackbox-for-charity)
gives the group one person to start play. In Huddle a crown identifies that
person. Ten seats fit in two rows of five. A smaller white ticket stays in
the header until the room fills. The host can enlarge it and choose **Show
players** to return. The bottom strip shows the game and live settings.

## Phone controls

[AirConsole’s controller checklist](https://developers.airconsole.com/airconsole-checklist)
recommends large, clearly labelled controls that change with the game state.
Use charcoal backgrounds, white DM Sans type and lime for the primary action.
Keep the main action reachable below a scrollable body. The host can choose
a standard round or adjust settings. Guests confirm readiness individually.
Players can interrupt the countdown from their phones.

## Trivia

Trivia uses emerald felt, gold linework, ivory type and Libre Baskerville.
The TV holds the prompt, clock and answer count. Phones have four large
lettered keys. The TV reveals the correct answer and the standings. The host
can return everyone to the same Huddle room from the results screen.

## Source of truth

The current platform tokens live in
[playroom.ts](../../../packages/design-tokens/src/playroom.ts). The
[shared artwork](../../../packages/ui/assets/playroom) and
[Trivia artwork](../../../games/trivia/assets) are pinned in
[assets.json](../../../tools/architecture/assets.json). Stable avatar IDs
preserve saved profiles across changes to the illustrations.
