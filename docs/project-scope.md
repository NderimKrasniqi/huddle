# Huddle product scope

## Product promise

Huddle is a local-multiplayer party-game platform for a living room.
The TV is the shared stage and every player uses their phone as a personal
controller. Huddle owns the room lifecycle before, between, and after
games; each installed game owns its own rules, art, controls, privacy model,
and results.

The split is intentional:

```text
Huddle platform: splash → join → room → countdown → play → room
Game module:     intro → private input on Phones → shared presentation on TV → reveal → finish
```

A TV creates one room. Native phones join a native TV with its four-letter
room code or Huddle QR code. In [browser play](tech-stack.md#browser-play-on-a-mac),
a Mac displays the TV and friends scan the QR with their phone’s Camera app.
The link opens the name and avatar picker in the browser. The controller
address printed next to the QR also accepts a typed code. Nobody needs an account or a download
on their phone. The first player hosts from their phone.
Players choose a display name and one of thirty avatars before taking one
of ten seats. The form explains that the TV can show their name and avatar as they edit. The room code sits on lime beside a white QR square. The host can
enlarge the ticket until the room fills. Trivia starts selected. The host taps
**Change game** or **Settings** on their phone. Browsing and draft edits stay
on that phone. Confirming updates the game strip without moving the TV seats.
Each guest can suggest one game. The host sees the number of suggestions in
the room and hearts in the list show the totals. Games that fit everyone
come first. The list shows language and estimated length. Setup explains
the objective and updates the estimate as the host changes settings.
If a late arrival takes the group over the game limit, the TV and phones
explain the limit and the host gets a shortcut to choose a different game. The
**Players** button shows the seat count and opens the room's player grid.
Everyone can leave from there. The host can select a guest to manage them.
Returning from results keeps the same room, players, game and settings.
During play the dots on the phone avatar open a confirmation. The host
can end the match for everyone. A guest can leave their own seat. If the
remaining competitors fall below the game minimum they return to setup.
Cancelling the confirmation leaves play uninterrupted. A connection loss
still uses the reconnect flow.

The host can replay directly from results when the current room fits and
everyone is connected. Scores reset and the current settings carry over.
Trivia, Soffpanelen and Nära! prefer unseen questions in the room, then
the least recently shown. Only displayed prompts count. The history
survives game changes and resets when the last player leaves.

The phone opens with the Huddle wordmark, flower, star and ghost together
on blue. They settle into the join screen when there is no saved seat.
On a fresh launch, the TV opens the room while the characters rise behind
the wordmark. The opening lasts at least two seconds and shows “Creating
a room…” before the join ticket appears. Restored rooms go straight to
the live screen, including games already in progress. Reduced motion skips
the entrance and the extra wait.

## Current runtime status

The platform/game behavior and Phone-controller / TV-stage lifecycle are
implemented. The [Huddle platform](design/playroom/README.md) pairs a printed
blue TV stage with dark phone controls, lime actions and thirty illustrated
characters. Trivia takes over both screens with an emerald stage, gold nameplates
and four ivory answer keys after the countdown.

Trivia and Nära! support 1–10 players. Soffpanelen supports 4–10 players.
Ordjakten supports 2–10 players and uses Swedish words and controls.
Studsgolf supports 2–4 players and uses Swedish controls.
Tornkampen supports 2–6 players and uses Swedish controls.
Nära! and Soffpanelen use Swedish questions and controls. The Host chooses Quick, Standard, or Custom. The module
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
The host can choose **Play again** or **Back to Huddle** after the final scores.

### Soffpanelen

The TV draws a set of distinct questions from 24 illustrated prompts. Standard
uses five questions and 45 seconds per question. Quick uses three and 30 seconds.
Custom offers 3, 5 or 8 questions with 30, 45 or 60 seconds for both taps.

Each player picks one of four options privately. They can change their choice
until they predict how many votes the most popular option will receive. When
everyone has picked, the TV switches from the original question to the prediction
prompt. Checkmarks identify locked guesses. After the last guess or timeout the
TV shows predictions, counts votes and groups matching players on the sofa.
Every cast vote counts, even when a player misses the prediction deadline.
An exact prediction earns two points and being one away earns one. Missing
guesses earn zero. Tied favourites share the same winning count. The first prediction explains a two-way tie.

The host can show standings, replay the reveal without scoring twice, or
advance. Highest score wins and tied scores share a place. At the end the
host can play again with the same group or return everyone to Huddle.

### Nära!

Read the question on the TV. Drag the balloon or slider on the phone to pick
a whole number from 0 to 100. Adjust it with minus and plus, then lock the
guess. Each player has a named balloon on the TV. A check confirms a lock
without showing the number. Once everyone locks or time runs out, guesses
appear in order and the sun rises with the answer. The closest balloons
fly highest. Each phone compares its own guess with the answer.

Each step away from the answer adds one point. An exact guess subtracts ten.
An unanswered question adds 100. The lowest total wins and ties share a place.
The host advances after each reveal. By default, the TV shows round points
under each balloon and standings every seven questions. Custom can save
TV scores for the final board. Each phone always shows its own score.
The final board offers another game with the same players or a return to Huddle.

Quick uses seven questions and 15 seconds each. Standard uses fourteen and
30 seconds. Custom offers 7, 14 or 21 questions with 15, 30 or 45 seconds each.
The pack has 42 questions. The first reveal explains that the lowest score wins. Sound plays on the TV by default.
Custom can also enable phone effects or silence the game.

### Ordjakten

Everyone races on the same board. Hold a finger down and trace a word across
neighbouring letters, including diagonals. A tile can only appear once per
word. Retrace the last step to undo it. Release to submit and immediately start
a fresh path. A word needs 3–16 letters. Short, invalid and repeated entries
earn nothing. Only an accepted word shows a point gain on the phone. Each player's accepted words give their boat a boost in a fixed
lane. The TV displays names and total scores throughout the race.

Words of 3, 4, 5, 6 or 7+ letters earn 1, 2, 4, 7 or 10 points respectively.
A word found by exactly one player earns its base value again after the clock
stops. The TV then shows one of the longest unique words and the standings.
Tied players share a place. Highest total wins. The host starts the next
round, can replay with the same players or can return everyone to Huddle.

Standard uses three 60-second rounds on a 5×5 board. Quick uses one 60-second
round on a 4×4 board. Custom allows 4×4, 5×5 or 6×6, one, three or five rounds
and 30, 60 or 90 seconds per round.

### Studsgolf

Each player starts at the same tee. The wide view shows three landmarks.
Players pull back on their phone and release to lock their stroke. They can
also tap the dial to set direction and power, then tap its centre to lock. The TV
shows each aim line, the matching ball and the player's name. The TV and active phones show time remaining
per shot, highlighting the last five seconds. Players can toggle the shared
overview while nobody is aiming. During a drag, the overview opens on the
requesting phone to keep the shared camera steady.
The balls launch together once everyone locks or the shot clock expires.
An unlocked ball stays still at launch and the missed turn counts.

The tour visits three worlds with six holes each. Skärgården has currents,
a windmill, a ferry and a whale jump. Vilda västern has mine shortcuts,
dynamite, sand and trains. Norrskenet has sliding and breakable ice,
penguins and moving floes. The star ramp rewards a well-aimed, powerful
shot with a longer jump. Some holes start towards the left.

Balls separate freely from the shared tee and can knock each other off
course after separating. Falling into the water or a ravine costs the
stroke and returns the ball to its previous lie. The camera follows play
in either direction. Reduced motion keeps the TV in the wide view.

Each hole allows six strokes at most. When the first ball drops, the others
get up to two more strokes within that limit. Players in the cup can cheer.
A player still outside the cup scores the hole's stroke limit plus one.
The lowest total wins and ties share a place. The host advances the scorecard,
replays the match or takes everyone back to the room.

Standard uses all 18 holes and a 30-second shot clock. Quick uses Fyrholmen
and 15 seconds. Custom offers a starting hole grouped by world, 1–18 holes,
15, 30 or 45 seconds per stroke and sound on the TV, on all devices or off.
The tour wraps from Midnattssol to Fyrholmen. The flag shows the course
number. The scorecard shows the current hole in the match and total strokes.

### Tornkampen

Everyone builds at once for 45 seconds. Each player starts with four floors.
Match the phone's tower number to the same numbered lane on the TV and press Släpp on the phone to drop a
floor. A floor adds three metres. Three consecutive perfect drops add an
extra floor and restore the full width. Off-centre drops narrow the tower
and build stress. A miss can knock down up to three floors, leaving at least
one standing. The final measurement counts a drop released before time ran out.

Quick plays one round and Standard plays three. Both use Fast and Mixed.
Mixed starts with regular swings, adds acceleration and hesitation after
15 seconds, introduces fake-outs after 30 seconds and speeds up in the
last ten. Custom offers one, three or five rounds, a fixed movement or
Mixed, three speeds and sound on the TV, on all devices or off.
The greatest sum of measured heights wins. Equal totals share a place.
The host starts the next round, replays or returns everyone to the room.

## Supported platforms and non-goals

- Supported: iOS Phone, Android Phone, Android TV, and Apple TV (tvOS). Apple
  TV is supported by owner decision on simulator evidence; a physical Apple TV
  check is still open.
- Browser play on a Mac uses the same TV and controller screens, player
  limits and game catalog over trusted home Wi-Fi.
- Prepare matching Phone and TV builds for App Store and Google Play testing.
  Keep the existing design. The first build works on a shared home network
  with direct device access. Each native player needs the Phone app and the room
  needs the TV app. No Huddle account is required.
- Public distribution still needs signing, store review and device checks.
  Player accounts, Invite Friend and settings without a backing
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
2. On the first native join, an iPhone asks for Local Network access. If the player
   denies it, the phone explains why it needs it and links to Settings.
3. When the network blocks traffic between devices, the phone shows "Can't
   reach the TV" with short guidance.
4. The room lives in the TV app. If the TV app restarts, it restores the room
   from its last snapshot for as long as a silent room lasts today (ten
   minutes). If the saved game is no longer installed, the room reopens in
   the lobby with its seats intact.
5. When the phone and the TV speak different protocol versions, the phone
   shows "Update Huddle".
6. A typed room code uses local discovery in the native app and the Mac's
   local relay in browser play.

## Remaining acceptance work

The behavioral implementation, screen-by-screen fidelity pass, representative
Phone/TV simulator captures, Android TV remote/focus verification, and the
Maestro end-to-end flows in `e2e/` are complete. Remaining acceptance work is
physical-device evidence: real camera permission and QR join, mixed-phone
lifecycle and reconnect/seat-loss traversal, and the final mixed Phone + Android
TV living-room party check.
