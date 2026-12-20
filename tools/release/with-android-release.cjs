const { createRequire } = require('node:module');
const path = require('node:path');

module.exports = function withAndroidRelease(config) {
  const relay = process.env.EXPO_PUBLIC_HUDDLE_RELAY_URL;
  if (process.env.EAS_BUILD_PROFILE === 'production' && relay) {
    const url = new URL(relay);
    if (!relay.startsWith('wss://') || url.username || url.password || url.search || url.hash) {
      throw new Error('Production requires a wss:// relay base URL without credentials, query or fragment.');
    }
  }
  const projectRequire = createRequire(path.join(config._internal.projectRoot, 'package.json'));
  const { withAppBuildGradle } = projectRequire('expo/config-plugins');
  return withAppBuildGradle(config, (mod) => {
    const gradle = mod.modResults;
    if (gradle.language !== 'groovy') throw new Error('Review Android release signing for the new Gradle template.');
    // EAS supplies the upload key after prebuild. Leave local release builds unsigned.
    const release = /(^[ \t]*release\s*\{[^{}]*?)^[ \t]*signingConfig\s+signingConfigs\.debug[ \t]*\r?\n/gm;
    gradle.contents = gradle.contents.replace(release, '$1');
    return mod;
  });
};
