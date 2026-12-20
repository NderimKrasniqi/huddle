# Huddle product scope

## Product promise

Huddle is a native local-multiplayer party-game platform for a living room.
The TV is the shared stage and every player uses the Huddle Phone app as a
personal controller. Huddle owns the room lifecycle before, between, and after
games; each installed game owns its own rules, art, controls, privacy model,
and results.

The split is intentional:

```text
Huddle platform: splash → join → room → countdown → play → room
Game module:     intro → private input on Phones → shared presentation on TV → reveal → finish
```

There is no web client, account requirement, or Invite Friend feature. A TV
creates one room, and phones join without an account using the four-character
room code or the TV's native QR code. The first player hosts from their phone.
Players choose a display name and one of ten avatars together before taking a
seat. The room code sits on lime beside a white QR square. The host can
enlarge the ticket until the room fills. Trivia starts selected. The host taps
**Change game** or **Settings** on their phone. Browsing and draft edits stay
on that phone. Confirming updates the game strip without moving the TV seats.
Each guest can suggest one game. Hearts in the list show the totals. Tapping
the profile in the phone header opens the roster, host controls and exit.
Returning from results keeps the same room, players, game and settings.

The native launch image shows the Huddle wordmark on blue. The flower,
star and ghost appear behind it while the app opens the room or checks
for a saved seat. A longer wait shows the current task. Restored rooms go
straight to the live screen, including games already in progress. Reduced
motion skips the entrance and character movement.

## Current runtime status

The platform/game behavior and Phone-controller / TV-stage lifecycle are
implemented. The [Huddle platform](design/playroom/README.md) pairs a printed
blue TV stage with dark phone controls, lime actions and ten illustrated
characters. Trivia takes over both screens with an emerald stage, gold nameplates
and four ivory answer keys after the countdown.

Trivia supports 1–10 players. Soffpanelen supports 4–10 players and uses Swedish
questions and controls. The Host chooses Quick, Standard, or Custom. The module
declares the schema and presets; the platform renders the controls, validation,
busy state, and locked state without inventing game settings.

Trivia settings are Questions (5/10/15/20), Difficulty
(Easy/Medium/Hard/Mixed), Time per question (10/15/20/30 seconds), Category
(All plus the curated categories), and Scoring (Flat/Speed).

**Start** goes straight to the five-second countdown for a group within
the game's player range with everyone present. The host can cancel and guests
can tap **I need a minute**. An interruption returns the group to the same
room and settings. The TV checks the seats again at zero before handing both
screens to the selected game. If the roster changes or the TV detects a
disconnection during the countdown, the group returns to the room.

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

After the intro the TV shows the question, category, progress and timer. Phones
show each player’s own name, avatar, score and four answer keys. **Show question**
lets players read the prompt on their phone. Each submission lights the next
anonymous lock on the TV. No seat is identified as waiting.

When everyone answers or time expires, the TV closes input for 850 ms, reveals
the answer for 1.1 seconds and then awards points at each seat. Flat scoring
gives 100 points per correct answer. Speed scoring adds up to 100 points based
on the time left when the TV accepted the answer. The TV displays the correct
answer and how many players got it right. Each phone shows its own choice,
verdict and points earned.
The host can hold or resume the eight-second countdown, or advance immediately.

Seats stay in place until the final standings. Tied players share a rank.
The host can choose **Back to Huddle** after the final scores.

### Soffpanelen

The TV draws a set of distinct questions from 15 illustrated prompts. Standard
uses five questions and 45 seconds per question. Quick uses three and 30 seconds.
Custom offers 3, 5 or 8 questions with 30, 45 or 60 seconds for both taps.

Each player picks one of four options privately. They can change their choice
until they predict how many votes the most popular option will receive. When
everyone has picked, the TV switches from the original question to the prediction
prompt. Checkmarks identify locked guesses. After the last guess or timeout the
TV shows predictions, counts votes and groups matching players on the sofa.
Every cast vote counts, even when a player misses the prediction deadline.
An exact prediction earns two points and being one away earns one. Missing
guesses earn zero. Tied favourites share the same winning count.

The host can show standings, replay the reveal without scoring twice, or
advance. Highest score wins and tied scores share a place. At the end the
host can play again with the same group or return everyone to Huddle.

## Supported platforms and non-goals

- Supported: iOS Phone, Android Phone, Android TV, and Apple TV (tvOS). Apple
  TV is supported by owner decision on simulator evidence; a physical Apple TV
  check is still open.
- Prepare matching Phone and TV builds for App Store and Google Play testing.
  Keep the existing design. The first build works on a shared home network
  with direct device access. Each player needs the Phone app and the room
  needs the TV app. No Huddle account is required.
- Public distribution still needs signing, store review and device checks.
  Web clients, player accounts, Invite Friend and settings without a backing
  room action remain out of scope.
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
