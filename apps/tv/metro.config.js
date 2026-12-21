const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Metro inlines these addresses, which can change between exports on different networks.
config.cacheVersion = JSON.stringify([
  config.cacheVersion,
  process.env.EXPO_PUBLIC_HUDDLE_JOIN_URL,
  process.env.EXPO_PUBLIC_HUDDLE_RELAY_URL,
]);

module.exports = config;
