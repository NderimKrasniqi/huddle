# Huddle implementation plan

The TV app hosts the room (ADR-01 to ADR-04 in
[`architecture.md`](architecture.md#architecture-decisions)), and Convex is
gone. Trivia and Soffpanelen share the game picker on Room Protocol 6. The project
keeps end-to-end tests only. Earlier plans and their evidence are in the git
history.

## Open work

Start with a coordinated native beta. The phone and TV builds currently
require each other. Confirm the store review path before investing in
listing artwork or public distribution.

1. **Finish the physical party check.** Still to run: switching the iPhone's
   Wi-Fi off and on mid-game, an Android phone (including the release `ws://`
   setting), and a physical Apple TV.
2. **Host the relay** (deferred by the owner on 2026-10-26). Needed only for
   guest Wi-Fi that blocks devices, phones on mobile data, and web TVs. Run it
   behind a host that terminates TLS with `HUDDLE_RELAY_TRUST_PROXY=1`, and
   build the apps with the production `EXPO_PUBLIC_HUDDLE_RELAY_URL` (`wss://`).
3. **Web TVs (Samsung Tizen, LG webOS).** Mark the TV away when the page is hidden, and test on real TV
   browsers.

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

### Soffpanelen and the shared room

- Both apps use Room Protocol 6. Huddle keeps the seats on the TV while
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
- Ran `pnpm e2e:soffpanelen` on an iPhone 17 simulator with maximum text
  and reduced motion enabled. It passed game suggestions, the countdown,
  changing a vote, a tied reveal and guest permissions. Restored the
  previous simulator preferences. The large-text capture prompted a
  shorter countdown header so the room code no longer crowds the name.
- Ran `pnpm --filter @huddle/phone exec expo export --platform ios --max-workers 1 --output-dir <dir>`
  and `pnpm verify:bundle-seam -- <dir>`. The export passed and contained
  neither question pack. The running Metro bundle still contained an
  earlier game description, so both servers were restarted with
  `pnpm dev:local --clear`. Checked the served iOS and Android bundles
  with `curl`. Both now include the latest game description and omit
  the old Ready flow. The first headless emulator retry timed out during
  startup before a room opened. The Android TV emulator retry passed with
  ten long-named bots. The tenth join stopped a Trivia countdown, a guest
  stopped the next countdown, and Soffpanelen returned to the same ten
  seats with five questions and 45 seconds selected. The captures prompted
  a word-boundary adjustment for long names on the sofa.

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
- Do not add Invite Friend, a phone web client or fake settings. A web build
  of the TV app exists only as the TASK-23 smoke test.
- Keep private player choices, timing and unrevealed game content off the TV
  screen and out of other players' Phone projections.
- Any change an older phone or TV would misread bumps `PROTOCOL_VERSION`.
