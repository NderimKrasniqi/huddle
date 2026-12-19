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
| Web TV (Chromium) | Expo web export / `react-native-web` | Smoke-tested (TASK-23), not shipped | A Tizen or webOS shell |

Web, accounts, store submission, production release tooling, and a TV
controller are not supported clients or features.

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
| `@expo-google-fonts/libre-baskerville` | `0.4.3` | Trivia titles and questions |
| `qrcode` | `1.5.4` | Host phone invitation matrix |
| React Native Reanimated | `4.5.1` | platform motion in both apps and `@huddle/ui` |
| Expo Haptics | `~57.0.3` | Phone selection, ready and countdown haptics |
| Expo Camera | `~57.0.6` | Phone QR scanning only |
| React Native QR Code SVG | `^6.3.59` | TV Room Invitation QR only |
| React Native SVG | `15.15.4` | TV QR and decorative boot/restoration marks |
| Safe Area Context | `~5.7.0` | Phone insets and controller layouts |
| Expo Splash Screen | `~57.0.12` | font/frame-coordinated startup |
| Expo Crypto | `~57.0.4` | local guest UUID generation |
| AsyncStorage | `2.2.0` | non-secret GuestProfileV1 |
| Expo SecureStore | `~57.0.4` | the phone's seat record (Session Token and TV address) |

Both Expo layouts call `useFonts` for DM Sans and Libre Baskerville and keep the native splash visible
until fonts and the first frame are ready. The shared
`@huddle/design-tokens` package exports the Playroom palette, type scales, spacing, radii, shadows, and motion timings. Shared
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

The game registry currently lists Trivia. Each module owns its settings,
server rules, state/deadlines, redaction, Phone controller, TV presentation,
and Back-to-lobby boundary. The TV's room host is the authority.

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
| React DOM / React Native Web | `19.2.3` / `^0.21.4` | the web TV export (`apps/tv`, TASK-23) |
| `EXPO_PUBLIC_HUDDLE_RELAY_URL` | env | relay base URL for both apps; unset means LAN only |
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
1280×720. Phone uses portrait-first Safe Area layouts. Motion stays under
300 ms: presses, entrances, card selection, badges, the ready lift, and one pop
per countdown number. Reduced-motion devices get immediate state changes or
brief fades without losing status copy or accessibility semantics.

## Local development

`pnpm dev:local` starts the TV Metro on 8081 and the phone Metro on 8082.
There is no backend: the TV app hosts the room. The iPhone and Apple TV
simulators share this Mac's network; the Android TV emulator reaches Metro
through `adb reverse`, and phones reach a room on it through
`adb forward tcp:7777 tcp:7777`. `pnpm headless-tv` runs a room on this Mac
without a TV app. To use the relay, run it (`cargo run --release` in
`relay/`, listening on 8787) and start Metro with
`EXPO_PUBLIC_HUDDLE_RELAY_URL=ws://127.0.0.1:8787 pnpm dev:local --clear`.

## Verification commands

Fast correctness and boundary checks:

```sh
pnpm typecheck
pnpm lint
pnpm validate:architecture
pnpm validate:workflow
pnpm validate:packs
pnpm verify:dependency-security
pnpm audit:prod
pnpm relay:check
pnpm verify:bundle-seam -- <fresh-export-directory>
```

The project keeps end-to-end tests only; there are no unit, render or
integration suites. The Maestro flows live in `e2e/`; `pnpm e2e:trivia`
seeds a headless TV through `tools/headless-tv/seed-trivia-room.ts` and plays the phone from
join to the first answer on the iPhone simulator. Use `git diff --check` before handoff.

For bundle proof, export the phone into a fresh directory and run the seam
scanner there. The TV hosts the questions and must include the pack. For device proof, use the repository's scoped simulator runner:

```sh
pnpm sim:status
pnpm sim:phone
pnpm sim:tv
pnpm sim:all
```

The physical party check passed on a Philips Android TV with an iPhone. Still
open: the iPhone Wi-Fi toggle, an Android phone, a physical Apple TV, and a
guest Wi-Fi, which needs a hosted relay.
