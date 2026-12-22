# Huddle technology stack

This document records the technology choices used by the Playroom release. Product behavior belongs in [`project-scope.md`](./project-scope.md);
runtime boundaries belong in [`architecture.md`](./architecture.md).

## Supported platform matrix

| Client | Runtime | Status | Remaining proof |
|---|---|---|---|
| iOS Phone | Expo SDK 57 / React Native | Supported | physical Phone party traversal |
| Android Phone | Expo SDK 57 / React Native | Supported | physical QR, reconnect, and game traversal |
| Android TV | Expo SDK 57 / `react-native-tvos` | Supported | physical remote/focus traversal |
| tvOS | Expo / `react-native-tvos` | Supported (owner decision, TASK-17) | physical Apple TV traversal |
| Mac browser TV and phone browsers | Expo web exports / `react-native-web` | Local play with `pnpm play:web` | Physical iPhone and Android party check |

The store targets are the two native apps. The TV displays the shared room
and players control it from their phones. See the [open release
gates](implementation-plan.md#release-gates) for the store review risks.

## Runtime and workspace

| Technology | Version | Responsibility |
|---|---:|---|
| Node.js | `^22.13.0` or `>=24` | repository tooling |
| pnpm | `10.13.1` | workspace installation and scripts |
| TypeScript | `~5.9.3` | strict types |
| React | `19.2.3` | native component runtime |
| Expo | SDK `57` | Phone and TV application platform |
| Expo Router | `~57.0.32` | file-based native routes and deep links |
| React Native TV | `0.86.0-2` | shared Android TV runtime |
| `@huddle/room-host` | workspace | room and game authority, run by the TV |

Workspace roots are `apps/phone`, `apps/tv`, `games/*`, `packages/contracts`,
`packages/domain`, `packages/design-tokens`, `packages/ui`,
`packages/game-registry`, and `packages/room-host`. Package exports, rather than source
directory reach-through, enforce those boundaries.

The workspace pins the stable TV runtime and applies security overrides in
`pnpm-workspace.yaml`. The `query-string` patch reads the default export of
the updated URI decoder used by Expo Router. Run `pnpm verify:dependency-security`
after installation and `pnpm audit:prod` for the registry audit.

## Playroom presentation stack

| Technology | Version | Use |
|---|---:|---|
| `@expo-google-fonts/dm-sans` | `0.4.2` | DM Sans 500/700/800/900 on Phone and TV |
| `@expo-google-fonts/bricolage-grotesque` | `0.4.2` | Trivia questions and categories, Nära! display type |
| `@expo-google-fonts/shrikhand` | `0.4.1` | Trivia and Studsgolf display lettering |
| `qrcode` | `1.5.4` | Host phone invitation matrix |
| React Native Reanimated | `4.5.1` | platform motion in both apps and `@huddle/ui` |
| Expo Haptics | `~57.0.3` | Phone selection and countdown haptics |
| Expo Audio | `~57.0.5` | Local game sound effects on TV and phone, playback only |
| Expo Camera | `~57.0.6` | Phone QR scanning only |
| React Native QR Code SVG | `^6.3.59` | TV Room Invitation QR only |
| React Native SVG | `15.15.4` | TV ticket QR matrix |
| Safe Area Context | `~5.7.0` | Phone insets and controller layouts |
| Expo Splash Screen | `~57.0.12` | font/frame-coordinated startup |
| Expo Crypto | `~57.0.4` | local guest UUID generation |
| AsyncStorage | `2.2.0` | non-secret GuestProfileV1 |
| Expo SecureStore | `~57.0.4` | the phone's seat record (Session Token and TV address) |

Both Expo layouts call `useFonts` for DM Sans, Bricolage Grotesque, and Shrikhand. The
native splash stays visible until the launch artwork loads. The phone matches
the system launch image to the wordmark and characters in the join header.
On iPhone, `UILaunchScreen` shows the static artwork. The phone’s Expo plugin
animates the three characters on the matching native view as soon as iOS
hands control to Huddle. Fonts, the saved seat and the header images load in
parallel. Reanimated moves the group to the measured join header.
The shared `@huddle/design-tokens` package exports the Playroom palette, type
scales, spacing, radii, shadows, and motion timings. Shared
`@huddle/ui/native` pieces use ordinary React Native style objects and retain
accessible labels, disabled/busy state, and 48-point Phone targets.

Reanimated drives press feedback, entrances, badges, row highlights and seat arrivals, and respects the system reduced-motion setting. It is used in the
apps and `@huddle/ui`, never in game modules; games import the neutral
`@huddle/ui/game-kit` entry, which does not load it. NativeWind, Tailwind, CSS
interop, Expo Image, Lucide, NetInfo presentation imports, and global CSS are
intentionally absent. Styling is tokenized React Native code.

The TV app owns the native QR/SVG dependencies. The Phone scanner owns the only
`CameraView`. The TV source graph is checked for buttons, inputs, press handlers,
positive focus, and D-pad handlers so the TV remains a passive stage.

## Room and game contracts

| Technology | Version | Use |
|---|---:|---|
| Zod | `^4.6.7` | Room Protocol, wire and module decoding |

The game registry lists Trivia, Nära!, Ordjakten, Studsgolf and Tornkampen. Each module owns its settings,
server rules, state/deadlines, redaction, Phone controller, TV presentation,
and Back-to-lobby boundary. The TV's room host is the authority.

Run `pnpm e2e:tornkampen` with a booted iPhone and the local Metro servers.
It joins five bots, suggests the game, tries a practice drop, marks the
guest ready, drops a scored floor and waits for the
height measurement and guest results. If Bonjour discovery fails in the
simulator, set `HEADLESS_TV_JOIN_HOST` to the Mac's private LAN address
to include the test TV endpoint in this flow's join link.

Run `pnpm e2e:studsgolf` with a booted iPhone and the local Metro servers.
It seats three bots, joins as a guest, confirms readiness and cheers while the
bots shoot. The guest toggles the overview and swipes to take a stroke.

Ordjakten ships precomputed Swedish boards under `games/ordjakten/src/boards.json`.
See [the word data notes](../games/ordjakten/README.md) for attribution and
the offline generator. `pnpm e2e:ordjakten` joins nine bots as a guest and
skips practice, then checks the 6×6 round and final screen.

## Local-first stack

The room runs on the TV (ADR-01 to ADR-04 in
[`architecture.md`](architecture.md#architecture-decisions)).

| Technology | Version | Use |
|---|---:|---|
| `@huddle/room-host` | workspace | room authority on the TV and in the headless TV |
| Zod | `^4.6.7` | Room Protocol messages in `@huddle/contracts/protocol` |
| Java-WebSocket | `1.6.0` | Android TV LAN server in the `lan-server` Expo module (with `NsdManager`) |
| Network.framework | system | Apple TV LAN server (`NWListener`, `NWProtocolWebSocket`) and Bonjour |
| Expo File System | `~57.0.7` | the TV's room snapshot |
| React Native WebSocket | built in | phone room client |
| `lan-discovery` Expo module | local | phone discovery of a typed code (Bonjour, `NsdManager`) |
| `ws` | `8.23.4` | headless TV for the end-to-end flows |
| Rust (stable, edition 2024) | `1.99.1` | `relay/huddle-relay`, the relay service (ADR-03) |
| React DOM / React Native Web | `19.2.3` / `^0.21.4` | TV and phone browser exports |
| `EXPO_PUBLIC_HUDDLE_RELAY_URL` | env | native relay and web TV relay base URL |
| `EXPO_PUBLIC_HUDDLE_JOIN_URL` | env | browser controller origin for the web TV’s QR |
| serve-static | `1.16.3` | locally serves the two Expo exports |
| tokio / axum / tracing | `1.54` / `0.8` / `0.1` | relay runtime, WebSocket routes and logs |
| cargo-deny | `0.20.2` | relay advisories, licenses and sources |
| tokio-tungstenite | `0.29` | `relay/huddle-relay-load`, the relay load check |
| Docker image | `rust:1.99.1-slim-trixie` → `debian:trixie-slim` | `relay/Dockerfile`, the relay container |

## Asset and motion pipeline

The visual reference is the Playroom design under `docs/design/playroom/`.
Platform artwork is checked into `packages/ui/assets/playroom` (avatars, game
art, props, setting icons, brand); each game keeps its
world art in its own `assets/`; launcher and splash derivatives are in
`packages/ui/assets/app-icons`, using the blue launch color
and Huddle wordmark. These are implementation assets derived from the
source masters. `tools/validate-architecture.py` (rules in `tools/architecture/`) validates each runtime bundle
directly for its exact file set, dimensions, alpha, and SHA-256 digests
without requiring a design manifest or source-master tree.

TV uses a 1920×1080 design stage and a 5% overscan-safe frame, scaling down to
1280×720. Phone uses portrait-first Safe Area layouts. Presses, entrances and badges stay under 300 ms. Trivia uses a 580 ms
room wipe with an 85 ms offset and a 425 ms question transition. Reduced-motion devices get immediate state changes or
brief fades without losing status copy or accessibility semantics.

## Browser play on a Mac

Use a trusted home Wi-Fi network that lets devices reach each other. The Mac
needs Node, pnpm and stable Rust with Cargo. After installing workspace
dependencies, run this from the repository root.

```sh
pnpm play:web
```

The launcher exports the TV and phone apps in sequence and builds the local
relay. The first build takes longer. It opens the TV in the default browser
at `http://127.0.0.1:4173`. Click the TV once to enable game sounds. Keep
that tab visible, the Mac awake and the terminal running.

Scan the TV with each phone’s Camera app and open the link. Choose a name and
avatar. The first player picks the game, settings and start time. If scanning
is unavailable, open the printed phone address on the phone and type the
four letters from the TV. Refresh the same tab to recover a seat.

Allow incoming connections to Node on the Mac if prompted. Port 4174 on
the selected private IPv4 address serves the controller. Ports 4173 and 8787
stay local to the Mac. With several network adapters, set `HUDDLE_HOST` to
the Mac’s Wi-Fi IPv4 address before running the command. Restart if that
address changes. Guest networks with client isolation and mobile data will
not work. The local session uses HTTP and WebSockets without encryption.

Press Ctrl+C to stop the servers. Rerun after changing code. Use
`pnpm play:web --no-open` to skip opening the browser automatically.

## Local development

`pnpm dev:local` starts the TV Metro on 8081 and the phone Metro on 8082.
There is no backend: the TV app hosts the room. The iPhone and Apple TV
simulators share this Mac's network; the Android TV emulator reaches Metro
through `adb reverse`, and phones reach a room on it through
`adb forward tcp:7777 tcp:7777`. `pnpm headless-tv` runs a room on this Mac
without a TV app. To use the relay, run it (`cargo run --release` in
`relay/`, listening on 8787) and start Metro with
`EXPO_PUBLIC_HUDDLE_RELAY_URL=ws://127.0.0.1:8787 pnpm dev:local --clear`.

## Native store builds

| App directory | Expo slug | Apple bundle ID and Android package |
|---|---|---|
| `apps/phone` | `huddle-phone` | `tv.huddle.phone` |
| `apps/tv` | `huddle-tv` | `tv.huddle.hub` |

Both apps have a production profile in their own `eas.json`. Set the
customer-visible version in both Expo configs together. EAS manages build
numbers remotely and increments them for production. The TV profile sets
`EXPO_TV=1`. Its Apple build targets tvOS via the Expo TV plugin.

Run these checks at the workspace root in a fresh checkout. Native directories
are generated and an existing development copy can have stale signing or
permissions. CI checks the Android projects. Run the Apple steps on macOS.

```sh
pnpm install --frozen-lockfile
pnpm verify:release
pnpm --filter @huddle/phone prebuild --platform android --no-install
pnpm --filter @huddle/tv prebuild --platform android --no-install
pnpm verify:release --android
pnpm --filter @huddle/phone prebuild --platform ios --no-install
pnpm --filter @huddle/tv prebuild --platform ios --no-install
pnpm verify:release --apple
```

In each generated Android directory, run
`NODE_ENV=production ./gradlew :app:processReleaseManifest` for a quick
permission check or `NODE_ENV=production ./gradlew :app:bundleRelease`
to check an unsigned AAB. Debug builds keep the development key. The release
plugin removes that key from the release variant. EAS supplies the real
upload key during a signed build. Run `pnpm verify:release --merged` at
the root to check the final manifests after libraries add their permissions.
In each generated Apple directory, use
`LC_ALL=en_US.UTF-8 NODE_ENV=production pod install` and inspect the resulting
Huddle workspace. The TV Podfile resolves the pnpm React Native alias for
SVG without needing a custom shell environment.

Once the owner has accounts, confirm the identifiers are available and run
`eas init` from **each app directory** to link separate projects. Review the
resulting project IDs before building. Keep credentials outside Git. Leave
`EXPO_PUBLIC_HUDDLE_RELAY_URL` unset for LAN builds. A future relay needs the
same credential-free `wss://` base URL in both production environments.
From each linked app directory run the following for signed testing builds.

```sh
eas build --profile production --platform android
eas build --profile production --platform ios
```

Use the signed artifacts for Play internal testing and TestFlight. Submission
is manual. See [Expo monorepos](https://docs.expo.dev/build-reference/build-with-monorepos/),
[TV builds](https://docs.expo.dev/guides/building-for-tv/) and
[build versions](https://docs.expo.dev/build-reference/app-versions/).

## Verification commands

Fast correctness and boundary checks:

```sh
pnpm typecheck
pnpm lint
pnpm validate:architecture
pnpm validate:workflow
pnpm validate:packs
pnpm verify:dependency-security
pnpm verify:release
pnpm audit:prod
pnpm relay:check
pnpm verify:bundle-seam -- <fresh-export-directory>
```

The project keeps end-to-end tests only; there are no unit, render or
integration suites. The Maestro flows live in `e2e/`; `pnpm e2e:trivia`
seeds a headless TV through `tools/headless-tv/seed-trivia-room.ts`. On the
iPhone simulator it joins, taps Saturn, gets ready and answers the first
scored question. For a release simulator set `HEADLESS_TV_JOIN_HOST` to the
Mac's private IPv4 address to include the LAN endpoint in the link.
`pnpm e2e:nara`
joins three bots, suggests Nära!, practices with 57, locks 51, and checks
the guest result. The headless fixture advertises loopback for local
development builds. Use a private LAN address in a full join link for
release simulator testing. Use
`git diff --check` before handoff.

For bundle proof, export the phone into a fresh directory and run the seam
scanner there. The TV hosts the questions and must include the pack. For device proof, use the repository's scoped simulator runner:

```sh
pnpm sim:status
pnpm sim:phone
pnpm sim:tv
pnpm sim:all
```

The Android TV runner uses a debug APK and forwards the TV Metro port.
Keep `pnpm dev:local` running for that emulator. Installing a fresh native
build is necessary after changing the launcher or splash artwork. A Metro
reload alone retains the installed system launch image.

The physical party check passed on a Philips Android TV with an iPhone. Still
open: the iPhone Wi-Fi toggle, an Android phone, a physical Apple TV, and a
guest Wi-Fi, which needs a hosted relay.
