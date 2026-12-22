# Huddle architecture

The TV app hosts the room (ADR-01). Phones connect to it over Wi-Fi and speak
the versioned Room Protocol; there is no backend. Technology versions live in
[`tech-stack.md`](tech-stack.md); product behavior lives in
[`project-scope.md`](project-scope.md).

## System architecture

```text
Phone app ── Room Protocol over WebSocket ──┐
  LAN room client, lan-discovery module      │
                                             ▼
                     ┌──────────────────────── TV app ────────────────────────┐
                     │ Shell: LAN server module (Kotlin / Network.framework),  │
                     │   advertising, snapshot file, background/foreground     │
                     │ @huddle/room-host: seats, Host, presence, setup,        │
                     │   countdown, game runtime, rate limits, redaction       │
                     │   → @huddle/game-registry/logic → each game's rules     │
                     │ TV screens: read the host's shared views in-process     │
                     └─────────────────────────────────────────────────────────┘
Optional: relay/ (Rust) forwards frames between phones and a TV they cannot
reach directly, or a TV that cannot listen, such as a web TV (ADR-03, ADR-04).
```

### Workspace and dependency direction

```text
apps/phone ─┬─> @huddle/game-registry ─> games/trivia, games/nara, games/ordjakten, games/studsgolf, games/tornkampen
apps/tv ────┤
            ├─> @huddle/ui ─> @huddle/design-tokens
            ├─> @huddle/domain ─> @huddle/contracts
            └─> @huddle/room-host (TV only) ─> @huddle/game-registry/logic, @huddle/domain
tools/headless-tv ─> @huddle/room-host (the TV's room host under Node)
```

- `@huddle/contracts` owns wire-safe types, module interfaces, stable avatar
  IDs, rejection unions, and the Room Protocol (`@huddle/contracts/protocol`,
  zod). The main entry has no dependencies.
- `@huddle/domain` owns pure room, presence, joining, settings, lifecycle,
  room-code, join-link and session-token rules.
- `@huddle/room-host` is the room's authority (see below). It may import only
  contracts, domain, the registry's `./logic` entry and zod, and no Node-only
  global; `tools/validate-architecture.py` enforces both.
- `@huddle/game-registry` owns the catalog (Trivia, Nära!, Ordjakten, Studsgolf and Tornkampen)
  and the separate rules-only `./logic` entry, which never imports a
  screen.
- Each game owns its metadata, settings, content, state, deadlines, events,
  redaction and its Phone and TV screens, with its own palette, art and
  `Animated` motion (never Reanimated). Trivia defines its own theme in
  `games/trivia/src/table.tsx`.
- `@huddle/design-tokens` and `@huddle/ui/native` own the Playroom platform
  look. `@huddle/ui/game-kit` is the only UI entry a game may import.
- `apps/phone` owns routes, the session provider, scan and join, presence, the
  room client and the controller screens. `apps/tv` owns the shell, room
  opening and restoration, and the passive TV stage. The TV screen never owns
  controls or focus.

### Room host

`@huddle/room-host` holds seats, the Host pointer, presence and away, join
previews, setup, the five-second countdown, the game runtime and
deadlines, rate limits and per-viewer redaction. Its caller passes the clock,
timers, a cryptographic random source and a `save` function, so the same code
runs in the TV app and under Node (`pnpm headless-tv`, the e2e seeds).

- Precise timers drive the countdown and game deadlines. A one-second sweep
  marks silent phones away, drops join previews older than 20 seconds, and
  ends a room whose TV has been away for ten minutes; any frame from a seated
  phone counts as its beat.
- After every change the host pushes each phone only the views that changed
  and saves a JSON snapshot. A restarted TV app restores a snapshot younger
  than ten minutes; a running beat keeps the time it had left.
- Games are not told who the Host is: the host stamps `fromHost` and the
  acting `playerId` on events itself.
- `RoomCore` (`src/core.ts`) owns the room state, presence, countdown and
  game clock; commands in `src/commands/` call it directly. `RoomHost` keeps
  connections (`src/connections.ts`), frames and view pushes.

