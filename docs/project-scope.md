# Huddle product scope

## Product promise

Huddle is a native local-multiplayer party-game platform for a living room.
The TV is the shared stage and every player uses the Huddle Phone app as a
personal controller. Huddle owns the room lifecycle before, between, and after
games; each installed game owns its own rules, art, controls, privacy model,
and results.

The split is intentional:

```text
Huddle platform: splash → join → room → setup → ready → countdown → play → room
Game module:     intro → private input on Phones → shared presentation on TV → reveal → finish
```

There is no web client, account requirement, or Invite Friend feature. A TV
creates one room, and phones join without an account using the four-character
room code or the TV's native QR code. The first player hosts from their phone.
Players choose a display name and one of ten avatars together before taking a
seat. The TV shows a large white ticket until players start joining. The host
can enlarge it again during setup and readiness. It closes when all ten seats
fill, the host changes or the countdown starts. The host can start the standard
Trivia ready check directly or open Settings to change the round. A solo host
can start a standard countdown in one tap. The game
picker appears when the registry contains multiple games.
Returning from results keeps the same room and players for another round.

## Current runtime status

The platform/game behavior and Phone-controller / TV-stage lifecycle are
implemented. The [Huddle platform](design/playroom/README.md) pairs a printed
blue TV stage with dark phone controls, lime actions and ten illustrated
characters. Trivia takes over both screens with emerald felt, gold details
and ivory answer keys after the countdown.

Trivia is the installed game and supports 1–10 players. The Host chooses Quick, Standard, or Custom. The module
declares the schema and presets; the platform renders the controls, validation,
busy state, and locked state without inventing game settings.

Trivia settings are Questions (5/10/15/20), Difficulty
(Easy/Medium/Hard/Mixed), Time per question (10/15/20/30 seconds), Category
(All plus the curated categories), and Scoring (Flat/Speed).

Each guest taps **I’m ready** on their phone. The TV marks ready seats with
a check and shows how many players are ready. Locking
setup marks the Host ready. Start is Host-only and enabled only when setup is
locked, the selected module's player range is satisfied, all current seats are
present, and every current seat is Ready.

Pressing Start begins a five-second server-driven countdown on the TV and every
Phone; each Phone ticks with a haptic and, when motion is enabled, a brief blue flash. The
countdown stops and returns to the ready check if anyone un-readies, joins,
leaves, is removed, or goes away, if the TV goes away, or if the Host stops it.
When it ends, the server starts the game: the module's own Phone controller
and TV stage take over.

## Living-room privacy contract

The TV shows only information the whole room should see: shared prompts,
participation counts, timers, neutral waiting guidance, aggregate tallies,
reveals, and shared recap/standings. It never receives Phone controls or focus.

Each Phone shows only its owner's private interaction: answer/vote choices,
the owner's locked state, busy/error feedback, and eyes-up guidance. A Phone
does not receive another player's raw choice, timing, future prompt, hidden
answer key, or private result before the module's reveal boundary.

## Module loops

### Trivia

Trivia is a complete question loop: intro → question and private answer on the
Phone → locked/waiting state → TV reveal and standings → next question → final
standings. Flat and speed scoring are module-owned. The TV receives the current
prompt and normalized verdicts only at reveal; Phones receive no correctness or
other-player answer mapping before reveal. The Host can choose **Back to Huddle** after the final scores.

## Supported platforms and non-goals

- Supported: iOS Phone, Android Phone, Android TV, and Apple TV (tvOS). Apple
  TV is supported by owner decision on simulator evidence; a physical Apple TV
  check is still open.
- Out of scope: web clients, accounts, store submission, production release
  tooling, Invite Friend, sound/settings that are not backed by authority.
- Room lifecycle, session tokens, stable avatar IDs, and the game module seam
  remain compatible. Convex is retired: the TV hosts the room.
- Samsung and LG TVs are not built yet, but the design must keep them
  possible.

## Rooms hosted by the TV

The owner approved these behaviors with ADR-01 to ADR-04 in
[`architecture.md`](architecture.md#architecture-decisions), and they now
apply: the TV hosts every room. The phone screens for items 2, 3 and 5 exist.

1. A phone joins only on the same Wi-Fi network as the TV, unless a relay is
   hosted (built, not hosted yet).
2. On the first join, an iPhone asks for Local Network access. If the player
   denies it, the phone explains why it needs it and links to Settings.
3. When the network blocks traffic between devices, the phone shows "Can't
   reach the TV" with short guidance.
4. The room lives in the TV app. If the TV app restarts, it restores the room
   from its last snapshot for as long as a silent room lasts today (ten
   minutes). If the saved game is no longer installed, the room reopens in
   the lobby with its seats intact.
5. When the phone and the TV speak different protocol versions, the phone
   shows "Update Huddle".
6. A typed room code works on the same Wi-Fi network through local discovery.

## Remaining acceptance work

The behavioral implementation, screen-by-screen fidelity pass, representative
Phone/TV simulator captures, Android TV remote/focus verification, and the
Maestro end-to-end flows in `e2e/` are complete. Remaining acceptance work is
physical-device evidence: real camera permission and QR join, mixed-phone
lifecycle and reconnect/seat-loss traversal, and the final mixed Phone + Android
TV living-room party check.
