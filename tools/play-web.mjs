import { execFileSync, spawn } from 'node:child_process';
import { once } from 'node:events';
import { createServer, request } from 'node:http';
import { homedir, networkInterfaces } from 'node:os';
import { resolve } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import serveStatic from 'serve-static';

const loopback = '127.0.0.1';
const tvPort = 4173;
const phonePort = 4174;
const relayPort = 8787;
const tvOrigin = `http://${loopback}:${tvPort}`;
const output = resolve('.expo/play-web');

function phoneAddress() {
  const candidates = Object.entries(networkInterfaces())
    .sort(([a], [b]) => Number(b.startsWith('en')) - Number(a.startsWith('en')))
    .flatMap(([, addresses]) => addresses ?? [])
    .filter(({ family, internal }) => family === 'IPv4' && !internal)
    .map(({ address }) => address)
    .filter(address => /^(?:10\.|192\.168\.|172\.(?:1[6-9]|2\d|3[01])\.)/u.test(address));
  const address = process.env.HUDDLE_HOST || candidates[0];
  if (!candidates.includes(address)) {
    throw new Error('Connect to home Wi-Fi and set HUDDLE_HOST to the Mac’s private IPv4 address if needed.');
  }
  return address;
}

function exportApp(app, env) {
  console.log(`Preparing Huddle ${app}…`);
  execFileSync('pnpm', ['--filter', `@huddle/${app}`, 'export:web', '--', '--max-workers', '2',
    '--output-dir', resolve(output, app)], {
    env: { ...process.env, ...env, EXPO_NO_TELEMETRY: '1' },
    stdio: ['ignore', 'ignore', 'inherit'],
  });
}

function site(app, address, port) {
  // Expo keeps the .pnpm directory in exported font paths.
  const files = serveStatic(resolve(output, app), { redirect: false });
  return createServer((req, res) => {
    if (req.headers.host !== `${address}:${port}`) return res.writeHead(403).end();
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
    const path = req.url.split('?')[0];
    if (app === 'phone') {
      if (/^\/(?:join\/[a-z]{1,4}|scan)\/?$/iu.test(path)) req.url = '/index.html';
      else if (/^\/join(?:\/|$)/iu.test(path)) return res.writeHead(302, { Location: '/' }).end();
    }
    files(req, res, () => res.headersSent ? res.destroy() : res.writeHead(404).end());
  });
}

// Forward only phone joins. The TV bundle and the relay's host route stay on loopback.
function forwardJoin(req, phone, head, origin) {
  const key = req.headers['sec-websocket-key'];
  if (req.method !== 'GET' || req.headers.origin !== origin || `http://${req.headers.host}` !== origin ||
      !/^\/v1\/join\/[A-Z]{4}$/u.test(req.url) || req.headers.upgrade?.toLowerCase() !== 'websocket' || !key) {
    return phone.destroy();
  }
  const upstream = request({
    host: loopback, port: relayPort, path: req.url, agent: false,
    headers: { Connection: 'Upgrade', Upgrade: 'websocket', 'Sec-WebSocket-Key': key, 'Sec-WebSocket-Version': '13' },
  });
  const close = () => phone.destroy();
  phone.on('error', close);
  phone.on('close', () => upstream.destroy());
  upstream.on('error', close);
  upstream.on('response', res => {
    phone.end(`HTTP/1.1 ${res.statusCode} Rejected\r\nConnection: close\r\n\r\n`);
    res.resume();
  });
  upstream.on('upgrade', (res, relay, initial) => {
    if (phone.destroyed) return relay.destroy();
    phone.on('close', () => relay.destroy());
    relay.on('error', close);
    relay.on('close', close);
    const accept = res.headers['sec-websocket-accept'];
    phone.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${accept}\r\n\r\n`);
    if (initial.length) phone.write(initial);
    if (head.length) relay.write(head);
    phone.pipe(relay).pipe(phone);
  });
  upstream.end();
}

async function startRelay() {
  const env = {
    ...process.env,
    PATH: `${homedir()}/.cargo/bin:${process.env.PATH}`,
    HUDDLE_RELAY_ADDR: `${loopback}:${relayPort}`,
    CARGO_TARGET_DIR: resolve('relay/target'),
  };
  console.log('Preparing the local relay…');
  execFileSync('cargo', ['build', '--locked', '--release', '--jobs', '2', '--bin', 'huddle-relay'], {
    cwd: 'relay', env, stdio: 'inherit',
  });
  const relay = spawn('relay/target/release/huddle-relay', [], { env, stdio: 'inherit' });
  process.once('exit', () => relay.kill());
  relay.on('exit', () => {
    console.error('The Huddle relay stopped.');
    process.exit(1);
  });
  for (let attempt = 0; attempt < 50; attempt++) {
    await delay(100);
    const response = await fetch(`http://${env.HUDDLE_RELAY_ADDR}/healthz`, { signal: AbortSignal.timeout(1000) }).catch(() => undefined);
    if (response?.ok && await response.text() === 'ok') return;
  }
  throw new Error('The local relay did not start.');
}

async function play() {
  const address = phoneAddress();
  const phoneOrigin = `http://${address}:${phonePort}`;
  const tv = site('tv', loopback, tvPort);
  const phone = site('phone', address, phonePort);
  // Reserve both addresses before replacing exports used by a running session.
  await Promise.all([
    once(tv.listen(tvPort, loopback), 'listening'),
    once(phone.listen(phonePort, address), 'listening'),
  ]);
  exportApp('tv', {
    EXPO_PUBLIC_HUDDLE_JOIN_URL: phoneOrigin,
    EXPO_PUBLIC_HUDDLE_RELAY_URL: `ws://${loopback}:${relayPort}`,
  });
  exportApp('phone', {});
  await startRelay();
  phone.on('upgrade', (req, socket, head) => forwardJoin(req, socket, head, phoneOrigin));
  console.log(`\nTV on this Mac     ${tvOrigin}\nPhone controller   ${phoneOrigin}\n`);
  console.log('Click the TV once for sound. Leave it open and scan the QR with each phone’s camera.');
  console.log('Use the same home Wi-Fi. Press Ctrl+C here to stop Huddle.');
  if (process.platform === 'darwin' && !process.argv.includes('--no-open')) {
    spawn('open', [tvOrigin], { stdio: 'ignore' }).on('error', () => console.log(`Open ${tvOrigin} in your browser.`)).unref();
  }
}

for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.once(signal, () => process.exit(0));
play().catch(error => {
  if (error.code === 'EADDRINUSE') console.error(`Port ${error.port} is busy. Close the other Huddle session and try again.`);
  else if (error.code === 'ENOENT' && error.path === 'cargo') console.error('Install stable Rust with Cargo to build the local relay.');
  else console.error(error.message);
  process.exit(1);
});