### Room Protocol and transport

Room Protocol 19 supports the five-game catalog, host shortcuts during
practice, two Studsgolf reactions and the timed Nära! reveal. Nära! and
Ordjakten store state version 3. Studsgolf stores state version 4.
Room Protocol 18 added practice, readiness and pause in Nära! and Ordjakten,
plus the Ordjakten path replay.
Room Protocol 17 added turn ownership, practice, shared pause and per-player
course state for Studsgolf. Both apps must run the same protocol.
Room Protocol 16 added Tornkampen practice, phase-specific releases and shared
pause and resume. Tornkampen stores state version 2.
Room Protocol 15 added Trivia practice, readiness, correct totals and the
combined answer and points reveal. Trivia stores state version 3.
Protocol 14 added Studsgolf's 18-hole selection and per-player shot cues.
Both apps use the same course order. Protocol 13 introduced the host-only
replayGame command for every game.
The room checks the finished match, game ID, current roster, presence and
settings before creating a fresh match. Explicit departures update the
game through its withoutPlayer hook or end it if too few players remain.
The room snapshot records participants and a per-game question history.
The host supplies this history at setup and reads currentQuestion only
from private rules state. Question order and history stay on the TV. Both apps must use the same
version and game catalog. Guests suggest games on their phones. The host
confirms the setup and starts the game.

Tornkampen uses the TV deadline and a 90 Hz pendulum simulation for both
the displayed position and release physics. The phone sends its match, round,
phase and drop number. Each phase saves the swing position and velocity.
Practice renews its checkpoint every minute. A host pause saves elapsed time
and removes the deadline until the host resumes.
Each seat stores its floors, cumulative score and latest impact timeline.
The stage reconstructs movement locally. A final drop can settle after
the clock expires, before the measurement and results phases.

Studsgolf sends transient aim updates through the existing game event channel.
The release sends the final direction and power independently of those updates.
Studsgolf identifies each stroke by match, round, serial
and phase. The TV accepts scored shots only from the active seat and
simulates that ball at 144 steps per second. Each seat owns its elapsed
course time and obstacle flags. The host retains the landing privately and
the TV stage reconstructs frames from the launch. Phones see public positions,
their own aim and timed shot feedback. The timer stops during host pause.
Course indices drive physics, art and aiming independently of the round.

Ordjakten stores boards and their Swedish answer sets in the TV rules package.
An unscored lesson uses a reserved board. Valid practice swipes can be shown
on TV. During the race a phone receives the board and its own word history.
The host validates paths against the room clock, board and dictionary. The
TV screen gets scores, counts and lengths. At the bell the host freezes
word ownership and selects up to two replays. Only the TV sees the chosen
paths and only during the corresponding reveals. Each phone receives its own
unique words at the bonus phase. The host awards the extra points once at
the sprint. The seed, full path history and dictionary stay private.

The TV holds the Nära! question pack, shuffled order and guesses. While guessing,
phones receive the current prompt, unit and their own input. The TV gets
completion flags through the lock phase, then the guesses in the pins phase
and the answer in the sun phase. Phones receive the answer and their score
change together in the answer phase. A six-second host clock advances
the answer. The host can pause, resume the remaining time or advance early.
Only the host starts a replay.
Both apps supply a sound player to game screens. Playback follows room phases
and never drives the game clock.

Trivia stores rehearsal choices separately from scored answers. No live
prompt leaves the TV host or enters question history during practice, ready
or countdown. The host clock runs ready for 1,650 ms and countdown for
3,000 ms. It closes the question for 690 ms before scoring once. Only the
reveal publishes the correct option index to both screens. Each phone sees
only its owner's selection, verdict and gain. A host hold removes the reveal
deadline. Resume restores its remaining milliseconds.

