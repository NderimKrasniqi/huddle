# Huddle shared runtime assets

This folder contains the runtime assets for the Huddle platform. The visual
reference is the Playroom design at
[`docs/design/playroom/README.md`](../../../docs/design/playroom/README.md).
Each game keeps its own artwork in its `assets/` folder.

## App identity resources

`tools/generate-app-icons.py` generates the launcher and TV images
from the Huddle artwork. It uses blue (`#2049ED`) for opaque backgrounds
and preserves transparency in both Android foreground files.

| Asset | Dimensions | Alpha | Use |
| --- | ---: | :---: | --- |
| `app-icons/huddle-app-icon-light.png` | 1024×1024 | no | iOS light/default and Expo icon |
| `app-icons/huddle-app-icon-dark.png` | 1024×1024 | no | iOS dark icon |
| `app-icons/huddle-android-legacy.png` | 1024×1024 | no | Android legacy launcher |
| `app-icons/huddle-android-tv-icon.png` | 1024×1024 | no | Android TV launcher |
| `app-icons/huddle-android-adaptive-foreground.png` | 1024×1024 | yes | Android adaptive foreground, as supplied, inside the central 60% |
| `app-icons/huddle-android-monochrome.png` | 1024×1024 | yes | Android monochrome foreground, as supplied |
| `app-icons/huddle-splash.png` | 1024×1024 | no | TV launch wordmark |
| `app-icons/huddle-phone-splash.png` | 1024×1024 | no | Phone launch frame matching `PhoneWelcomeArt` on a 320-point square |
| `app-icons/huddle-android-tv-banner.png` | 640×360 | no | Android TV banner |

### Apple TV identity (experimental)

The `app-icons/apple-tv/` images fit the TV banner onto the blue background
at each required size. The TV app supplies them to the experimental
`appleTVImages` option in `@react-native-tvos/config-tv`.

| Asset | Dimensions | Alpha | Use |
| --- | ---: | :---: | --- |
| `app-icons/apple-tv/huddle-tv-icon-1280x768.png` | 1280×768 | no | Apple TV large icon |
| `app-icons/apple-tv/huddle-tv-icon-400x240.png` | 400×240 | no | Apple TV small icon |
| `app-icons/apple-tv/huddle-tv-icon-800x480.png` | 800×480 | no | Apple TV small icon @2x |
| `app-icons/apple-tv/huddle-tv-top-shelf-1920x720.png` | 1920×720 | no | Apple TV top shelf |
| `app-icons/apple-tv/huddle-tv-top-shelf-3840x1440.png` | 3840×1440 | no | Apple TV top shelf @2x |
| `app-icons/apple-tv/huddle-tv-top-shelf-wide-2320x720.png` | 2320×720 | no | Apple TV wide top shelf |
| `app-icons/apple-tv/huddle-tv-top-shelf-wide-4640x1440.png` | 4640×1440 | no | Apple TV wide top shelf @2x |

## Playroom artwork

Both apps load the shared artwork through `@huddle/ui/native`.

- `avatars/` holds thirty transparent characters keyed by stable `AvatarId`.
  The status screens reuse those characters.
- `brand/` holds the Huddle wordmark and the TV and phone backgrounds.
- `games/` holds the Trivia cover used in the room and game picker.
- `props/` holds the crown, check, players, settings, play and scan icons.
- `settings/` holds the icons supported by the game settings schema.

The apps render room codes, QR codes, controls and status messages at
runtime. The architecture validator checks every image against its
dimensions, alpha and digest in `tools/architecture/assets.json`.
