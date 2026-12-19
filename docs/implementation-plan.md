# Huddle implementation plan

The TV app hosts the room (ADR-01 to ADR-04 in
[`architecture.md`](architecture.md#architecture-decisions)), and Convex is
gone. Trivia is the only installed game. The project
keeps end-to-end tests only. Earlier plans and their evidence are in the git
history.

## Open work

In order of value:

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

- [x] Every e2e flow passes on the LAN host and through the relay.
- [~] The physical party check runs on a real Android TV with mixed phones,
  including a guest network that blocks traffic between devices. Done on an
  Android TV with an iPhone; open items are listed above.
- [x] Independent review of the room host against the retired Convex rules.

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
