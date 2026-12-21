from __future__ import annotations

import hashlib

import re

import json

import struct

import zlib

from dataclasses import dataclass

from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]

APP_NAMES = ("phone", "tv")

MODULE_REFERENCE = re.compile(
    r"(?:\bfrom\s+|\bimport\s*\(\s*|\bimport\s+)['\"](?P<path>[^'\"]+)['\"]"
)

TYPE_ONLY_DECLARATION = re.compile(
    r"\b(?:import|export)\s+type\b.*?;", re.DOTALL
)

ROUTE_EXPORT = re.compile(
    r"^\s*export\s*\{\s*default\s*\}\s*from\s*['\"](?P<path>[^'\"]+)['\"];?\s*$",
    re.MULTILINE,
)

COMMENTS = re.compile(r"/\*.*?\*/|//[^\n]*", re.DOTALL)

KEBAB_FILE = re.compile(
    r"^[a-z0-9]+(?:-[a-z0-9]+)*(?:\.web)?(?:\.(?:render\.)?test)?\.(?:ts|tsx)$"
)

KEBAB_DIR = re.compile(r"^[a-z0-9]+(?:-[a-z0-9]+)*$")

RENDERER_IMPORT = re.compile(
    r"['\"](?:react|react-native(?:/[^'\"]*)?|expo(?:/[^'\"]*)?)['\"]"
)

SHARED_RENDERER_IMPORT = re.compile(r"['\"]@huddle/ui/(?:kit|native)['\"]")

SERVER_CONTENT_IMPORT = re.compile(
    r"(?:curated-pack|questions|prompts|server|node:[a-z0-9_/]+)", re.IGNORECASE
)

PHONE_SCAN_RENDERER = Path("apps/phone/src/features/scan/scan-screen.tsx")

TV_ROOM_RENDERER = Path("apps/tv/src/features/room/room-invitation-screen.tsx")

TV_SVG_RENDERERS = frozenset((TV_ROOM_RENDERER,))

TV_QR_DEPENDENCIES = {
    "react-native-qrcode-svg": "^6.3.59",
    "react-native-svg": "15.15.4",
}

PLAYROOM_PALETTE = {
    "canvas": "#141619",
    "surface": "#202328",
    "ink": "#FCFDFC",
    "muted": "#BEC2CB",
    "accent": "#DCFF43",
    "raised": "#292D32",
    "blue": "#2049ED",
    "black": "#0C1012",
    "white": "#FFFFFF",
    "gold": "#FFDF47",
    "border": "#42464C",
    "success": "#ADF39E",
    "successSurface": "#244632",
    "danger": "#FFA2B5",
    "dangerSurface": "#54242F",
    "disabled": "#33373C"
}

NATIVE_BACKGROUND = PLAYROOM_PALETTE["blue"]

TORNKAMPEN_PALETTE = {
    "#09162A", "#142339", "#15243E", "#38DBC7", "#394E67", "#47556A", "#6BCFFF",
    "#73FFAD", "#B494FF", "#B82B2A", "#BA211C", "#CA671F", "#CCF687", "#CEE4ED",
    "#FC8757", "#FF83AE", "#FF997D", "#FFCC2D", "#FFCD2D", "#FFF094", "#FFF9DC",
}

STUDSGOLF_PALETTE = {
    "#492038", "#843533", "#FFC58D", "#1D2353", "#343D84", "#9BE6FA",
    "#083B34", "#042F27", "#0B563E", "#356962", "#FFF6D8", "#D9F9D5",
    "#FFE040", "#FFE59B", "#FF7C42", "#AB451F", "#B4DBB3", "#BFFFFF",
    "#FFDE35", "#FF729D", "#5CCFFF", "#C695FF",
}

ORDJAKTEN_PALETTE = {
    "#071E42", "#092657", "#041733", "#113B78", "#21518A", "#FFF9E4", "#FFDA3E",
    "#DFFF42", "#77FBD1", "#A6DFF8", "#FF967B", "#FFBC23", "#B6BCAE", "#DF801B",
    "#88FFF1", "#08C4DA", "#FF96C6", "#FFDB47", "#4BF9E4", "#FFF5D5", "#FFAE72",
    "#58E1FF", "#C9ABFF", "#FF9587",
}

NARA_PALETTE = {
    "#097CC3", "#10294D", "#112B50", "#13375C", "#208864", "#236698",
    "#345277", "#99E3FE", "#D29132", "#DD8228", "#FC5B45", "#FC72A6",
    "#FFDD46", "#FFEF85", "#FFF9CB", "#FFFAF0",
}

SOFFPANELEN_PALETTE = {
    "#401534", "#942148", "#5A1339", "#5C1741", "#9E1842", "#FFF8E6", "#FFD354",
    "#C9FFBA", "#FFF8D9", "#E7AD55", "#FFE7B7", "#FFF0CC", "#390C2C", "#632044",
    "#692047", "#705136", "#88EADC", "#269895", "#163949", "#FF9E86", "#D5554E",
    "#541932", "#C6A9FF", "#805CC9", "#391854", "#FFDA5F", "#E8971C", "#54203B",
}

TRIVIA_PALETTE = {
    "deep": "#003731",
    "stage": "#002120",
    "gold": "#FFDA79",
    "brass": "#CFA455",
    "light": "#FFDF87",
    "cream": "#FFF6D8",
    "pale": "#FCEDC3",
    "red": "#FFB390",
    "mint": "#97F4C8",
    "green": "#006757",
    "coral": "#BA412F",
    "purple": "#5144AB",
    "blue": "#15629D",
    "cabinet": "#002E28",
    "winner": "#095746",
    "rose": "#FF92AB",
    "aqua": "#5DE7CA",
    "lilac": "#AE9BFF",
}

