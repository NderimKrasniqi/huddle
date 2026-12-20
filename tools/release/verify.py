import argparse
import json
import os
import plistlib
import re
from pathlib import Path
from urllib.parse import urlsplit
from xml.etree import ElementTree

ROOT = Path(__file__).resolve().parents[2]
ANDROID = "{http://schemas.android.com/apk/res/android}"
TOOLS = "{http://schemas.android.com/tools}"
BLOCKED = {"RECORD_AUDIO", "READ_EXTERNAL_STORAGE", "WRITE_EXTERNAL_STORAGE", "SYSTEM_ALERT_WINDOW"}


def blocked_permissions(app):
    return BLOCKED | ({"CAMERA"} if app.name == "tv" else {"USE_BIOMETRIC", "USE_FINGERPRINT"})


def require(condition, message):
    if not condition:
        raise SystemExit(f"Release check failed: {message}")


def read(path):
    require(path.is_file(), f"missing {path.relative_to(ROOT)}")
    return path.read_text(encoding="utf-8")


def verify_profile(app, config):
    eas = json.loads(read(app / "eas.json"))
    profile = eas["build"]["production"]
    require(eas["cli"]["appVersionSource"] == "remote" and profile.get("autoIncrement") is True,
            f"{app.name} must increment store build numbers")
    require(profile.get("distribution") == "store" and profile.get("environment") == "production"
            and not profile.get("developmentClient"), f"check {app.name} store distribution")
    android, apple = profile["android"], profile["ios"]
    require(android.get("buildType") == "app-bundle" and not android.get("gradleCommand")
            and not android.get("withoutCredentials"), f"check {app.name} Play bundle")
    require(apple.get("buildConfiguration") == "Release" and not apple.get("simulator"),
            f"check {app.name} Apple device archive")
    tv = app.name == "tv"
    require((profile.get("env", {}).get("EXPO_TV") == "1") == tv, f"check {app.name} TV targeting")
    require(config["android"]["allowBackup"] is False, f"{app.name} room data backup enabled")
    blocked = blocked_permissions(app)
    require(all("android.permission." + p in config["android"]["blockedPermissions"] for p in blocked),
            f"{app.name} missing permission exclusions")
    if not tv:
        camera = next((p[1] for p in config["plugins"] if isinstance(p, list) and p[0] == "expo-camera"), {})
        require(camera.get("microphonePermission") is False and camera.get("recordAudioAndroid") is False,
                "QR scanning must not request microphone access")


def verify_android(app, config, merged):
    folder = app / "android/app"
    gradle = read(folder / "build.gradle")
    require(f'applicationId \'{config["android"]["package"]}\'' in gradle
            and f'versionName "{config["version"]}"' in gradle, f"{app.name} Android identity is stale")
    release = re.search(r"buildTypes\s*\{.*?\brelease\s*\{(.*?)^\s*\}", gradle, re.S | re.M)
    require(release and "signingConfigs.debug" not in release[1], f"check {app.name} release signing")
    manifest = ElementTree.fromstring(read(folder / "src/main/AndroidManifest.xml"))
    permissions = {entry.get(ANDROID + "name"): entry.get(TOOLS + "node") for entry in manifest.findall("uses-permission")}
    for permission in blocked_permissions(app):
        require(permissions.get("android.permission." + permission) == "remove", f"{app.name} must remove {permission}")
    if merged:
        output = folder / "build/intermediates/merged_manifests/release/processReleaseManifest/AndroidManifest.xml"
        manifest = ElementTree.fromstring(read(output))
        require(manifest.get("package") == config["android"]["package"]
                and manifest.get(ANDROID + "versionName") == config["version"],
                f"rebuild the {app.name} release manifest")
        permissions = {entry.get(ANDROID + "name"): None for entry in manifest if entry.tag.startswith("uses-permission")}
        for permission in blocked_permissions(app):
            require("android.permission." + permission not in permissions, f"{app.name} release declares {permission}")
    application = manifest.find("application")
    require(application is not None and application.get(ANDROID + "allowBackup") == "false",
            f"{app.name} must disable Android app backup")
    require(application.get(ANDROID + "debuggable") != "true", f"{app.name} release is debuggable")
    features = {entry.get(ANDROID + "name"): entry.get(ANDROID + "required") for entry in manifest.findall("uses-feature")}
    if app.name == "tv":
        categories = {entry.get(ANDROID + "name") for entry in manifest.iter("category")}
        require(features.get("android.software.leanback") == "true"
                and features.get("android.hardware.touchscreen") == "false"
                and "android.intent.category.LEANBACK_LAUNCHER" in categories, "check Android TV launcher and hardware")
    else:
        require(application.get(ANDROID + "usesCleartextTraffic") == "true", "local TV connections disabled")
        require("android.permission.CAMERA" in permissions and permissions["android.permission.CAMERA"] != "remove"
                and features.get("android.hardware.camera") == "false"
                and features.get("android.hardware.camera.autofocus") == "false", "phone camera must be optional")


def verify_apple(app, config):
    folder = app / "ios"
    if app.name == "tv":
        require("REACT_NATIVE_NODE_MODULES_DIR" in read(folder / "Podfile"), "missing tvOS React Native path")
    plist = plistlib.loads(read(folder / "Huddle/Info.plist").encode())
    project = read(folder / "Huddle.xcodeproj/project.pbxproj")
    sdk = "appletvos" if app.name == "tv" else "iphoneos"
    bundle_ids = re.findall(r'PRODUCT_BUNDLE_IDENTIFIER = "?([^";]+)"?;', project)
    require(f"SDKROOT = {sdk};" in project and set(bundle_ids) == {config["ios"]["bundleIdentifier"]}
            and plist.get("CFBundleShortVersionString") == config["version"], f"check {app.name} Xcode target and version")
    require(plist.get("NSLocalNetworkUsageDescription") and "_huddle._tcp" in plist.get("NSBonjourServices", []),
            f"missing {app.name} local network permission")
    require(not plist.get("NSAppTransportSecurity", {}).get("NSAllowsArbitraryLoads"),
            f"{app.name} disables Apple transport security")
    require("NSMicrophoneUsageDescription" not in plist
            and bool(plist.get("NSCameraUsageDescription")) == (app.name == "phone"),
            f"check {app.name} camera and microphone permissions")


def main():
    parser = argparse.ArgumentParser(description="Check Huddle store profiles and optional fresh Expo prebuilds.")
    parser.add_argument("--android", action="store_true")
    parser.add_argument("--merged", action="store_true", help="also check Android manifests after processReleaseManifest")
    parser.add_argument("--apple", action="store_true")
    args = parser.parse_args()
    relay = os.environ.get("EXPO_PUBLIC_HUDDLE_RELAY_URL")
    if relay:
        url = urlsplit(relay)
        require(relay.startswith("wss://") and url.hostname and not (url.username or url.password or url.query or url.fragment),
                "use a wss:// relay base URL without credentials, query or fragment, or unset it for LAN only")
    versions = set()
    for name in ("phone", "tv"):
        app = ROOT / "apps" / name
        config = json.loads(read(app / "app.json"))["expo"]
        versions.add(config["version"])
        verify_profile(app, config)
        if args.android or args.merged:
            verify_android(app, config, args.merged)
        if args.apple:
            verify_apple(app, config)
        print(f'{name} {config["version"]} · {config["ios"]["bundleIdentifier"]} · {config["android"]["package"]}')
    require(len(versions) == 1, "ship matching phone and TV versions")
    print("Release configuration passed. Signing and store approvals are separate.")


if __name__ == "__main__":
    main()