A connection opens with `hello`/`welcome` (protocol version, TV instance id,
room code); a different version gets `incompatible` and the phone shows
"Update Huddle". The connection is anonymous until `joinRoom` or
`resumeSession` binds it to one seat, so later commands carry no Session
Token. Results carry the room's rejection unions; views are pushed
(`session`, `roster`, `setup`, `running`, `connection`,
`arrivals` for the TV alone, and `availability` for an unseated join form
that asked `joinAvailability`). Clocks travel as milliseconds remaining. Frames
are capped at 256 KB. Bump `PROTOCOL_VERSION` for any change an older peer
would misread.

The TV's LAN server is a local Expo module (`apps/tv/modules/lan-server`):
Java-WebSocket on Android TV, `NWListener` with `NWProtocolWebSocket` on Apple
TV. `start` falls back to a free port when 7777 is taken. The shell marks the
TV away and stops the server when the app leaves the foreground (Apple TV
suspends it within seconds), and restarts and re-advertises it on return.

### Relay transport

`hostThroughRelay` in `@huddle/room-host` hosts the room through the relay
over one outgoing WebSocket; the shell passes the socket factory, so the same
code runs in the TV app, the headless TV and the web shell. The TV
registers its code with a secret it keeps (the same secret reclaims the code
after a restart), and each phone the relay opens is a room-host connection
like a LAN one. Codes are minted on the TV, so the relay may have one taken:
an empty room then takes a fresh code; a room with players stays LAN-only.
The TV app turns the relay on with `EXPO_PUBLIC_HUDDLE_RELAY_URL` and stops it
with the LAN server in the background. Both TV shells share one core,
`apps/tv/src/platform/room-client/hosted-room.ts` (host, snapshot, views,
relay, join address); the native shell adds the LAN server and the web shell
only the relay. Behind a proxy, `HUDDLE_RELAY_TRUST_PROXY=1` makes the relay
limit clients by the last `X-Forwarded-For` entry; TLS (`wss://`) terminates at
the host in front of it.

### Local browser play

`tools/play-web.mjs` serves independent Expo exports for the browser TV
and phone. The TV and Rust relay listen on loopback. Only the controller
site listens on the selected home network address. It forwards same-origin
WebSocket upgrades for `/v1/join/CODE` to the relay. The browser TV runs
the room host and saves snapshots in local storage. The relay forwards frames.

The launcher supplies `EXPO_PUBLIC_HUDDLE_JOIN_URL` to the web TV. Both its
ticket sizes and the host phone's ticket point at `/join/CODE` on the
controller origin. The web server routes that path to the phone app on a
fresh load. Browser controllers resolve codes through their own origin,
ignore native connection hints and use per-tab session storage for the seat.
The system camera handles scanning. The phone browser needs no camera access.

### Discovery and the phone client

The native TV advertises `Huddle-<code>` as `_huddle._tcp` with TXT entries `code`,
`port` and `hosts` (IPv4, home-network ranges first). Its QR code carries the
same, plus the relay URL while the relay holds the code:
`huddle://join/CODE?hosts=…&port=…&tv=…&relay=…`, built and parsed by
`roomJoinLink` and `parseRoomJoinLink` in `@huddle/domain`. A typed code is
resolved by `apps/phone/modules/lan-discovery` (Bonjour on iOS, `NsdManager`
on Android) from the TXT addresses; a resolved Bonjour endpoint is not used,
because it is often IPv6 link-local. A code Bonjour does not find, or any code
when Local Network access is off, is looked up on the relay
(`EXPO_PUBLIC_HUDDLE_RELAY_URL`); the relay's 4404 means no such room.

On native builds, the phone limits QR, discovery and restored addresses to
private or link-local IPs. Development also accepts loopback for the headless
TV. Up to four distinct addresses are tried. A QR relay field indicates that
the TV supports relay connections. Only the relay configured in the app can
receive traffic. Saved seats omit its URL. Production native builds require
`wss://` for the optional relay. Leaving it unset keeps the room on the LAN.