ASSETS = json.loads((Path(__file__).with_name("assets.json")).read_text(encoding="utf-8"))

RUNTIME_ASSET_BUNDLES = tuple(
    (
        bundle["label"],
        Path(directory),
        {name: (tuple(spec["size"]), spec["alpha"], spec["sha256"]) for name, spec in bundle["files"].items()},
    )
    for directory, bundle in ASSETS["runtime"].items()
)

NATIVE_ASSET_SPECS = {name: tuple(size) for name, size in ASSETS["native"].items()}

APPLE_TV_ASSET_SPECS = {name: (tuple(spec["size"]), spec["alpha"]) for name, spec in ASSETS["appleTv"].items()}

APPLE_TV_ASSET_DIGESTS = {name: spec["sha256"] for name, spec in ASSETS["appleTv"].items()}

APPLE_TV_CONFIG_KEYS = {
    "icon": "huddle-tv-icon-1280x768.png",
    "iconSmall": "huddle-tv-icon-400x240.png",
    "iconSmall2x": "huddle-tv-icon-800x480.png",
    "topShelf": "huddle-tv-top-shelf-1920x720.png",
    "topShelf2x": "huddle-tv-top-shelf-3840x1440.png",
    "topShelfWide": "huddle-tv-top-shelf-wide-2320x720.png",
    "topShelfWide2x": "huddle-tv-top-shelf-wide-4640x1440.png",
}

ANDROID_DENSITY_SCALE = {
    "mdpi": 1,
    "hdpi": 3 / 2,
    "xhdpi": 2,
    "xxhdpi": 3,
    "xxxhdpi": 4,
}

def relative(path: Path, root: Path = ROOT) -> str:
    try:
        return str(path.relative_to(root))
    except ValueError:
        return str(path)

def fail(message: str) -> None:
    raise SystemExit(message)

@dataclass(frozen=True)
class Owner:
    kind: str
    name: str
    root: Path

def source_files(src: Path) -> list[Path]:
    return sorted(
        path
        for suffix in ("*.ts", "*.tsx")
        for path in src.rglob(suffix)
        if not path.name.endswith(".d.ts") and "node_modules" not in path.parts
    )


TV_CONTROL_REFERENCE = re.compile(
    r"\b(?:Pressable|TextInput|TouchableOpacity|TouchableWithoutFeedback|"
    r"TouchableHighlight|Button|CameraView|TVEventHandler)\b|"
    r"\b(?:onPress|onLongPress|onFocus|onBlur|hasTVPreferredFocus)\s*[:=]|"
    r"\bfocusable\s*=\s*(?:\{\s*)?true\b|"
    r"accessibilityRole\s*=\s*['\"]button['\"]"
)

def resolve_import(source: Path, imported: str) -> Path | None:
    if not imported.startswith("."):
        return None
    base = (source.parent / imported).resolve()
    candidates = [base]
    if base.suffix == "":
        candidates.extend(
            [base.with_suffix(".ts"), base.with_suffix(".tsx"), base / "index.ts", base / "native.ts"]
        )
    for candidate in candidates:
        if candidate.is_file():
            return candidate
    return None

def runtime_module_references(source: str) -> list[re.Match[str]]:

    return list(MODULE_REFERENCE.finditer(TYPE_ONLY_DECLARATION.sub("", source)))

def is_entrypoint(path: Path, owner: Owner) -> bool:
    return path == owner.root / "index.ts" or path == owner.root / "native.ts"

def renderer_import(source: str) -> re.Match[str] | None:

    return RENDERER_IMPORT.search(source) or SHARED_RENDERER_IMPORT.search(source)

def export_values(value: object) -> list[str]:

    if isinstance(value, str):
        return [value]
    if isinstance(value, dict):
        result: list[str] = []
        for child in value.values():
            result.extend(export_values(child))
        return result
    if isinstance(value, list):
        result = []
        for child in value:
            result.extend(export_values(child))
        return result
    return []

def package_manifests(root: Path) -> list[Path]:
    return sorted(
        path
        for path in root.rglob("package.json")
        if "node_modules" not in path.parts and ".git" not in path.parts
    )

def package_kind(path: Path, root: Path) -> str:
    rel = path.parent.relative_to(root).parts
    if not rel:
        return "root"
    if rel[0] == "apps":
        return "app"
    if rel[:2] == ("packages", "contracts"):
        return "contracts"
    if rel[:2] == ("packages", "domain"):
        return "domain"
    if rel[:2] == ("packages", "design-tokens"):
        return "tokens"
    if rel[:2] == ("packages", "game-registry"):
        return "registry"
    if rel[:2] == ("packages", "ui"):
        return "ui"
    if rel[:2] == ("packages", "room-host"):
        return "host"
    if rel[0] == "games":
        return "game"
    return "package"

ROOM_HOST_ALLOWED_IMPORT = re.compile(
    r"^(?:\.{1,2}/.*|@huddle/contracts|@huddle/contracts/protocol|@huddle/domain|@huddle/game-registry/logic|zod)$"
)

ROOM_HOST_PLATFORM_GLOBAL = re.compile(r"\b(?:process|Buffer|require|__dirname|structuredClone)\b")

TV_NATIVE_ONLY_IMPORT = re.compile(
    r"['\"](?:expo-secure-store|expo-crypto|expo-file-system|expo-haptics|expo-camera|"
    r"@react-native-async-storage/async-storage|react-native-tcp-socket)['\"]|"
    r"\b(?:requireNativeModule|requireOptionalNativeModule|NativeModules|TurboModuleRegistry)\b"
)

SKIA_IMPORT = re.compile(r"['\"]@shopify/react-native-skia['\"]")
