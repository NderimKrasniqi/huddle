# Huddle product scope

## Product promise

Huddle is a local-multiplayer party-game platform for a living room.
The TV is the shared stage and every player uses their phone as a personal
controller. Huddle owns the room lifecycle before, between, and after
games; each installed game owns its own rules, art, controls, privacy model,
and results.

The split is intentional:

```text
Huddle platform: splash → join → room → game start → play → room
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
Trivia and Nära! prefer unseen questions in the room, then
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
characters. Trivia takes over both screens with an emerald stage, gold lettering
and four ivory answer keys when practice begins.

Trivia and Nära! support 1–10 players.
Ordjakten supports 2–10 players and uses Swedish words and controls.
Studsgolf supports 2–4 players and uses Swedish controls.
Tornkampen supports 2–6 players and uses Swedish controls.
Nära! uses Swedish questions and controls. The Host chooses Quick, Standard, or Custom. The module
declares the schema and presets; the platform renders the controls, validation,
busy state, and locked state without inventing game settings.

Trivia settings are Questions (3/5/10/15/20), Difficulty
(Easy/Medium/Hard/Mixed), Time per question (10/15/20/30 seconds), Category
(All plus the curated categories), and Scoring (Flat/Speed).

**Start** opens unscored practice on both screens. When just one player
is still practicing, ready phones name that player. The host can start
early after marking themselves ready. Each game handles its own handoff
to play. The group stays together when the host cancels practice.

At the end, the host can replay, open the game picker or return to the
room. Changing games returns guests and the TV to the same room while
the host browses privately.

## Living-room privacy contract

The TV shows only information the whole room should see: shared prompts,
participation counts, timers, neutral waiting guidance, aggregate tallies,
reveals, and shared recap/standings. It never receives Phone controls or focus.

Each Phone shows only its owner's private interaction: answer choices,
the owner's locked state, busy/error feedback, and eyes-up guidance. A Phone
does not receive another player's raw choice, timing, future prompt, hidden
answer key, or private result before the module's reveal boundary.

## Module loops

### Trivia

The first match opens with an untimed Saturn practice question. Each person
can tap a key, see the result and tap **I’m ready**, or **Skip practice**.
Practice earns no points and uses none of the question pack. The group sees
how many people are ready. When everyone is ready, the TV shows the group
and counts down from three once. Phones direct attention to the TV.
The host can cancel and a guest can ask for a minute before question one.
Quick plays three questions at 15 seconds each. Standard plays ten at 20.

During play the TV centers the prompt between the question number, clock
and anonymous lock count. Phones show the player's name, avatar, score and
four answer keys. **Show question** puts the prompt above the same keys.
One tap locks a choice. The keys stay in place through the reveal.

When everyone answers or time expires, input closes for 690 ms. The question
moves up, the answer appears and each named avatar shows the points earned
in seat order. Flat awards 100 for a correct answer. Speed adds up to 100
based on the time left when the TV accepted it. A phone highlights the
correct option and its owner's choice. The host can pause or resume the
five-second reveal, or advance immediately. A chime marks the correct
answer on TV. Only players who earned points show a gain.

The final standings share ranks for ties. Phones show place, points and
the number correct. **Play again** skips practice and goes straight to the
group and the single count-in. **Back to lobby** keeps seats and settings.

### Nära!

The first match opens with an untimed practice guess. The phone suggests
57 and compares it with 60 for a three-point example. Practice does not
affect scores or use up questions. Players can retry, skip or mark themselves
ready. When everyone is ready, the first question opens immediately. The host
can pause, resume or start directly from practice. Replay skips the lesson.

Read the question on the TV. Enter a whole number from 0 to 100 on the
phone keypad and lock the guess. A check on the player's named board
confirms the lock. After the last lock or timeout, boards flip in place,
the question moves up and the sun reveals the answer. Gold highlights
the closest guesses. Each phone compares its own guess with the answer.

Each step away from the answer adds one point. An exact guess subtracts ten.
An unanswered question adds 100. The lowest total wins and ties share a place.
The answer stays up for six seconds. The host can pause it or move on early. By default, the TV shows round points
under each board and standings every seven questions. Custom can save
TV scores for the final board. Each phone always shows its own score.
The final board offers another game with the same players or a return to Huddle.

Quick uses seven questions and 15 seconds each. Standard uses fourteen and
30 seconds. Custom offers 7, 14 or 21 questions with 15, 30 or 45 seconds each.
The pack has 42 questions. The first reveal explains that the lowest score wins. Sound plays on TV and phones by default. Custom also offers TV only or muted.

### Ordjakten

The first match opens with an unscored 5×5 practice board. The TV traces
SOL, then replays valid practice swipes. Players can skip or tap ready.
Once everyone is ready, a single three-second count-in leads into play.
The host can pause, resume or start directly from practice. Subsequent
rounds and replays begin with the count-in.

Everyone races on the same board. Hold a finger down and trace a word across
neighbouring letters, including diagonals. A tile can only appear once per
word. Retrace the last step to undo it. Release to submit and immediately start
a fresh path. A word needs 3–16 letters. Short, invalid and repeated entries
earn nothing. Only an accepted word shows a point gain on the phone. Each player's accepted words give their boat a boost in a fixed
lane. The TV displays names and total scores throughout the race.

Words of 3, 4, 5, 6 or 7+ letters earn 1, 2, 4, 7 or 10 points respectively.
A word found by exactly one player earns its base value again after the clock
stops. During play the TV calls out lead changes, word lengths and milestones.
It keeps the words private until the bell. When available, the TV replays
the most widely shared word and a longest unique word along their submitted
paths. The phones prompt everyone to watch the TV, then show personal
bonuses while the boats sprint to the finish. The TV can announce a new
leader aloud. At standings, players can review their own shared and unique
words and see what each one scored.
Tied players share a place. Highest total wins. The host starts the next
round, can replay with the same players or can return everyone to Huddle.

Standard uses three 60-second rounds on a 5×5 board. Quick uses one 30-second
round on a 5×5 board. Custom allows 4×4, 5×5 or 6×6, one, three or five rounds
and 30, 60 or 90 seconds per round.

### Studsgolf

Players share a tee and take turns. The first match opens with unscored
practice. Everyone can try a shot and mark themselves ready. The host can
start directly from pause. Play begins as soon as everyone is ready. Replay
goes straight to the first tee. The opening player rotates each hole.

Pull back on the phone and release to shoot, or tap to set direction and
power and tap the centre to shoot. Only the active player can switch the TV
between the whole course and their ball. Waiting phones show whose turn is
next and can send Heja! or Snyggt! to the TV. The camera moves toward
the next ball as play changes hands. In untimed play the active phone and
TV remind the player after 15 seconds without aiming. The TV shows one aim line, the shooter's name and the
stroke count for each player. Reduced motion keeps the wide view.

Obstacles move only during the player's own shot. Other balls mark positions
and do not collide. Water and ravines cost a stroke and return the ball to
its previous lie. Slussviken adds a switch and lock gate, Guldvallen a bank
rail and Klangisen two ice walls. Opened gates and broken panes persist for
that player until the next hole. The original 18 courses keep their numbers.

Each hole allows six strokes at most. The first finish lowers the cap to
the first finisher's stroke count plus two if that is less than six.
Both screens announce a lower cap while others are still playing. A missed timer
costs a stroke. Players outside the cup score the cap plus one. Lowest total
wins, with shared places for ties. The host advances each scorecard, replays
the match or returns to the room.

Quick plays holes 19–21. Standard continues through holes 1–18. Both start
without a timer. Custom offers any starting hole, 1–21 holes, no timer or
15, 20, 30 or 45 seconds per stroke, and sound on the TV, all devices or off.
The host can pause, resume or toggle the timer. The flag and the TV header both
show the hole number within this match.

### Tornkampen

Practice has no time limit. A dotted guide predicts the landing, including
the sideways speed at release. Practice misses cost nothing. Tap **Jag är
redo** to finish practicing. When everyone is ready, the towers reset and a
single three-beat countdown runs over the same lanes. Replays and subsequent
rounds go directly to that countdown. The host can pause all cranes and the
clock during practice, the countdown or play.

Everyone builds at once for 45 seconds. Each player starts with four floors.
Match the phone's tower number to the same numbered lane on the TV and press Släpp on the phone to drop a
floor. A floor adds three metres. Three consecutive perfect drops add an
extra floor and restore the full width. Off-centre drops narrow the tower
and build stress. A miss can knock down up to three floors, leaving at least
one standing. Two lit pips signal a chance for a bonus floor. The stage
marks overtakes, builds a rhythm in the last ten seconds and measures all
towers against one rising line. The final measurement counts a drop released before time ran out.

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