The phone's room client tries the TV's addresses in order, then the relay, keeps one link
per TV, and files a seated link under the TV instance id so a new TV at the
same address gets a fresh link. A seated link reconnects with backoff and
resumes by token. The room client keeps one seat record in SecureStore, the
Session Token with the TV's address, so a relaunched phone finds its TV; a
saved seat whose TV is gone fails quietly, and one the TV reports gone is
dropped with a notice. Leaving always succeeds for the player. Problems reaching the TV
surface as the Local Network, "Can't reach the TV" and "Update Huddle" states.

## Platform and module lifecycle

```text
Phone: restore → room code/scan → identity → room → optional settings → start
TV:    boot/restore → invitation → room with game strip → start
Both:  start → module-owned runtime → pause/recovery/finish → room
```

The host phone browses locally and submits the chosen game and settings in
one `configureGame` command. The TV retains its invitation and seat positions.
A guest may update their own suggestion while in the room. It clears on
leaving or ending the game. The TV binds the enlarged code to the host and
clears it on restore, host absence, capacity or game start. A saved round
with an uninstalled game returns to the room and keeps its seats.

Modules with a `startSequence` enter validated game state immediately.
The room passes cancellation to the module's `canCancel` guard. Trivia
allows cancellation until question one opens. Studsgolf and Nära! allow it during
practice. Ordjakten and Tornkampen allow it during practice and the first
count-in. Both clients use the module's `roomTransition` option for Trivia's circular wipe, Studsgolf's
horizontal sweep or the vertical shutters in Nära!, Ordjakten and Tornkampen. Animation never advances
game state. The game kit's audio factory lets games
unlock the shared Web Audio context during the first browser interaction.

For other modules the TV validates presence, capacity and settings before the five-second
countdown and again at expiry. Any seated phone can stop it. Joining, leaving,
removing a seat or detecting a disconnection also cancels it. The group keeps
the confirmed settings. Each module then owns its loop,
private phone projection and shared TV projection.

## Authority and privacy

- The TV's room host is authoritative for seats, the Host, countdown, time and
  game state. There is one clock, the TV's.
- The host mints room codes and Session Tokens from a cryptographic source. A
  token proves exactly one seat; `guestId` is non-secret continuity metadata.
  `joinAvailability` reports only capacity and claimed avatars.
- Redaction is each game's `redactStateFor`, run by the host before a view is
  sent. The TV process holds every secret; its screen shows only room-safe
  information:

| Surface | Allowed | Withheld |
| --- | --- | --- |
| TV stage | shared prompt, timer, participation, aggregate tally, reveal, recap, standings | raw player-to-choice mapping, private controls, hidden or future content |
| Player Phone | that player's choices, lock state, own result once revealed, shared standings, feedback | other players' choices and timing, the answer key, pre-reveal correctness, future prompts |

- Local frames use plain `ws://`. Use a trusted home network. Seat tokens
  prevent accidental seat changes but cannot protect traffic from a hostile
  network or authenticate a TV. The Android phone allows cleartext for this
  transport. A relay connection uses TLS in production and terminates at the
  relay operator.
- Join previews show an arriving seat on the TV only. They are never a seat or
  a reservation, and never outnumber the free seats.

## Portability rules for web TVs

Samsung (Tizen) and LG (webOS) run TV apps as web apps that cannot accept
incoming connections, so they need the relay and a web build of the TV app.
The Mac browser runs the same TV app. Platform-specific files in
`apps/tv/src/platform` swap the LAN server, file snapshot and Keychain for
relay-only hosting and `localStorage`. The validator checks the first three rules.

