# Huddle implementation plan

The TV app hosts the room (ADR-01 to ADR-04 in
[`architecture.md`](architecture.md#architecture-decisions)), and Convex is
gone. Trivia, Nära!, Ordjakten, Studsgolf and Tornkampen share the game picker on Room Protocol 19. The project
keeps end-to-end tests only. Earlier plans and their evidence are in the git
history.

## Open work

The native phone and TV builds require each other. Browser play runs
independently on home Wi-Fi. Confirm the store review path before investing
in listing artwork or public distribution.

1. **Finish the physical party check.** Still to run: switching the iPhone's
   Wi-Fi off and on mid-game, an Android phone (including the release `ws://`
   setting), and a physical Apple TV.
2. **Host the relay** (deferred by the owner on 2026-10-26). Needed only for
   guest Wi-Fi that blocks devices, mobile data and remote TVs. Run it
   behind a host that terminates TLS with `HUDDLE_RELAY_TRUST_PROXY=1`, and
   build the apps with the production `EXPO_PUBLIC_HUDDLE_RELAY_URL` (`wss://`).
3. **Web TVs (Samsung Tizen, LG webOS).** Mark the TV away when the page is hidden, and test on real TV
   browsers.

### Party checks after the interaction review

Use [browser play](tech-stack.md#browser-play-on-a-mac) on home Wi-Fi.
Keep the TV tab visible and click it once for sound. Start with four
players, ideally on a mix of iPhone and Android. Ask a first-time player
to join first and host. Let the group find its own way before offering help.

- [ ] **Join.** Start a timer when the QR code appears. Ask one guest to
  use the printed address and code. Record time to four seated players
  and any help needed. Aim for two minutes without coaching.
- [ ] **Play with four.** Try Quick in Studsgolf. Ask who shoots
  next, cheer, toggle the shared overview, then pause and resume a shot.
  Check the gate and ice walls reset independently for each player.
- [ ] **Change the group.** Back in the room, select Studsgolf before
  player five joins. Can the host find a game for everyone in ten seconds?
  Repeat with Tornkampen before player seven joins if the group grows.
  Skip these checks if there are no extra players.
- [ ] **Recover a seat.** In Trivia, lock one phone, then reopen the same
  tab. On another phone, turn Wi-Fi off and back on. Check the avatar,
  name and score each time. Switch hosts in the room, then end a game
  early and check that everyone returns with the same settings.
- [ ] **Watch a rematch.** Let the group pick a game and play a Quick
  match. Watch how the host starts a rematch from the results screen.
  Ask players to explain the winning score in Nära! or
  when Ordjakten awards the unique-word bonus. Note who
  asks for another round and where people look when the result appears.

After play, ask each person which game they would play again and where
they felt stuck. Record the device, browser, group size, action, observed
result and whether the group recovered without help. Leave personal names
and room links out of the notes.

### Browser play

- [x] Run `pnpm play:web` to serve the display on a Mac and join from
  phone browsers over home Wi-Fi. See [setup](tech-stack.md#browser-play-on-a-mac).
- [ ] Scan with physical iPhone and Android cameras, verify audio, background
  and resume the browsers mid-game, and check a mixed group on home Wi-Fi.

### Release gates

- [x] Add production profiles, build numbering, permission exclusions and
  generated-project checks. See [native builds](tech-stack.md#native-store-builds).
- [ ] Resolve the phone requirement for TV playback. The current passive TV
  has no remote-only path. Check [Apple review rules 2.4.3 and
  4.2.3](https://developer.apple.com/app-store/review/guidelines/) and
  [Google TV controls TV-DP and TV-GP](https://developer.android.com/docs/quality-guidelines/tv-app-quality).
  A playable remote-controlled solo round could address TV input. Check
  independent usefulness of the Phone app too. Either change needs a
  product decision about the existing passive TV and controller contract.
- [ ] Confirm publisher, app names and identifiers, enroll with Apple and
  Google, and link each app to its own Expo project. Back up signing and
  account recovery material privately. Test signed builds via TestFlight
  and Google Play internal testing.
- [ ] Publish support and privacy pages with a monitored contact. Add
  in-app access. Complete both apps' privacy, Data safety, age rating and
  export questionnaires against the signed binaries and actual services.
  Review [Apple privacy requirements](https://developer.apple.com/app-store/review/guidelines/#privacy)
  and [Google Play user data policy](https://support.google.com/googleplay/android-developer/answer/10144311).
- [ ] Capture current screenshots on each target. Verify installation,
  launch icon and animation, real QR scanning, denied camera permission,
  typed codes, Local Network prompts, room restore, discovery on IPv6
  networks, mixed devices, ten seats and interruption during play.
  Repeat with reduced motion and large text on slower phones and TVs.
- [~] Recheck the LAN and relay flows with the current game catalog.
- [~] The physical party check runs on a real Android TV with mixed phones,
  including a guest network that blocks traffic between devices. Done on an
  Android TV with an iPhone; open items are listed above.
- [x] Independent review of the room host against the retired Convex rules.

### Store review rehearsal

1. Install the matching TV and Phone builds on devices on the same trusted
   home network. Allow local discovery. No account or test login is needed.
2. Launch Huddle on the TV. Open Huddle on a phone. Scan the white QR panel
   or decline camera access and enter the four letters manually.
3. Pick a nickname and avatar. The first player hosts. Choose Trivia and
   start a solo round, or join a second phone and interrupt the countdown.
4. Answer on the phone and watch the TV reveal. Finish the round, return
   to Huddle, and relaunch the phone to check the seat survives.

Provide reviewers with both builds and explain the hardware requirements.
The LAN build cannot connect through guest Wi-Fi with client isolation.

### Data to check before publication

| Surface | Data and purpose | Review needed |
|---|---|---|
| Phone | Local guest profile with nickname and avatar. SecureStore keeps the last seat token and TV address for reconnecting. | Confirm profile reset, seat removal, OS backup and uninstall behavior. |
| QR scanner | Optional camera access for decoding a room invitation. The app uses the decoded link. | Verify camera denial and manual entry. Check the final linked SDKs. |
| TV | Room snapshot for recovery, including guest identifiers, nicknames, avatars, seat credentials and game state. Shared screens show names, scores and game progress. | Confirm when stored files are overwritten or deleted. The ten-minute room timeout governs resumption, not guaranteed erasure. |
| Network | Direct local WebSockets carry room and game messages without transport encryption. | Test on trusted networks. Revisit retention, logging, encryption and disclosures before deploying any relay. |

This inventory is for review. The final disclosures depend on the publisher,
distribution choices, SDK behavior and the support service.

## Local-first plan (complete)

The approved scope changes are in
[`project-scope.md`](project-scope.md#rooms-hosted-by-the-tv). Task
dependencies are in `.workflow/tasks.json`.

| Task | Result |
| --- | --- |
| TASK-01 | ADR-01 to ADR-04 and the scope changes approved |
| TASK-02 to TASK-04 | LAN server and discovery spikes on Android TV and Apple TV (spike code since removed) |
| TASK-05 | Versioned Room Protocol in `@huddle/contracts/protocol` |
| TASK-06 | Room host package, `packages/room-host` |
| TASK-07 | Headless TV and protocol bots, `tools/headless-tv` |
| TASK-08 | Room host and web-TV boundaries enforced by `tools/validate-architecture.py` |
| TASK-09, TASK-10 | Phone and TV behind room-client interfaces |
| TASK-11, TASK-16 | LAN server module on Android TV and Apple TV |
| TASK-12 | Room host running inside the TV app |
| TASK-13, TASK-14 | Phone LAN client and the connection problem states |
| TASK-15, TASK-17 | Trivia played to the finish on Android TV and Apple TV |
| TASK-18 | Convex removed |
| TASK-19 | Architecture docs made current |
| TASK-20 to TASK-22 | Rust relay, relay transport and fallback, load check and container image |
| TASK-23 | Web TV build smoke-tested in Chromium |

## Validation ledger

Most recent first.

### Five-game catalog and handoffs

- Room Protocol 19 covers the five-game catalog and new practice and
  reaction commands. Removed the retired game, artwork, font, dependency
  entries and standalone Maestro flow. Paused the Nära! result in the
  headless fixture so the guest can inspect it after automatic play starts.
- Ran `pnpm install --offline --lockfile-only --ignore-scripts`,
  `pnpm verify:dependency-security`, `pnpm typecheck`, `pnpm lint`,
  `pnpm validate:architecture`, `pnpm validate:workflow` and
  `git diff --check`. Lint caught a redundant state update introduced in
  the golf reminder. Removed that update and the checks passed.
- Ran `pnpm --filter @huddle/tv export:web` and
  `pnpm --filter @huddle/phone export:web` with an isolated local relay.
  `pnpm verify:bundle-seam` passed on the fresh phone export.
  Played Quick in Chromium at 1920×1080 with two touch browser phones,
  one at 320×570 with reduced motion, and bots filling the remaining
  seats. Trivia, Nära! and Ordjakten completed with ten players each,
  Studsgolf with four across three holes and Tornkampen with six.
  Checked direct game selection from results, replay, host shortcuts,
  pause, timed results, the untimed golf reminder and both reactions.
  A second Ordjakten race triggered the spoken lead change and showed
  private shared and doubled unique word scores. On the compact host
  screen, Trivia initially pushed the lobby action below the fold. A
  second run after adjusting spacing showed all three actions at 320×570.
- Paired captures of the two-player Nära! entrance, exact-answer reveal
  and exit earned a ship review for TV and guest phone in both motion
  settings. These browser captures do not measure native frame pacing.
  `pnpm sim:status` showed the iPhone simulator shut down and Android TV
  offline. Native verification remains open following the device timeouts
  recorded below.

### Nära! Toppen and Ordjakten word replays

- Room Protocol 18 and state version 2 for both games add unscored practice,
  group readiness, host pause and direct replay. Quick Ordjakten uses one
  30-second 5×5 race. The remaining presets and custom grid sizes stay available.
- Ran `pnpm --filter @huddle/tv export:web` and
  `pnpm --filter @huddle/phone export:web` with a temporary local relay.
  Both games completed Quick in Chromium with a 1920×1080 TV, a 393×806 host,
  a 320×570 reduced-motion guest and eight bots including a long name.
  Checked QR join, practice, pause and resume, numeric guesses, gesture
  input, duplicates, shared and unique word scoring, results and direct
  return to the same lobby. Separate two-player runs covered expired
  guesses, ties, empty races, 4×4 and 6×6 boards and replay with scores reset.
- Paired browser captures covered entry, the reveal and exit in both motion
  settings. The review returned ship for those frames. Web Audio playback
  was observed on the TV. The captures do not measure native frame pacing.
- The first checks caught an unused binding, a conditional hook in the
  shutter and a redundant confirmation on the final return. Fixed all three.
  A browser capture missed a short reveal when the Mac was busy. The rerun
  completed after decoupling screenshot timing from that intermediate phase.
- `pnpm typecheck`, `pnpm lint`, `pnpm validate:architecture`,
  `pnpm validate:workflow`, `git diff --check` and
  `pnpm verify:bundle-seam` on the fresh phone export passed.
- A three-bot Nära! room reproduced a premature reveal when the last
  person yet to guess left during a host pause. Fixed the game logic and
  repeated the sequence with `node --import tsx` and the headless TV.
  The clock stayed frozen until resume. In a ten-player run with one
  guess still missing after a departure, resume kept the question open
  until that player answered. The remaining nine players scored.
- Re-exported the web TV after the fix. In Chromium, the last guest yet
  to guess left a paused ten-player game. The TV and both browser phones
  stayed paused with 11,814 ms on the room clock until the host resumed.
  Nine players completed all seven questions and returned to the lobby.
- `xcodebuild` built the iPhone 17 release simulator target. Started
  `pnpm dev:local` and stopped the first high-load simulator boot. The
  release build on a separate boot joined a four-player room. The
  `pnpm e2e:nara` guest reached the keypad and practice result. Maestro
  spent 48 seconds on one key and the seed timed out before real play.
  Shortened the waits on animated screens in both flows. Stopped the
  overloaded simulator before Ordjakten. Both flows still need a clean
  native run to completion.
- Android TV accepted ten bots and showed the updated room. The emulator
  skipped frames and the bot timed out waiting for the first Nära! guess
  phase. No JavaScript exception appeared in the device log. A second
  attempt with software rendering restored those ten seats and rejected
  the new bots because the room was full. Archived only the matching bot
  snapshot inside the test emulator and retried with two players. The
  development client remained unresponsive before hosting a fresh room.
- Retried Android TV alone with `pnpm exec expo start --port 8081
  --dev-client --offline --no-dev --max-workers 1` from `apps/tv` and
  a warmed bundle. Android reported startup timeouts for System UI, the
  TV launcher and Huddle. A second launch reached the React Native entry
  point, but the capture was black and the room never opened before the
  check timed out. Stopped the emulator and Metro. The cause of the
  initial stall remains unconfirmed. Native TV visuals, frame pacing and
  sound still need verification on a responsive device.

### Studsgolf turns and new courses

- Room Protocol 17 and Studsgolf state version 3 add practice, per-seat
  course time and shot ownership. Quick plays Slussviken, Guldvallen
  and Klangisen. Standard continues through the original 18 holes.
- Exported both clients with `pnpm --filter @huddle/tv export:web` and
  `pnpm --filter @huddle/phone export:web` on separate local test ports.
  Chromium completed Quick with a host, a small reduced-motion guest and
  two bots. Checked QR join, practice, pause during flight, scorecards,
  replay and room return. A separate timed room confirmed that out-of-turn
  shots are ignored, both panes stay intact for other players, a departure
  passes control and a timeout costs one stroke. Verified browser audio
  playback and captured both motion settings for entry, handoff and exit.
- `pnpm typecheck`, `pnpm lint`, `pnpm validate:architecture`,
  `pnpm validate:workflow`, `pnpm verify:bundle-seam` on the fresh phone
  export and `git diff --check` passed after fixing introduced type,
  animation hook and game palette issues.
- The iPhone 17 simulator release build passed with `xcodebuild`. The
  first `pnpm e2e:studsgolf` run stalled at room entry. Fixed an invalid
  timeout in the revised Maestro flow. The iOS driver then timed out
  starting under high simulator load. Native phone play remains unverified.
- Android TV bundled via `pnpm dev:local`. The two-core emulator timed
  out while loading native modules, before opening its room. No native
  gameplay result was available. Both simulator sessions were shut down.

### Tornkampen practice and crane motion

- Room Protocol 16 and Tornkampen state version 2 add untimed practice,
  individual readiness, a single count-in and host pause. The TV resolves
  the smaller blocks with sideways momentum. Results stay over the lanes.
- Exported both web apps using the local play script on separate ports.
  Ran Chromium at 1920×1080 with a host, a reduced-motion guest at 320×570,
  four bots and a long name. Exercised QR join, Quick setup, practice,
  pause and resume, readiness, scoring, collapse, bonus, replay and the
  shutter back to the lobby. A drop at 44,862 ms landed at 45,371 ms
  and counted. Fixed clipping under the combo lights on the small phone.
- Ran `pnpm dev:local` and connected six LAN bots to the Android TV
  emulator. The new shutter initially crashed Android when it removed an
  animated opacity. Kept opacity attached to the game view. The emulator
  restored the previous bot room, so the first retry saw duplicate names.
  Retested with a fresh room through practice, play, a shared win and the
  lobby. The debug emulator dropped frames and delayed inputs, including
  with sound off. Reduced overlapping cues, reused crane trajectories
  and limited pending frame updates.
- The first Standard capture used an outdated screenshot filename and the
  second attempted a timed tap after the game clock expired. The follow-up
  two-player flow waited for the actual phase, paused during play, verified
  round-one totals in round two and returned to the room.
- Used Playwright Clock to inspect the TV and guest controller on entry,
  on release and on return, with and without reduced motion. Corrected
  a flash of the default game by sending the running view to phones before
  clearing setup. Return to the room sends the new setup first.
- Passed `pnpm typecheck`, `pnpm lint`, `pnpm validate:architecture`,
  `pnpm validate:workflow`, `pnpm verify:bundle-seam -- /tmp/tk-live/web/phone`
  and `git diff --check`. The iPhone 17 simulator Release build passed
  `xcodebuild`. The first Maestro run stayed on the identity screen after
  tapping join. Updated the flow to wait for the screen to settle and retry
  only if the join control is still visible.
- `HEADLESS_TV_JOIN_HOST=<LAN address> pnpm e2e:tornkampen` passed on the
  iPhone 17 simulator as the sixth player. The guest tried a practice drop,
  confirmed readiness, played, saw measurement and reached results. Checked
  the largest text size in play and restored the previous size. A second
  capture of both motion settings confirmed that the outgoing lobby kept
  Tornkampen selected and reduced motion removed button travel.
- After the guest transition fix, `pnpm --filter @huddle/room-host typecheck`
  and scoped ESLint passed. The scoped run warned about React plugin
  resolution in the workspace.
- Retried Android TV with host graphics and `expo start --no-dev --minify`.
  Initial launches timed out until `adb reverse tcp:8081 tcp:8083` connected
  the installed app to Metro. Six bots reached results and returned to
  the lobby. Input lag remains open. The sampled bot's median command
  round trip was 4.91 s across eight drops on the emulator and 86 ms
  across 34 drops in the six-player browser run. Check on a physical TV
  before deciding whether native timing is acceptable.

### Trivia practice and reveal

- The TV host starts Trivia directly in practice. Room Protocol 15 and
  Trivia state version 3 cover rehearsal, readiness, the one TV count-in
  and correct totals.
- Ran `pnpm play:web --no-open` and played two Quick matches with a host,
  a reduced-motion guest at 320×568 and eight bots. Reviewed the wipe in
  each direction, a wrong and right practice tap, readiness, long names,
  private locks, hold, resume, automatic advance, ties, replay, skipping,
  cancellation and the return to a full room. Reassigned a duplicate bot
  avatar in the local setup. A separate Speed match awarded 200 for an
  immediate correct answer and zero for a timeout. Verified hidden future
  questions and the unchanged room countdown in Nära!.
- `pnpm verify:bundle-seam -- .expo/play-web/phone` passed on the fresh
  export. Used `pnpm sim:status`, `pnpm dev:local` and `pnpm sim:phone`.
  The sandbox blocked simulator discovery. Retried outside it. The build
  succeeded and installed despite the wrapper’s ten-second install timeout.
  Verified the installed bundle with `xcrun simctl`.
- On the iPhone 17 release build two code-only `pnpm e2e:trivia` runs
  stopped at join. The release build needs a LAN endpoint. Used
  `HEADLESS_TV_JOIN_HOST=<Mac LAN IP> pnpm e2e:trivia` and opened the same
  link with `xcrun simctl openurl`. Maestro passed through the first answer
  at the largest text size. Adjusted the header and subtitle scaling after
  seeing the name split across two lines. Rebuilt with `xcodebuild`,
  installed and launched via `xcrun simctl` and repeated the same LAN
  Maestro command without manually opening the link. It passed and the
  name and instruction now fit. Restored the simulator's text size.
- Launched `huddle_tv` with the Android emulator and `adb` against
  the TV Metro bundle. System UI stopped responding during cold boot.
  Retried after the room opened. Ten bots played all three Quick questions,
  held and advanced reveals, reached tied final scores and returned to
  the same room. Reviewed captures with long names. The slow emulator
  could not establish real-device motion smoothness or speaker quality.
- `pnpm typecheck`, `pnpm lint`, `pnpm validate:workflow` (including
  architecture), `pnpm validate:packs` and `git diff --check` passed. Fixed
  an unsupported StyleSheet constant, an effect updating state directly
  and unnamed memo components introduced during implementation.

### Party flow and replay

- Ran `pnpm typecheck`, `pnpm lint`, `pnpm validate:architecture`,
  `pnpm validate:workflow`, `pnpm validate:packs` and `git diff --check`.
  After the large-text adjustment, repeated `pnpm --filter @huddle/phone typecheck`
  and `pnpm exec eslint apps/phone/src/screens/join-identity-screen.tsx --max-warnings=0`.
- Ran `pnpm --filter @huddle/tv export:web` and
  `pnpm --filter @huddle/phone export:web`. The fresh phone export passed
  `pnpm verify:bundle-seam -- .expo/play-web/next-phone`.
- Played the full catalog at the time through results and replay with local browsers and
  bots. Checked QR and manual join, small screens, reduced motion, suggestions,
  host transfer, player limits, cancelling an exit and leaving during play.
  Two standard Nära! matches in one room showed 28 distinct questions.
  Opening the private Studsgolf map left the other player's aim on TV.
- Used `pnpm dev:local`, `adb`, `xcodebuild` and `xcrun simctl`. Android TV
  stopped responding during the emulator's cold boot. Relaunching after boot
  worked with four, five and ten seats and a return from Nära! to the same room.
  On iPhone 17 the largest text size pushed the avatar grid below the fold.
  Rebuilt and verified both rows and the join button together.
- Ran `tools/e2e-flow.sh` with `e2e/trivia-answer.yaml` on iPhone 17 with
  the largest text size. Maestro missed the countdown on the first attempt.
  The same flow passed with a local host waiting ten seconds in the lobby
  before starting the normal five-second countdown. Physical checks remain open.

### Tornkampen

- Linked the new workspace using `pnpm install --offline --ignore-scripts`
  with the existing pnpm store. No new external dependency was needed.
  Corrected the new game's initial type and lint failures for a readonly
  player list and an unused import.
- Ran `pnpm typecheck`, `pnpm lint`, `pnpm validate:architecture`,
  `pnpm validate:workflow`, `pnpm verify:dependency-security` and
  `git diff --check`. Exported both apps with
  `pnpm --filter @huddle/tv export:web` and
  `pnpm --filter @huddle/phone export:web`. Ran
  `pnpm verify:bundle-seam -- .expo/play-web/phone` on the phone export.
- Played through QR join, setup, drops, collapses, bonuses, height
  measurement, standings and replay in Chromium and WebKit across the
  two runs. Tested a host, a small guest controller, four bots and a long
  name. The first QR capture ran before the lobby finished appearing.
  Aligned the bot clock with the TV after observing late drops. WebKit
  exposed slow image updates and blocked audio. Switched the moving
  scenery to one web canvas and the browser sounds to Web Audio.
- Ran `pnpm sim:status`, `pnpm dev:local` and `pnpm exec expo export:embed`
  with Hermes for iOS. The first `pnpm e2e:tornkampen` attempt failed
  during simulated Bonjour discovery. Used `tools/e2e-flow.sh` with the
  test TV's LAN address in the join link. Added a swipe to bring the
  last game above the fixed picker footer before tapping it.
- The iPhone 17 showed the controller, a perfect drop, a bonus lamp and
  final standings with five bots. Checked the largest text size. Maestro
  initially ended its final assertion during measurement, so the results
  wait now covers the full time since the drop. The Tornkampen seed accepts
  `HEADLESS_TV_JOIN_HOST` to reproduce the direct join.
  The final `pnpm e2e:tornkampen` run with this override passed on
  iPhone 17, including the guest results and leave control.
- Played a six-seat round on the Android TV emulator with double text
  size. The first client connected before the TV had started listening.
  The second attempt reached the final measurement and a shared win.
  The debug emulator dropped frames. Switched sprite positioning to
  transforms and moved the live metre count to the header to keep tower
  labels clear.
  Verify frame pacing and haptics on physical hardware.
- Re-exported both web apps and checked two controllers with Turbo, a
  fixed fake-out, five rounds selected, sound off and reduced motion.
  In a six-player WebKit round, a drop at 44,849 ms landed at 45,239 ms
  and counted before measurement. Checked sound starts, the new ruler
  position, a 132 m tower and replay. The phone bundle check passed.

### Studsgolf tour

- Ported 18 courses in three worlds to the TV and phone. Standard plays
  the tour, Quick plays the first hole and Custom can start anywhere.
  Updated the four-player Maestro flow for the opening wide view.
- Ran `pnpm typecheck`, `pnpm lint`, `pnpm validate:architecture`,
  `pnpm validate:workflow` and `git diff --check`. The first in-progress
  game typecheck caught views still expecting three courses. The first
  lint pass caught a synchronous reset in the phone feedback effect.
  The controller now clears the reaction on each new shot phase.
- Ran `pnpm --filter @huddle/tv export:web` and
  `pnpm --filter @huddle/phone export:web` to separate temporary directories
  with the existing local relay, then `pnpm verify:bundle-seam` on the phone
  export. Played a full four-seat match in Chromium at 1920×1080 with a
  390×844 guest controller, three bots and long names. Checked the full
  tour through final totals. In a separate two-seat run, bots that aimed
  from their current lie sank the ball on every course within six strokes.
  Human difficulty still needs a party playthrough.
- In WebKit, used a 320×568 host and reduced motion. Chose two holes
  starting at Midnattssol, opened the private map while another seat
  aimed and locked a shot by tapping the dial and then the centre.
- `pnpm sim:status` needed simulator access outside the sandbox.
  The iPhone 17 Release build passed with `xcodebuild -jobs 2`. Stopped
  the simulator during a high-load boot. `xcrun simctl install` could
  not run during shutdown. `pnpm e2e:studsgolf`, native phone visuals
  and physical haptics remain unverified.
- Used `pnpm dev:local` and `adb` with the Android TV emulator at double
  text size. After the initial connection raced Metro, four bots played
  Midnattssol, wrapped to Fyrholmen and replayed from Midnattssol. One
  seat briefly reconnected under emulator load. Saw a frame with balls
  before the course loaded. Added a hold on the wipe and loaded the next
  course behind the scorecard. The native rerun timed out during startup,
  then restored the previous paused match and refused the same bot names.
  Stopped both simulators and the temporary Metro servers.

### Studsgolf

- Linked the new workspace using `pnpm install --offline --ignore-scripts`
  with the existing pnpm store. The first sandboxed command pointed at a
  different store and made no changes. Added a four-player guest flow for
  `pnpm e2e:studsgolf`.
- Ran `pnpm typecheck`, `pnpm lint`, `pnpm validate:architecture`,
  `pnpm validate:workflow`, `pnpm verify:dependency-security` and
  `git diff --check`. Corrected an initial lint failure in the map marker
  layout and a cleanup warning in the web sound bank. An early package
  typecheck ran before the phone screen existed.
- Exported fresh TV and phone bundles with `pnpm --filter @huddle/tv export:web`
  and `pnpm --filter @huddle/phone export:web`. Ran `pnpm verify:bundle-seam`
  on the phone export. Chromium covered two touch controllers, two bots,
  a small guest screen, long names, overview, lock, all three holes, scores
  and replay. Also checked two and three seats, reduced motion, shot timeout
  and refusal to start with five players.
- WebKit exposed interrupted audio on rapid collisions. Preloading individual
  browser clips fixed it. Replayed a four-player stroke in WebKit with both
  mobile layouts and verified the aim preview and audio playback through
  the first hole in one. A tap without a drag left the dial active.
- Ran `pnpm dev:local` and played all three holes through replay on the Android
  TV emulator with four bots and double text size. Retried after the initial
  connection raced app startup and the bot script duplicated a nickname.
  Restored emulator settings and stopped the development servers.
- `pnpm exec expo export:embed` and Hermes produced an iOS bundle. The iPhone
  17 simulator put the Mac under heavy load, so it was shut down during
  `xcrun simctl install` before Maestro started. Native iPhone play and
  physical device haptics still need verification.

### Ordjakten

- `pnpm typecheck`, `pnpm lint`, `pnpm validate:architecture`,
  `pnpm verify:dependency-security` and `git diff --check` passed. Registered the
  new word data attribution after `pnpm validate:workflow` flagged it.
- Exported both apps with `pnpm --filter @huddle/tv export:web` and
  `pnpm --filter @huddle/phone export:web`. `pnpm verify:bundle-seam` found
  no TV boards in the fresh phone export.
- Played on a 1920×1080 web TV with two Chromium touch controllers and eight
  bots. Checked a 5×5 round, an isolated tap followed by a new swipe, repeated
  words, score updates and bonus points. A recording action outlasted the
  timer after the last word. The match reached the podium with 21 base points
  and 7 extra for the one unique word.

### Avatars and room controls

- Exported both browser apps with `pnpm --filter @huddle/tv export:web`
  and `pnpm --filter @huddle/phone export:web`. In three ten-player
  Chromium rooms, all thirty characters took a turn wearing the crown.
  Corrected a fractional-width ellipsis on a long name and checked both rows.
- Chromium and WebKit covered the three picker pages, a taken avatar, a saved
  choice on rejoin, the guest and host grids, cancelling a removal, returning
  from player management and transferring the host role in both directions.
  WebKit reached the first question of all three games with ten players.
  Checked the updated Trivia symbol in the picker, lobby and TV strip.
- With `pnpm dev:local`, Android TV displayed a full room and a host change
  at 2× text size with animations disabled. Connections attempted during
  Metro startup failed until the emulator opened its room port.
- Built the iPhone 17 simulator app with `xcodebuild` in Release mode and
  installed it with `xcrun simctl install`. Maestro rejected a temporary
  flow's absolute screenshot path. Using the default output folder fixed
  the run. The phone selected the cat and joined nine long-named players.
  At maximum text size, long names split inside words and the footer was
  clipped. The player grid now uses one column above 130% text size and
  link labels use the available width. Changing the system text size
  remounts this screen so iOS measures the header and footer again.
  Kept the nine bots connected for this check to prevent a host handoff.
- `pnpm typecheck`, `pnpm lint`, `pnpm validate:architecture`,
  `pnpm validate:workflow`, `pnpm verify:bundle-seam` on the exported
  phone app and `git diff --check` passed.

### Local browser play

- Ran `pnpm play:web --no-open` and `pnpm play:web` on macOS. Decoded the
  initial and compact TV tickets, enlarged ticket and host phone ticket.
  Chromium and WebKit opened the LAN link, joined as host and guest,
  restored seats after phone and TV reloads and answered a Trivia question.
- Ten independent Chromium phone browsers completed Trivia
  and Nära! on the Mac display, including the halfway standings in a
  14-question match.
  Ten WebKit phones also completed Trivia. Checked host and guest views,
  long names, reduced motion, an eleventh join, game suggestions, settings,
  cancelled starts, results, host transfer, removal and leaving the room.
- The browser review found clipped names and choices, an unscrollable
  category list and frozen dimensions after resizing. Rechecked the
  corrected screens at phone widths from 320 to 430 pixels. The two
  ticket sizes still decoded in both browsers. Restoring a saved room
  skipped the new two-second TV opening. Verified a mid-game TV reload,
  automatic resumption when a phone returned, and the host continuing
  with eight phones away.
- An incomplete join URL previously returned a blank 404. Checked the
  phone server on a separate local port with an incomplete code and an
  overlong link. Both now provide a way to enter the correct code.
- The first browser run blocked exported fonts under `.pnpm`. The launcher
  now serves those paths. Follow-up runs verified the fonts, browser
  navigation and label sizing. Physical camera and Wi-Fi checks remain open.
- Ran `pnpm typecheck`, `pnpm lint`, `pnpm validate:architecture`,
  `pnpm validate:workflow`, `pnpm verify:dependency-security`,
  `pnpm verify:bundle-seam -- .expo/play-web/phone` and `git diff --check`.
  Expo exports for iOS phone and Android TV also passed, along with the
  bundle check on the iOS export.

### Nära! and the shared room

- Ballonglyftet keeps up to ten named balloons in seat order. The phone
  controller, answer reveal, sounds and flight follow the TV clock. Check
  viewing distance and sound timing on physical TVs.
- Both apps use the same registered game and TV-hosted rules. Ship the
  updated phone and TV builds together. The phone slider, per-player score,
  checkpoints and replay use the same seats as the rest of Huddle.
- `pnpm e2e:nara` covers a guest suggestion, selecting a number, locking
  the guess and showing the private result.

### The shared room

- Room Protocol 6 introduced the two-game picker. Huddle keeps the seats on the TV while
  phones browse. Suggestions are tied to seats. The host applies a game
  and settings together. Starting from the room gives everyone five seconds
  to interrupt. Returning keeps the game and settings.
- Compared the saved Huddle join, identity, invitation, settings and full
  room views with the original join-code concept. Removed the carousel,
  shared browsing indices and unused room transitions.
- Ran `pnpm install --frozen-lockfile`, `pnpm validate:architecture`,
  `pnpm typecheck`, `pnpm lint`, `pnpm validate:workflow`,
  `pnpm verify:dependency-security` and `git diff --check`. The initial
  type errors were introduced during the edit. Completing the controller
  and using `StyleSheet.absoluteFill` fixed them. The checks passed.
- Used `pnpm sim:status`, the existing `pnpm dev:local --clear` session,
  `adb reverse tcp:8081 tcp:8081`, `adb forward tcp:7789 tcp:7777`,
  `xcrun simctl launch` and `maestro --device <iPhone> test <flow>`.
  The first ten-seat match on Android TV and iPhone covered five questions,
  tied favourites, standings, replay, final scores and returning to Huddle.
  Earlier runs hit the retired swipe picker and a fixture timeout during
  simulator startup. The follow-up room check exposed a stale phone seat
  during a development reload. The TV's live session now takes precedence.
- Removed the separate Ready screen, unused commands and duplicate TV
  routing. The crowded-room and host-handoff flows watch the live lobby.
  The Trivia fixture uses the same countdown as a host phone.
- Ran `pnpm --filter @huddle/phone exec expo export --platform ios --max-workers 1 --output-dir <dir>`
  and `pnpm verify:bundle-seam -- <dir>`. The export passed and contained
  neither question pack. The running Metro bundle still contained an
  earlier game description, so both servers were restarted with
  `pnpm dev:local --clear`. Checked the served iOS and Android bundles
  with `curl`. Both now include the latest game description and omit
  the old Ready flow. The first headless emulator retry timed out during
  startup before a room opened. The Android TV emulator retry passed with
  ten long-named bots. The tenth join stopped a Trivia countdown, a guest
  stopped the next countdown.

### Trivia final scoreboard

- Updated the TV boards after reviewing four-, eight- and ten-player
  designs. Testing is paused at the owner's request. The checks below
  predate this change.

### Showtime Trivia

- Ship the TV and phone together on Room Protocol 5. The TV now closes
  answering before revealing the solution, then awards points. The host
  can pause the reveal countdown, resume it or advance to the next question.
- `pnpm install --no-frozen-lockfile` replaced the old game fonts in both
  apps. The first sandboxed install could not reach the registry.
- `pnpm dev:local --clear` served the Android TV emulator and iPhone 17
  simulator. Played five questions with eight bots, then with an iPhone
  guest and nine bots, long names, reduced motion and maximum iPhone text.
  Checked anonymous locks, scoring, hold and resume, tied ranks and final
  scores. The host phone also returned the room to Huddle.
- These checks caught issues introduced by the redesign. Centered the
  answer between equal-width decorations, let the reveal fit long text,
  kept single-word keys on one line and fixed a seam in the button artwork.
- `pnpm typecheck`, `pnpm lint`, `pnpm validate:workflow` (includes
  architecture), `pnpm validate:packs`, `pnpm verify:dependency-security`
  and `git diff --check` passed. The iOS export from
  `pnpm --filter @huddle/phone exec expo export --platform ios` passed
  `pnpm verify:bundle-seam`.
- `pnpm e2e:trivia` passed on the iPhone simulator. Extra Maestro runs
  alongside the software-rendered TV emulator missed timed taps. A separate
  cleanup flow expected the room when the phone was already on the join
  screen. After Fast Refresh left the previous room visible on TV, restarting
  the development app and playing a new eight-player Movies round confirmed
  the centered answer, including “Ratatouille”.
- With the emulator stopped, `tools/e2e-flow.sh` passed a temporary solo
  Maestro flow on the iPhone against `tools/headless-tv/headless-tv.ts`.
  It covered Show question, answer submission, Hold, Resume and the next
  question.

### Native beta preparation and launch

- `pnpm install --frozen-lockfile --prefer-offline` populated a disposable
  checkout for native builds. The offline-only attempt lacked cached
  dependencies. No dependency versions changed.
- `pnpm --filter @huddle/phone prebuild --no-install` and
  `pnpm --filter @huddle/tv prebuild --no-install` regenerated the native
  projects. Both `pod install --no-repo-update` runs passed. The first
  direct tvOS pod install exposed an existing React Native SVG alias issue
  outside the pnpm wrapper. The generated Podfile now supplies the alias.
  Expo still warns about optional system UI styling. The native Expo Router
  module is skipped on tvOS.
- `pnpm verify:release --android --apple` passed. A first version of the
  new checker misread quoted Xcode identifiers. That was fixed.
  `plutil -lint` passed on both generated Apple privacy manifests.
  `NODE_ENV=production ./gradlew :app:processReleaseManifest` in each
  Android project and `pnpm verify:release --merged --apple` passed.
  The first merged phone manifest revealed inherited biometric permissions.
  The final one excludes them. The initial local Android
  `:app:bundleRelease` jobs were stopped for the launch changes. Full AABs,
  signed archives and store submissions still need verification.
- `pnpm typecheck`, `pnpm lint`, `pnpm validate:workflow` (including
  architecture), `pnpm validate:packs`, `pnpm verify:dependency-security`
  and `git diff --check` passed. During the refactor the checks flagged a
  state update in an effect, an empty TV feature directory and the removed
  phone UI entrypoint. All three are resolved.
- Fresh `expo export --platform ios --max-workers 1` runs passed for both
  apps. `pnpm verify:bundle-seam -- <phone-dir>` confirmed the phone
  excludes Trivia question content.
- `./gradlew :app:assembleDebug -PreactNativeArchitectures=x86_64 --max-workers=2`
  and `adb install -r` passed for Android TV. The cold emulator initially
  showed black during a heavily loaded debug start. It reached the room.
  With `pnpm dev:local` and local bots, the 1080p emulator showed the empty
  ticket, compact and expanded tickets with two long names and all ten
  seats filled. `node tools/run-simulators.mjs tv --dry-run` confirmed the
  debug APK path and port forwarding.
- The iPhone simulator passed `pnpm e2e:trivia` and
  `pnpm e2e:room-handoff`. The latter initially landed on the scanner
  during a live navigation edit. The stack now lists home first. The
  seat and handoff flows now look for the current host and room labels.
- With `pnpm dev:local`, the iPhone 17 simulator also passed
  `pnpm e2e:phone-starts` and `pnpm e2e:seat-restore` after simulator URL
  and XCTest snapshot timeouts during concurrent builds. A fresh
  `xcodebuild` debug build and `xcrun simctl install` confirmed the blue
  app icon, launch artwork and transition to the join screen.
  `pnpm --filter @huddle/tv export:web -- --max-workers 1 --output-dir <dir>`
  passed.

### Design cleanup

- Removed the historical concept boards, duplicate specifications, unused
  picker and frame styles, and unused shared presentation components.
  The current visual reference is [Huddle design](design/playroom/README.md).
- `pnpm typecheck`, `pnpm lint`, `pnpm validate:workflow` (including
  architecture), `pnpm validate:packs`, `pnpm verify:dependency-security`
  and `git diff --check` passed. The sandbox blocked registry access.
  With network access, `pnpm audit:prod` found no known vulnerabilities.
- Fresh exports passed with
  `pnpm --filter @huddle/phone exec expo export --platform ios --max-workers 2 --output-dir <phone-dir>`
  and `pnpm --filter @huddle/tv export:web -- --max-workers 2 --output-dir <tv-dir>`.
  `pnpm verify:bundle-seam -- <phone-dir>` confirmed the question pack stays
  out of the phone bundle.

### Huddle and Trivia design

- Huddle handles name and avatar selection, the white join ticket, ten seats,
  settings and readiness. The host can enlarge the ticket from the phone.
  Deploy Phone and TV together on Room Protocol 4. Trivia owns both screens
  from intro through results.
- `pnpm install --no-frozen-lockfile` updated the lockfile for the typefaces
  and phone QR encoder. `pnpm verify:dependency-security`, `pnpm audit:prod`
  and `pnpm validate:packs` passed. The audit reported zero known findings.
- `pnpm typecheck`, `pnpm lint`, `pnpm validate:architecture`,
  `pnpm validate:workflow` and `git diff --check` passed after fixing a
  duplicate import and an outdated design reference introduced by the
  redesign. One concurrent architecture run saw a removed file mid-edit.
  The subsequent run passed.
- A fresh `pnpm --filter @huddle/phone exec expo export --platform ios --max-workers 2 --output-dir <dir>`
  passed `pnpm verify:bundle-seam -- <dir>`. The phone bundle excludes the pack.
- With `pnpm dev:local --clear`, the iPhone 17 simulator passed
  `pnpm e2e:trivia` and `pnpm e2e:crowded-room`. The latter used the largest
  text setting and reduced motion. The 1080p Android TV emulator showed the
  ten-seat restored room, a fresh room and the live host session. A Maestro
  host flow covered enlarging and closing the ticket, Standard, Custom,
  Quick, countdown, answering, reveal and returning to the same room from
  final scores. Temporary guests filled eight and ten seats on Android TV.
  The first capture attempt used
  an unsupported absolute path. Relative screenshot paths worked.
- The local QR decoder read the same room and TV ID from the compact and
  enlarged TV tickets and the phone invitation. The simulator used a forwarded
  port. Camera scanning still needs a physical phone. Rebuild both native
  apps to check launcher and splash artwork.

### Trivia room and dependency cleanup

- `pnpm install --frozen-lockfile`, `pnpm verify:dependency-security` and
  `pnpm audit:prod` passed. The production audit went from 81 findings
  (two critical) to zero without advisory exclusions. Both Expo install
  checks still recommend TypeScript 6. The existing 5.9.3 compiler stays
  until a separate major upgrade.
- `pnpm typecheck`, `pnpm lint`, `pnpm validate:architecture`,
  `pnpm validate:workflow`, `pnpm validate:packs` and `git diff --check`
  passed. The first runs exposed a new TypeScript narrowing error and a
  stale QR package version check, both fixed. Lint also found pre-existing
  untracked Convex scratch scripts. Its exclusions now cover those local
  files. The Trivia pack contains 480 questions across 12 categories.
- `pnpm --filter @huddle/phone exec expo export --platform ios --max-workers 2 --output-dir <dir>`
  and `pnpm verify:bundle-seam -- <dir>` passed on a new export.
- Against `pnpm dev:local --clear`, `pnpm e2e:trivia` passed on the iPhone 17
  simulator after a timeout during a concurrent emulator boot.
  `pnpm e2e:crowded-room` passed with ten players and the largest iOS text size.
  A separate Maestro run against an empty headless TV covered hosting,
  switching Standard → Custom → Quick, starting the countdown and
  answering on the phone. The first capture attempt used an unsupported
  absolute screenshot path. Relative output names worked.
  That cleanup used Room Protocol 3. The current platform uses version 4.
- The Android TV emulator timed out on a cold boot under load. Restarting
  from its boot snapshot and relaunching Huddle with `adb reverse tcp:8081 tcp:8081`
  worked. A 1080p reduced-motion check of ten restored seats flagged the
  full room message when phones were away. The corrected screen shows
  reconnect instructions. The original motion setting was restored.
- `pnpm --filter @huddle/tv export:web -- --max-workers 2 --output-dir <dir>`
  with `EXPO_PUBLIC_HUDDLE_RELAY_URL=ws://127.0.0.1:8787` ran in Chromium
  at 1920×1080. The relay and `tools/headless-tv` bots exposed overlapping
  seats during setup. Each slot now reserves its width during the entrance.

### Audit follow-ups

The room host's view projections, setup helpers and game event pipeline
moved to `views.ts`, `setup.ts` and `game-runtime.ts` (`room-host.ts` from
1,086 to 942 lines). Both TV shells run on one core, `hosted-room.ts`. The
phone's commands and views take the Session Token directly, and its link
class lives in `tv-link.ts`. The relay reads the client address from
`X-Forwarded-For` behind a trusted proxy (`HUDDLE_RELAY_TRUST_PROXY=1`).
The architecture validator dropped its rules for long-deleted paths and
splits its rules into `tools/architecture/`.
Checked: typecheck, lint, both validators (and two deliberate violations they
caught), `pnpm relay:check`, the web TV export, the Trivia and
host-handoff flows, two relay clients behind one proxy address, and the
Apple TV app opening a room, seating a bot, and keeping the room through the
background and a restart.

### Session and presence cleanup

Removed the TV's Convex-era session layer: the TV session token and its
SecureStore copy, the no-op TV heartbeat, the `deployed` flag and the
retrying room opener (the TV app no longer depends on `expo-secure-store`).
`TvRoomClient` is `openRoom`, `useView`, `useStillOpen` and `useLanJoin`.
Fixed on the way: a failed LAN server start was cached, so the TV never
retried. The phone keeps one seat record in SecureStore, owned by the room
client and written in order, in place of the SecureStore token plus the
AsyncStorage record and the late-answer restore logic. The room host's
one-second sweep now flushes views only when it changed something. CI runs a
Relay job (`cargo fmt`, `clippy`, `cargo deny`). Checked: typecheck, lint,
both validators, all six e2e flows (one Trivia run right after a cold
simulator boot timed out and passed on two reruns), a phone force-quit and
relaunch that went straight back into the running game, and the Apple TV app
opening a room, stopping its server in the background, keeping the same code
after returning, and restoring it after a restart.

### Physical party check (Android TV and iPhone)

Release builds on home Wi-Fi with no relay: the TV app (`armeabi-v7a` APK) on
a Philips 75PUS8506 running Android 11, installed over `adb` on Wi-Fi, and the
phone app on an iPhone XS Max. The owner ran the checklist and every step
passed: the TV invitation with no remote focus, the Local Network prompt,
joining by QR code and by typed code, Trivia alone, locking the phone mid-game, the TV's
Home button and a force-close and reopen (same room, players and Host), Local
Network turned off, leaving, the largest text size and Reduce Motion.

### Room host review and follow-ups

An independent reviewer compared `packages/room-host` with the Convex rules
as they were before TASK-18. Rate-limit numbers, join checks, Host
succession, readiness, the countdown, the game runtime and redaction matched.
Fixed: a TV restart or return from the background marked every seat away and
moved the Host; a phone could send its own `msRemaining`; a second
`joinRoom` on one connection left an orphan seat; idle unseated connections
could fill the 32-connection cap; every ping flushed every view; refused
commands spent rate-limit tokens; out-of-range arguments closed the socket;
hidden join screens kept asking for availability. Android release phones
now allow `ws://` through `apps/phone/plugins/with-lan-cleartext.js`. Kept on
purpose: the room code in `welcome`, which the TV already announces through
Bonjour. Each fix was checked with a fake-clock script against `RoomHost`
and all six e2e flows.

### Relay (TASK-20 to TASK-22)

`relay/huddle-relay` (tokio, axum, tracing) forwards frames unread and
enforces frame size, rooms, phones per room, connections per IP, rates and
idle timeouts. `hostThroughRelay` in `@huddle/room-host` hosts through it;
the phone tries the TV's addresses, then the relay, and looks up a typed
code on the relay when Bonjour finds nothing. All six e2e flows pass
relay-only. Load check with `relay/huddle-relay-load`, 1,000 rooms of ten
phones, about 10,000 frames a second each way, zero failures:

| Run | Peak memory | phone → TV p95 | TV → phone p95 |
| --- | ---: | ---: | ---: |
| Native release build | 165 MB | 1.97 ms | 1.22 ms |
| Container, 1 CPU and 512 MB | 186 MiB | 5.77 ms | 16.88 ms |

The first run used 1.5 GB because each socket kept axum's 128 KiB read
buffer; the relay now uses 4 KiB.

### Web TV smoke test (TASK-23)

A web export of the TV app (`pnpm --filter @huddle/tv export:web`) ran at
1920×1080 in Chromium, hosted through the relay, played Trivia with the
iPhone simulator, and restored a running game after a reload. Gaps for a
Tizen or webOS shell: storage is `localStorage`, networking is
relay-only, and `crypto.randomUUID` needs a secure context.

### Code improvements after the audit

The room host's commands moved into `packages/room-host/src/commands/`, and
the join screen's logic into `apps/phone/src/screens/use-join-identity.ts`.
The TV now pushes `availability` to a join form that asked, so the phone no
longer polls; this is protocol version 2. New flows `e2e:seat-restore` and
`e2e:room-handoff` cover a relaunch and moving to another room. The seated
room hook shares its action state (`use-room-action.ts`) and game actions
(`use-game-actions.ts`), the Trivia TV screen is split by stage, and the
pinned artwork moved to `tools/architecture/assets.json`. A second pass gave the room host a
`RoomCore` class, shared `useOncePerKey` and `useStageScale` hooks in the game
kit, split the Trivia phone screen, the seated runtime screens and the TV
seat components, and removed dead exports and validator code.

### TV-hosted rooms on simulators (TASK-11 to TASK-18)

Trivia played to the finish with nine bots and a guest iPhone on
the Android TV emulator (119 s) and the
Apple TV simulator (110 s). The Maestro flows were ported to the
headless TV, and Convex was removed with its seeds, env files and
dependencies.

## Non-negotiable constraints

- Do not change session-token authority (a token proves exactly one seat),
  room lifecycle, stable avatar IDs, or the `GameModule` seam.
- The TV screen remains display-only and the Phone remains the controller.
  The TV app hosts the room but never gains controls or focus targets.
- Browser play uses the existing TV and phone screens and the same game
  catalog. Keep Invite Friend and unimplemented settings out of scope.
- Keep private player choices, timing and unrevealed game content off the TV
  screen and out of other players' Phone projections.
- Any change an older phone or TV would misread bumps `PROTOCOL_VERSION`.
