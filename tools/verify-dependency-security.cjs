const { createRequire } = require('node:module');
const path = require('node:path');

for (const app of ['phone', 'tv']) {
  const appRequire = createRequire(path.resolve('apps', app, 'package.json'));
  const routerRequire = createRequire(appRequire.resolve('expo-router'));
  const queryRequire = createRequire(routerRequire.resolve('query-string'));
  const decoder = queryRequire.resolve('decode-uri-component');
  const manifest = require(path.join(path.dirname(decoder), 'package.json'));
  if (manifest.version !== '0.5.1' || typeof queryRequire('decode-uri-component').default !== 'function') {
    throw new Error(`${app} must resolve the patched URI decoder used by Expo Router`);
  }
  if (routerRequire('query-string').parse('room=%41BCD').room !== 'ABCD') {
    throw new Error(`${app} cannot load the URI decoder through query-string`);
  }
}

console.log('Dependency security verification passed.');