- The room host and shared TV code (everything in `apps/tv/src` outside
  `platform`, and each game's TV screen) import no native-only module.
- Shared TV code reaches storage and networking only through the platform
  layer.
- Shared app and platform code must work without Skia.
- The TV stays display-only; no flow depends on a remote.
- Shells talk to the room host only through messages the relay could carry
  (a review rule).

## Presentation, assets and motion

All copy, controls, codes, QR output and accessibility roles are native;
raster art is decorative and text-free. The phone scan route is the only
`CameraView`, and the TV invitation renders its link with SVG. The host phone
uses a QR matrix with a four-module quiet zone when the ticket is enlarged. TV surfaces
render no buttons, pressables, inputs or focus targets. Platform motion uses
Reanimated in both apps and `@huddle/ui`: presses 100 ms, transitions 180 ms,
entrances 240 ms with short travel; reduced motion drops scale
and travel. DM Sans, Shrikhand, and Bricolage Grotesque load before the splash hides.
TV layouts use a 1920×1080 stage with a 5% overscan-safe frame. Phone layouts
use Safe Area insets and scrollable content. Trivia uses a two-column answer
pad. The visual reference is
[`design/playroom/README.md`](design/playroom/README.md); runtime artwork is
pinned by file name, size, alpha and SHA-256 in
`tools/architecture/assets.json`; `tools/validate-architecture.py` runs the
rules in `tools/architecture/` (boundaries, assets, native config, stack).

## Verification gates

```sh
pnpm typecheck
pnpm lint
pnpm validate:architecture
pnpm validate:workflow
pnpm verify:bundle-seam -- <fresh-phone-export>
pnpm verify:dependency-security
pnpm relay:check
```

The project keeps end-to-end tests only: the Maestro flows in `e2e/` run
against the headless TV with `pnpm dev:local` (see `AGENTS.md`). The bundle
check scans a phone export for game question packs and Ordjakten boards. Still open: physical
devices (QR scan, Local Network prompt, Wi-Fi that blocks devices, a real
Apple TV and mixed phone browsers).

## Architecture Decisions

### ADR-01 — The TV hosts the room; Convex is retired

- **Decision (accepted, done):** The TV app runs the authoritative room host
  and phones connect to it. Convex was removed in TASK-18 once every game
  played end to end on the TV host.
- **Why:** Lower latency and no backend vendor between phones and TV;
  `GameLogic` and `@huddle/domain` were already pure TypeScript.
- **Consequences:** Phones and TV share a network unless a relay is hosted. The
  room ends with the TV app unless a snapshot restores it. The TV device holds
  all room secrets. The rules/screens seam is now a host/renderer seam.
- **Rejected alternatives:** Keep Convex (a cloud round trip and a vendor per
  input). Peer-to-peer WebRTC (still needs signalling, no single authority).
  Cloud streaming (the heaviest server dependency).

### ADR-02 — LAN WebSocket server in local Expo modules

- **Decision (accepted, done):** One module API: Java-WebSocket 1.6.0 on
  Android TV, `NWListener` with `NWProtocolWebSocket` on Apple TV.
- **Why:** React Native's WebSocket is client-only, and no maintained React
  Native server module covers Android TV and tvOS.
- **Consequences:** Two small native implementations behind one TypeScript
  interface. iPhones need Huddle's own Local Network text; the phone's
  `plugins/with-lan-cleartext.js` lets Android release builds use `ws://`.
- **Rejected alternatives:** A Rust core embedded in the TV apps
  (`aarch64-apple-tvos` is a tier 3 target needing nightly `-Zbuild-std`).

### ADR-03 — Rust for the relay only

- **Decision (accepted):** The relay is a stable-Rust service (tokio, axum,
  tracing), built before any web TV ships.
- **Why:** A small, long-running server holding many idle connections, with
  no rules to share with TypeScript.
- **Consequences:** A Cargo workspace with `cargo fmt --check`, `cargo clippy`
  and `cargo deny`, end-to-end flows through the relay, a load binary, one
  container image (`relay/Dockerfile`), and no unit tests. One 1-CPU, 512 MB
  instance held 1,000 rooms of ten phones (TASK-22).
- **Rejected alternatives:** Rust in the room host or for physics, or a hosted
  realtime service (a vendor again).

### ADR-04 — Ship native TVs first, keep web TVs possible

- **Decision (accepted):** Android TV and Apple TV ship; Samsung and LG are not
  built, but the portability rules apply to every change.
- **Why:** Tizen and webOS apps cannot host a server.
- **Consequences:** Native-only code stays in shells; the Mac browser reuses
  the room host, protocol and TV screens.
- **Rejected alternatives:** Build all four now, or ignore web TVs and port
  later.
